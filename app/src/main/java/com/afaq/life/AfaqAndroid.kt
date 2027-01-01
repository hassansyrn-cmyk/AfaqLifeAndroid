package com.afaq.life

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.PendingIntent.FLAG_IMMUTABLE
import android.app.PendingIntent.FLAG_UPDATE_CURRENT
import android.appwidget.AppWidgetHost
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.CountDownTimer
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.Settings
import android.webkit.JavascriptInterface
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.afaq.life.widgets.FocusWidgetProvider
import com.afaq.life.widgets.TodosWidgetProvider
import com.afaq.life.widgets.WaterWidgetProvider

class AfaqAndroid(
    private val context: Context,
    private val notificationHelper: NotificationHelper
) {

    @JavascriptInterface
    fun reminderStatus(): String {
        val manager = context.getSystemService(NotificationManager::class.java)
        val channel = Build.VERSION.SDK_INT < 26 ||
            manager.getNotificationChannel("afaq_reminders")?.importance != NotificationManager.IMPORTANCE_NONE
        val alarm = context.getSystemService(android.app.AlarmManager::class.java)
        val exact = Build.VERSION.SDK_INT < 31 || alarm.canScheduleExactAlarms()
        return org.json.JSONObject().put("notifications", manager.areNotificationsEnabled() && channel)
            .put("exact", exact).put("battery", context.getSystemService(PowerManager::class.java)
                .isIgnoringBatteryOptimizations(context.packageName)).toString()
    }

    @JavascriptInterface
    fun reminderSettings(kind: String) {
        mainHandler.post {
            val uri = Uri.parse("package:" + context.packageName)
            val info = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, uri)
            val target = when {
                kind == "notifications" && Build.VERSION.SDK_INT >= 26 ->
                    Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
                kind == "exact" && Build.VERSION.SDK_INT >= 31 ->
                    Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, uri)
                kind == "battery" -> Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
                else -> info
            }
            runCatching { context.startActivity(target) }.onFailure { runCatching { context.startActivity(info) } }
        }
    }

    @JavascriptInterface
    fun testReminder(ar: Boolean) {
        mainHandler.post {
            notificationHelper.showNotification(if (ar) "تذكير تجريبي" else "Test reminder",
                if (ar) "وصل إشعار آفاق بنجاح." else "Your Afaq reminder arrived.", "home")
        }
    }

    @JavascriptInterface
    fun requestWeekReview() {
        mainHandler.post {
            val activity = context as? MainActivity ?: return@post
            val prefs = context.getSharedPreferences("play_review", Context.MODE_PRIVATE)
            if (prefs.getBoolean("requested", false) || activity.isFinishing || activity.isDestroyed) return@post
            prefs.edit().putBoolean("requested", true).apply()
            val manager = com.google.android.play.core.review.ReviewManagerFactory.create(activity)
            manager.requestReviewFlow().addOnSuccessListener(activity) { info ->
                if (activity.hasWindowFocus()) manager.launchReviewFlow(activity, info)
            }
        }
    }

    @JavascriptInterface
    fun homePainted() {
        if (BuildConfig.DEBUG) android.util.Log.i("AfaqQA","HomeReady")
    }

    @JavascriptInterface
    fun supportsSteps(): Boolean = Build.VERSION.SDK_INT >= 34

    @JavascriptInterface
    fun healthMetric(metric: String) { mainHandler.post { (context as? MainActivity)?.showSteps(metric) } }

    @JavascriptInterface
    fun readTodaySteps() { mainHandler.post { (context as? MainActivity)?.showSteps() } }

    @JavascriptInterface
    // Partner challenges and device sync stay off until accounts, account deletion and the server are ready.
    fun vaultEnabled(): Boolean = false

    private val vault by lazy { AfaqVault(context as MainActivity) }

    @JavascriptInterface
    fun vaultAction(action: String, input: String) {
        if (vaultEnabled() && input.length <= 4_200_000) vault.runAction(action, input)
    }

    private val mainHandler = Handler(Looper.getMainLooper())
    private var focusTimer: CountDownTimer? = null
    private var wakeLock: PowerManager.WakeLock? = null

    private val channelId = "afaq_focus_timer"
    private val notificationId = 1007

    init {
        createNotificationChannel()
    }

    @JavascriptInterface
    fun showNotification(title: String, body: String) {
        mainHandler.post {
            showNativeNotification(title, body)
        }
    }

    @JavascriptInterface
    fun startFocusTimer(minutes: Int) {
        mainHandler.post {
            val safeMinutes = minutes.coerceIn(1, 180)
            startNativeFocusTimer(safeMinutes)
        }
    }

    @JavascriptInterface
    fun stopFocusTimer() {
        mainHandler.post {
            stopNativeFocusTimer()
        }
    }

    /**
     * Keep language synchronized in the native side for localized system-native dialogues (such as toasts).
     */
    @JavascriptInterface
    fun updateLanguage(lang: String) {
        mainHandler.post {
            if (context is MainActivity) {
                context.updateLanguage(lang)
            }
        }
    }

    /**
     * JS interface to trigger User Messaging Platform (UMP) privacy options form.
     */
    @JavascriptInterface
    fun showPrivacyOptions() {
        mainHandler.post {
            if (context is MainActivity) {
                context.showPrivacyOptionsForm()
            }
        }
    }

    /**
     * Debug-only JS interface to reset consent status and re-verify UMP flow.
     */
    @JavascriptInterface
    fun resetConsentForTesting() {
        mainHandler.post {
            if (context is MainActivity && BuildConfig.DEBUG) {
                context.resetConsentForTesting()
            }
        }
    }

    /**
     * v1.4: يطلب صلاحية POST_NOTIFICATIONS من Android.
     * يستخدم ActivityResult API عبر MainActivity.
     */
    @JavascriptInterface
    fun requestNotificationPermission() {
        mainHandler.post {
            if (context is MainActivity) {
                context.requestNotificationPermissionFromJS()
            }
        }
    }

    /**
     * v1.4: يفتح إعدادات النظام للسماح بالإشعارات الدقيقة (Exact Alarms).
     * يستخدم Android 12+ (S).
     */
    @JavascriptInterface
    fun openExactAlarmSettings() {
        mainHandler.post {
            try {
                val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
                        data = Uri.parse("package:" + context.packageName)
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                } else {
                    Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                        data = Uri.parse("package:" + context.packageName)
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                }
                context.startActivity(intent)
            } catch (_: Exception) {
                // fallback: افتح إعدادات التطبيق العامة
                try {
                    val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                        data = Uri.parse("package:" + context.packageName)
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    context.startActivity(intent)
                } catch (_: Exception) {}
            }
        }
    }

    /**
     * v1.4: يفتح شاشة إضافة الودجة (Widget Picker) من شاشة الرئيسية.
     * يعمل على Android 8+ (Oreo_MR1) فما فوق.
     * يستخدم Activity context (عبر MainActivity) لأن ACTION_APPWIDGET_PICK
     * يتطلب Activity وليس Application context.
     */
    @JavascriptInterface
    fun openWidgetPicker(widgetType: String) {
        mainHandler.post {
            try {
                if (context is MainActivity) {
                    context.openWidgetPickerForType(widgetType)
                } else {
                    // fallback: افتح إعدادات التطبيق
                    openAppSettings()
                }
            } catch (_: Exception) {
                openAppSettings()
            }
        }
    }

    /**
     * v1.4: يحدّث بيانات ودجة شرب الماء من WebView.
     */
    @JavascriptInterface
    fun updateWaterWidget(cups: Int, goal: Int) {
        mainHandler.post {
            try {
                WaterWidgetProvider.updateWidgetData(context, cups, goal)
            } catch (_: Exception) {}
        }
    }

    /**
     * v1.4: يحدّث بيانات ودجة قائمة المهام من WebView (محفوظة للتوافق).
     * v1.7: استبدلت بـ updateTodosWidgetJson لكن نبقيها للتوافق العكسي.
     */
    @JavascriptInterface
    fun updateTodosWidget(summary: String, doneCount: Int, totalCount: Int) {
        // لا شيء - استبدلت بـ updateTodosWidgetJson
    }

    /**
     * v1.6: يبدأ خدمة مؤقت التركيز في الخلفية (Foreground Service).
     * المؤقت سيستمر بالعمل حتى لو أُغلق التطبيق أو أُطفئت الشاشة.
     */
    @JavascriptInterface
    fun startFocusService(durationMs: Long, mode: String, sessions: Int) {
        mainHandler.post {
            try {
                FocusTimerService.startService(context, durationMs, mode, sessions)
            } catch (_: Exception) {}
        }
    }

    /**
     * v1.6: يوقف خدمة مؤقت التركيز.
     */
    @JavascriptInterface
    fun stopFocusService() {
        mainHandler.post {
            try {
                FocusTimerService.stopService(context)
            } catch (_: Exception) {}
        }
    }

    /**
     * v1.6: إيقاف مؤقت لخدمة مؤقت التركيز.
     */
    @JavascriptInterface
    fun pauseFocusService() {
        mainHandler.post {
            try {
                val intent = Intent(context, FocusTimerService::class.java).apply {
                    action = FocusTimerService.ACTION_PAUSE
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(intent)
                } else {
                    context.startService(intent)
                }
            } catch (_: Exception) {}
        }
    }

    /**
     * v1.6: متابعة خدمة مؤقت التركيز بعد الإيقاف المؤقت.
     */
    @JavascriptInterface
    fun resumeFocusService() {
        mainHandler.post {
            try {
                val intent = Intent(context, FocusTimerService::class.java).apply {
                    action = FocusTimerService.ACTION_RESUME
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(intent)
                } else {
                    context.startService(intent)
                }
            } catch (_: Exception) {}
        }
    }

    /**
     * v1.6: يتحقق هل خدمة المؤقت تعمل.
     */
    @JavascriptInterface
    fun isFocusServiceRunning(): Boolean {
        return try {
            FocusTimerService.isRunning(context)
        } catch (_: Exception) {
            false
        }
    }

    /**
     * v1.6: يعيد الوقت المتبقي للمؤقت (بالملي ثانية) من الخدمة.
     */
    @JavascriptInterface
    fun getFocusServiceRemainingMs(): Long {
        return try {
            FocusTimerService.getRemainingMs(context)
        } catch (_: Exception) {
            0L
        }
    }

    /**
     * v1.7: يحدّث ودجة قائمة المهام بـ JSON كامل من WebView.
     * الودجة تعرض المهام وتسمح بالشطب والإضافة مباشرة.
     */
    @JavascriptInterface
    fun updateTodosWidgetJson(todosJson: String) {
        mainHandler.post {
            try {
                TodosWidgetProvider.updateWidgetDataFromApp(context, todosJson)
            } catch (_: Exception) {}
        }
    }

    /**
     * v1.7: يقرأ JSON المهام من SharedPreferences (بعد تعديلها من الودجة).
     * يُستدعى من JS عند فتح التطبيق للمزامنة العكسية.
     */
    @JavascriptInterface
    fun getTodosWidgetJson(): String {
        return try {
            val prefs = context.getSharedPreferences("afaq_widget_todos_list", Context.MODE_PRIVATE)
            prefs.getString("todos_json", "[]") ?: "[]"
        } catch (_: Exception) {
            "[]"
        }
    }

    /**
     * v1.7: يعيد عدد أكواب الماء الحالي من SharedPreferences (بعد تعديلها من الودجة).
     * يُستدعى من JS عند فتح التطبيق للمزامنة العكسية.
     */
    @JavascriptInterface
    fun getWaterWidgetCups(): Int {
        return try {
            WaterWidgetProvider.getCurrentCups(context)
        } catch (_: Exception) {
            -1
        }
    }

    /**
     * v1.7: يعيد timestamp آخر تحديث من الودجة (للمزامنة العكسية).
     */
    @JavascriptInterface
    fun getWaterWidgetUpdatedAt(): Long {
        return try {
            WaterWidgetProvider.getWidgetUpdatedAt(context)
        } catch (_: Exception) {
            0L
        }
    }

    /**
     * v1.7: يحدّث بيانات ودجة مؤقت التركيز من WebView.
     * @param remainingMs الوقت المتبقي بالملي ثانية
     * @param totalMs الوقت الكلي للجلسة بالملي ثانية
     * @param running هل المؤقت يعمل (1) أم متوقف (0)
     * @param endAt timestamp انتهاء الجلسة بالملي ثانية (0 إذا متوقف)
     * @param sessionsToday عدد الجلسات المكتملة اليوم
     */
    @JavascriptInterface
    fun updateFocusWidget(remainingMs: Long, totalMs: Long, running: Int, endAt: Long, sessionsToday: Int) {
        mainHandler.post {
            try {
                FocusWidgetProvider.updateWidgetData(
                    context,
                    remainingMs,
                    totalMs,
                    running == 1,
                    endAt,
                    sessionsToday
                )
            } catch (_: Exception) {}
        }
    }

    /**
     * v1.4: يفتح إعدادات التطبيق العامة (fallback).
     */
    // ===================== v2.0 =====================

    /** اهتزاز خفيف عند اللمس (يحترم إعدادات النظام). kind: tap | soft | success | heavy */
    @JavascriptInterface
    fun haptic(kind: String) {
        mainHandler.post {
            if (context is MainActivity) context.performHaptic(kind)
        }
    }

    /** يفتح قائمة المشاركة بالنظام. */
    @JavascriptInterface
    fun shareText(text: String) {
        mainHandler.post {
            try {
                val send = Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(Intent.EXTRA_TEXT, text)
                }
                val chooser = Intent.createChooser(send, null).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(chooser)
            } catch (_: Exception) {
            }
        }
    }

    /** يحفظ نسخة احتياطية بملف يختاره المستخدم. */
    @JavascriptInterface
    fun exportBackup(json: String, fileName: String) {
        mainHandler.post {
            if (context is MainActivity) context.startBackupExport(json, fileName)
        }
    }

    // ===== v2.3: تذكير لكل عادة =====
    @JavascriptInterface
    fun scheduleHabitAlarms(json: String) {
        if (json.length > 850_000) return
        HabitAlarms.schedule(context, json)
    }

    // ===== v2.2: ودجة عاداتك اليوم =====
    @JavascriptInterface
    fun updateHabitsWidget(json: String, title: String) {
        if (json.length > 20_000) return
        com.afaq.life.widgets.HabitsWidgetProvider.update(context, json, title)
    }

    @JavascriptInterface
    fun takeReminderGoals(): String = HabitAlarms.takeGoals(context)

    @JavascriptInterface
    fun takeHabitsWidgetQueue(): String = com.afaq.life.widgets.HabitsWidgetProvider.takeQueue(context)

    @JavascriptInterface
    fun pinHabitsWidget(): Boolean = com.afaq.life.widgets.HabitsWidgetProvider.requestPin(context)

    // ===== آفاق برو =====

    /** حالة البرو كـ JSON. القرار من Google Play، وهذي نسخة محفوظة لآخر تحقق. */
    @JavascriptInterface
    fun getProState(): String = ProBilling.stateJson(context)

    /** الأسعار الحقيقية من Play بعملة المستخدم، أو {"ready":false} إذا المنتج ما وصل بعد. */
    @JavascriptInterface
    fun getProPrices(): String = (context as? MainActivity)?.takeIf { it.isProBillingReady() }?.proBilling?.pricesJson()
        ?: "{\"ready\":false}"

    @JavascriptInterface
    fun buyPro(plan: String) {
        mainHandler.post { (context as? MainActivity)?.takeIf { it.isProBillingReady() }?.proBilling?.buy(plan) }
    }

    @JavascriptInterface
    fun restorePro() {
        mainHandler.post { (context as? MainActivity)?.takeIf { it.isProBillingReady() }?.proBilling?.restore() }
    }

    @JavascriptInterface
    fun manageProSubscription() {
        mainHandler.post { (context as? MainActivity)?.takeIf { it.isProBillingReady() }?.proBilling?.openManageSubscription() }
    }

    /** نسخة الاختبار فقط: تشغيل/إيقاف محاكاة البرو. لا يعمل في نسخة المتجر. */
    @JavascriptInterface
    fun setDebugPro(on: Boolean) {
        if (!BuildConfig.DEBUG) return
        ProBilling.setDebugOverride(context, on)
        mainHandler.post { (context as? MainActivity)?.onProStateChanged() }
    }

    @JavascriptInterface
    fun cloudBackupStatus(): String = CloudBackup.statusJson(context)

    @JavascriptInterface
    fun cloudBackupSetup(passphrase: String) {
        if (!ProBilling.isPro(context) || passphrase.length < 6) return
        mainHandler.post { (context as? MainActivity)?.startCloudSetup(passphrase) }
    }

    @JavascriptInterface
    fun cloudBackupWrite(json: String) {
        if (!ProBilling.isPro(context)) return
        (context as? MainActivity)?.cloudWrite(json)
    }

    /** الاسترجاع مسموح للكل، حتى من ألغى البرو ما يخسر بياناته. */
    @JavascriptInterface
    fun cloudBackupRestore(passphrase: String) {
        mainHandler.post { (context as? MainActivity)?.startCloudRestore(passphrase) }
    }

    @JavascriptInterface
    fun cloudBackupUnlink() {
        CloudBackup.unlink(context)
    }

    /** يفتح ملف نسخة احتياطية ويرجّع محتواه لـ JavaScript. */
    @JavascriptInterface
    fun importBackup() {
        mainHandler.post {
            if (context is MainActivity) context.startBackupImport()
        }
    }

    /** تذكير يومي حقيقي حتى لو التطبيق مسكّر. */
    @JavascriptInterface
    fun scheduleDailyReminder(enabled: Boolean, hour: Int, minute: Int, title: String, body: String) {
        ReminderScheduler.setDaily(context.applicationContext, enabled, hour, minute, title, body)
    }

    /** تذكيرات ذكية كل فترة، بدون إزعاج بالليل. */
    @JavascriptInterface
    fun scheduleSmartReminders(enabled: Boolean, intervalMinutes: Int, messagesJson: String) {
        ReminderScheduler.setSmart(context.applicationContext, enabled, intervalMinutes, messagesJson)
    }

    @JavascriptInterface
    fun cancelAllReminders() {
        ReminderScheduler.cancelAll(context.applicationContext)
    }

    /** يلوّن شريط الحالة وشريط التنقل حسب الوضع الداكن/الفاتح. */
    @JavascriptInterface
    fun setSystemTheme(dark: Boolean) {
        mainHandler.post {
            if (context is MainActivity) context.applySystemTheme(dark)
        }
    }

    /** آفاق 3: لون أعلى السماء لشريط الحالة، ولون الأرض لشريط التنقل. */
    @JavascriptInterface
    fun setBarColors(top: String, ground: String, lightIcons: Boolean, dark: Boolean) {
        mainHandler.post { (context as? MainActivity)?.setBarColors(top, ground, lightIcons, dark) }
    }

    @JavascriptInterface
    fun appVersion(): String = BuildConfig.VERSION_NAME

    /** يشارك صورة رسمتها الواجهة (بطاقة الأسبوع) مع نص قصير. */
    @JavascriptInterface
    fun shareImage(base64: String, text: String) {
        (context as? MainActivity)?.shareImage(base64, text)
    }

    private fun openAppSettings() {
        try {
            val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = Uri.parse("package:" + context.packageName)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
        } catch (_: Exception) {}
    }

    private fun startNativeFocusTimer(minutes: Int) {
        stopNativeFocusTimer()
        acquireWakeLock(minutes)

        val totalMillis = minutes * 60 * 1000L

        showNativeNotification(
            "آفاق - مؤقت التركيز",
            "بدأت جلسة تركيز لمدة $minutes دقيقة"
        )

        focusTimer = object : CountDownTimer(totalMillis, 1000L) {
            override fun onTick(millisUntilFinished: Long) {
                // Native timer keeps running while the screen is off.
            }

            override fun onFinish() {
                releaseWakeLock()
                playFinishSound()
                vibratePhone()

                showNativeNotification(
                    "انتهت جلسة التركيز",
                    "أحسنت! خذ استراحة قصيرة الآن."
                )
            }
        }.start()
    }

    private fun stopNativeFocusTimer() {
        focusTimer?.cancel()
        focusTimer = null
        releaseWakeLock()
    }

    private fun acquireWakeLock(minutes: Int) {
        try {
            val powerManager = context.getSystemService(Context.POWER_SERVICE) as PowerManager
            wakeLock = powerManager.newWakeLock(
                PowerManager.PARTIAL_WAKE_LOCK,
                "Afaq:FocusTimerWakeLock"
            )

            val timeoutMillis = (minutes + 2) * 60 * 1000L
            wakeLock?.acquire(timeoutMillis)
        } catch (_: Exception) {
        }
    }

    private fun releaseWakeLock() {
        try {
            if (wakeLock?.isHeld == true) {
                wakeLock?.release()
            }
        } catch (_: Exception) {
        } finally {
            wakeLock = null
        }
    }

    private fun showNativeNotification(title: String, body: String) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED

            if (!granted) return
        }

        val notificationManager =
            context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

        val notification = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_stat_afaq)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION))
            .build()

        notificationManager.notify(notificationId, notification)
    }

    private fun playFinishSound() {
        try {
            val uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
            val ringtone = RingtoneManager.getRingtone(context, uri)
            ringtone.play()
        } catch (_: Exception) {
        }
    }

    private fun vibratePhone() {
        try {
            val vibrator = context.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(
                    VibrationEffect.createWaveform(
                        longArrayOf(0, 300, 120, 300, 120, 500),
                        -1
                    )
                )
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(longArrayOf(0, 300, 120, 300, 120, 500), -1)
            }
        } catch (_: Exception) {
        }
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                channelId,
                "Afaq Focus Timer",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Focus timer completion alerts"
                enableVibration(true)
                setSound(
                    RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
                    null
                )
            }

            val notificationManager =
                context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

            notificationManager.createNotificationChannel(channel)
        }
    }
}
