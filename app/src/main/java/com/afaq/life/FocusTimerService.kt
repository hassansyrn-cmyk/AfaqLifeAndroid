package com.afaq.life

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.media.RingtoneManager
import android.os.Build
import android.os.CountDownTimer
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import androidx.core.app.NotificationCompat

/**
 * خدمة Foreground لمؤقت التركيز.
 *
 * تعمل في الخلفية حتى لو أُغلق التطبيق أو أُطفئت الشاشة.
 * تعرض notification مستمرة مع العد التنازلي.
 *
 * على Android 15+ (API 35+)، تستخدم ProgressStyle للعرض في الـ Live Update / Dynamic Island.
 */
class FocusTimerService : Service() {

    companion object {
        const val ACTION_START = "com.afaq.life.FOCUS_START"
        const val ACTION_STOP = "com.afaq.life.FOCUS_STOP"
        const val ACTION_PAUSE = "com.afaq.life.FOCUS_PAUSE"
        const val ACTION_RESUME = "com.afaq.life.FOCUS_RESUME"
        const val ACTION_FROM_WIDGET = "com.afaq.life.FOCUS_FROM_WIDGET"

        const val EXTRA_DURATION_MS = "duration_ms"
        const val EXTRA_MODE = "mode"
        const val EXTRA_SESSIONS = "sessions"

        const val CHANNEL_ID = "afaq_focus_timer_service"
        const val NOTIFICATION_ID = 2001

        private const val PREFS_NAME = "afaq_focus_service_prefs"
        private const val KEY_REMAINING_MS = "remaining_ms"
        private const val KEY_TOTAL_MS = "total_ms"
        private const val KEY_END_AT = "end_at"
        private const val KEY_MODE = "mode"
        private const val KEY_SESSIONS = "sessions"
        private const val KEY_RUNNING = "running"

        fun isRunning(context: Context): Boolean {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            return prefs.getBoolean(KEY_RUNNING, false)
        }

        fun getRemainingMs(context: Context): Long {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val endAt = prefs.getLong(KEY_END_AT, 0)
            val remaining = prefs.getLong(KEY_REMAINING_MS, 0)
            if (endAt > 0) {
                val calc = endAt - System.currentTimeMillis()
                if (calc > 0) return calc
            }
            return remaining
        }

        fun startService(context: Context, durationMs: Long, mode: String, sessions: Int) {
            val intent = Intent(context, FocusTimerService::class.java).apply {
                action = ACTION_START
                putExtra(EXTRA_DURATION_MS, durationMs)
                putExtra(EXTRA_MODE, mode)
                putExtra(EXTRA_SESSIONS, sessions)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun stopService(context: Context) {
            val intent = Intent(context, FocusTimerService::class.java).apply {
                action = ACTION_STOP
            }
            context.startService(intent)
        }
    }

    private var countDownTimer: CountDownTimer? = null
    private var wakeLock: PowerManager.WakeLock? = null
    private val handler = Handler(Looper.getMainLooper())
    private lateinit var notificationManager: NotificationManager

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        notificationManager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_START -> {
                val durationMs = intent.getLongExtra(EXTRA_DURATION_MS, 25 * 60 * 1000L)
                val mode = intent.getStringExtra(EXTRA_MODE) ?: "focus"
                val sessions = intent.getIntExtra(EXTRA_SESSIONS, 0)
                startTimer(durationMs, mode, sessions)
            }
            ACTION_STOP -> {
                stopTimer()
                stopForegroundAndSelf()
            }
            ACTION_PAUSE -> {
                pauseTimer()
            }
            ACTION_RESUME -> {
                resumeTimer()
            }
        }
        return START_STICKY
    }

    private fun startTimer(durationMs: Long, mode: String, sessions: Int) {
        // ابدأ كـ foreground service فورًا
        val endAt = System.currentTimeMillis() + durationMs
        saveState(durationMs, durationMs, endAt, mode, sessions, true)

        acquireWakeLock(durationMs)

        // اعرض notification أولًا
        val notif = buildNotification(durationMs, durationMs, mode, sessions, true)
        startForeground(NOTIFICATION_ID, notif)

        // ابدأ العد التنازلي
        countDownTimer?.cancel()
        countDownTimer = object : CountDownTimer(durationMs, 1000) {
            override fun onTick(millisUntilFinished: Long) {
                val totalMs = durationMs
                updateNotification(millisUntilFinished, totalMs, mode, sessions, true)
                saveState(millisUntilFinished, totalMs, endAt, mode, sessions, true)
                // حدّث الودجة أيضًا
                try {
                    com.afaq.life.widgets.FocusWidgetProvider.updateWidgetData(
                        applicationContext,
                        millisUntilFinished,
                        totalMs,
                        true,
                        endAt,
                        sessions
                    )
                } catch (_: Exception) {}
            }

            override fun onFinish() {
                onFinishTimer(mode, sessions)
            }
        }.start()
    }

    private fun pauseTimer() {
        countDownTimer?.cancel()
        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val remaining = prefs.getLong(KEY_REMAINING_MS, 0)
        val total = prefs.getLong(KEY_TOTAL_MS, 0)
        val mode = prefs.getString(KEY_MODE, "focus") ?: "focus"
        val sessions = prefs.getInt(KEY_SESSIONS, 0)
        saveState(remaining, total, 0, mode, sessions, false)
        updateNotification(remaining, total, mode, sessions, false)
        releaseWakeLock()
    }

    private fun resumeTimer() {
        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val remaining = prefs.getLong(KEY_REMAINING_MS, 0)
        val total = prefs.getLong(KEY_TOTAL_MS, 0)
        val mode = prefs.getString(KEY_MODE, "focus") ?: "focus"
        val sessions = prefs.getInt(KEY_SESSIONS, 0)
        if (remaining <= 0) return
        val endAt = System.currentTimeMillis() + remaining
        saveState(remaining, total, endAt, mode, sessions, true)
        acquireWakeLock(remaining)
        updateNotification(remaining, total, mode, sessions, true)
        countDownTimer?.cancel()
        countDownTimer = object : CountDownTimer(remaining, 1000) {
            override fun onTick(millisUntilFinished: Long) {
                updateNotification(millisUntilFinished, total, mode, sessions, true)
                saveState(millisUntilFinished, total, endAt, mode, sessions, true)
                try {
                    com.afaq.life.widgets.FocusWidgetProvider.updateWidgetData(
                        applicationContext,
                        millisUntilFinished,
                        total,
                        true,
                        endAt,
                        sessions
                    )
                } catch (_: Exception) {}
            }

            override fun onFinish() {
                onFinishTimer(mode, sessions)
            }
        }.start()
    }

    private fun stopTimer() {
        countDownTimer?.cancel()
        countDownTimer = null
        releaseWakeLock()
        // امسح الحالة
        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().clear().apply()
        try {
            com.afaq.life.widgets.FocusWidgetProvider.updateWidgetData(
                applicationContext,
                0,
                25 * 60 * 1000L,
                false,
                0,
                0
            )
        } catch (_: Exception) {}
    }

    private fun onFinishTimer(mode: String, sessions: Int) {
        val newSessions = if (mode == "focus") sessions + 1 else sessions
        // إشعار + اهتزاز + صوت (تنبيه مميز طويل)
        playFinishSound()
        vibratePhone()
        showFinishNotification(mode, newSessions)

        // حدّث الودجة
        try {
            com.afaq.life.widgets.FocusWidgetProvider.updateWidgetData(
                applicationContext,
                0,
                25 * 60 * 1000L,
                false,
                0,
                newSessions
            )
        } catch (_: Exception) {}

        // أوقف الخدمة
        stopForegroundAndSelf()
    }

    private fun stopForegroundAndSelf() {
        countDownTimer?.cancel()
        releaseWakeLock()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE)
        } else {
            @Suppress("DEPRECATION")
            stopForeground(true)
        }
        stopSelf()
    }

    private fun buildNotification(
        remainingMs: Long,
        totalMs: Long,
        mode: String,
        sessions: Int,
        running: Boolean
    ): Notification {
        val mins = (remainingMs / 60000).toInt()
        val secs = ((remainingMs % 60000) / 1000).toInt()
        val timeStr = String.format("%02d:%02d", mins, secs)

        val titleRes = if (mode == "focus") R.string.widget_focus_running else R.string.widget_focus_paused
        val title = getString(titleRes) + " · " + timeStr
        val content = getString(R.string.widget_focus_sessions, sessions)

        // intent لفتح التطبيق
        val openIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra("target_screen", "pomodoro")
        }
        val openPending = PendingIntent.getActivity(
            this, 3001, openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        // intent للإيقاف المؤقت/المتابعة
        val pauseAction = Intent(this, FocusTimerService::class.java).apply {
            action = if (running) ACTION_PAUSE else ACTION_RESUME
        }
        val pausePending = PendingIntent.getService(
            this, 3002, pauseAction,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val pauseLabel = if (running) "إيقاف مؤقت" else "متابعة"

        // intent للإيقاف الكامل
        val stopAction = Intent(this, FocusTimerService::class.java).apply {
            action = ACTION_STOP
        }
        val stopPending = PendingIntent.getService(
            this, 3003, stopAction,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_recent_history)
            .setContentTitle(title)
            .setContentText(content)
            .setContentIntent(openPending)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .addAction(android.R.drawable.ic_media_pause, pauseLabel, pausePending)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "إيقاف", stopPending)
            .setPriority(NotificationCompat.PRIORITY_LOW)

        // progress bar للعرض البصري (يدعم Live Updates على Android 15+)
        val progressMax = 100
        val progressValue = if (totalMs > 0) ((remainingMs.toFloat() / totalMs.toFloat()) * 100).toInt().coerceIn(0, 100) else 0
        builder.setProgress(progressMax, progressValue, false)

        return builder.build()
    }

    private fun updateNotification(
        remainingMs: Long,
        totalMs: Long,
        mode: String,
        sessions: Int,
        running: Boolean
    ) {
        val notif = buildNotification(remainingMs, totalMs, mode, sessions, running)
        notificationManager.notify(NOTIFICATION_ID, notif)
    }

    private fun showFinishNotification(mode: String, sessions: Int) {
        val title = if (mode == "focus") "انتهت جلسة التركيز 🎯" else "انتهت الاستراحة ⏰"
        val body = if (mode == "focus")
            "أحسنت! أكملت جلسة تركيز كاملة. خذ استراحة 5 دقائق."
        else
            "لنعد للتركيز!"

        val openIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra("target_screen", "pomodoro")
        }
        val openPending = PendingIntent.getActivity(
            this, 3004, openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notif = NotificationCompat.Builder(this, "afaq_focus_timer")
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(openPending)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION))
            .setVibrate(longArrayOf(0, 500, 150, 500, 150, 500, 200, 300, 150, 300, 150, 500))
            .build()

        notificationManager.notify(NOTIFICATION_ID + 1, notif)
    }

    private fun playFinishSound() {
        try {
            val uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
            val ringtone = RingtoneManager.getRingtone(this, uri)
            ringtone?.play()
        } catch (_: Exception) {}
    }

    private fun vibratePhone() {
        try {
            val vibrator = getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
            val pattern = longArrayOf(0, 400, 150, 400, 150, 600, 200, 400)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1))
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(pattern, -1)
            }
        } catch (_: Exception) {}
    }

    private fun acquireWakeLock(durationMs: Long) {
        try {
            val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
            wakeLock = pm.newWakeLock(
                PowerManager.PARTIAL_WAKE_LOCK,
                "Afaq:FocusTimerServiceWakeLock"
            )
            wakeLock?.acquire(durationMs + 30000)
        } catch (_: Exception) {}
    }

    private fun releaseWakeLock() {
        try {
            if (wakeLock?.isHeld == true) wakeLock?.release()
        } catch (_: Exception) {} finally {
            wakeLock = null
        }
    }

    private fun saveState(
        remainingMs: Long,
        totalMs: Long,
        endAt: Long,
        mode: String,
        sessions: Int,
        running: Boolean
    ) {
        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit()
            .putLong(KEY_REMAINING_MS, remainingMs)
            .putLong(KEY_TOTAL_MS, totalMs)
            .putLong(KEY_END_AT, endAt)
            .putString(KEY_MODE, mode)
            .putInt(KEY_SESSIONS, sessions)
            .putBoolean(KEY_RUNNING, running)
            .apply()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "مؤقت التركيز",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "إشعارات مؤقت التركيز المستمرة"
                setShowBadge(false)
                enableVibration(false)
                setSound(null, null)
            }
            notificationManager.createNotificationChannel(channel)

            // قناة للإشعارات عالية الأولوية (انتهاء المؤقت)
            val highChannel = NotificationChannel(
                "afaq_focus_timer",
                "تنبيهات انتهاء التركيز",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "تنبيهات عالية الأولوية عند انتهاء جلسة التركيز"
                enableVibration(true)
                setSound(
                    RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
                    null
                )
            }
            notificationManager.createNotificationChannel(highChannel)
        }
    }

    override fun onDestroy() {
        countDownTimer?.cancel()
        releaseWakeLock()
        super.onDestroy()
    }
}
