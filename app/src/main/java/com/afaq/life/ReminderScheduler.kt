package com.afaq.life

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONArray
import java.util.Calendar
import kotlin.random.Random

/**
 * v2.0: تذكيرات حقيقية من نظام أندرويد.
 * قبل هالنسخة كانت التذكيرات تشتغل بس والتطبيق مفتوح (setInterval داخل WebView).
 * هلأ AlarmManager بيوصّل التذكير حتى لو التطبيق مسكّر، وبيرجع يجدولها بعد إعادة تشغيل الجوال.
 */
object ReminderScheduler {
    private const val PREFS = "afaq_reminders"
    const val ACTION_DAILY = "com.afaq.life.ACTION_DAILY_REMINDER"
    const val ACTION_SMART = "com.afaq.life.ACTION_SMART_REMINDER"
    private const val REQ_DAILY = 7101
    private const val REQ_SMART = 7102

    // الإشعارات الذكية ما بتطلع بالليل
    private const val QUIET_START_HOUR = 22
    private const val QUIET_END_HOUR = 9

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun setDaily(ctx: Context, enabled: Boolean, hour: Int, minute: Int, title: String, body: String) {
        prefs(ctx).edit()
            .putBoolean("daily_on", enabled)
            .putInt("daily_h", hour.coerceIn(0, 23))
            .putInt("daily_m", minute.coerceIn(0, 59))
            .putString("daily_title", title)
            .putString("daily_body", body)
            .apply()
        scheduleDaily(ctx)
    }

    fun setSmart(ctx: Context, enabled: Boolean, intervalMinutes: Int, poolJson: String) {
        val old = prefs(ctx)
        val changed = old.getBoolean("smart_on", false) != enabled ||
            old.getInt("smart_int", 90) != intervalMinutes
        old.edit()
            .putBoolean("smart_on", enabled)
            .putInt("smart_int", intervalMinutes.coerceIn(30, 360))
            .putString("smart_pool", poolJson)
            .apply()
        // لا تعيد ضبط العدّاد كل ما فتح التطبيق، بس إذا تغيّرت الإعدادات أو ما في منبّه
        if (changed || !hasPending(ctx, ACTION_SMART, REQ_SMART)) scheduleSmart(ctx)
    }

    fun cancelAll(ctx: Context) {
        prefs(ctx).edit().putBoolean("daily_on", false).putBoolean("smart_on", false).apply()
        cancel(ctx, ACTION_DAILY, REQ_DAILY)
        cancel(ctx, ACTION_SMART, REQ_SMART)
    }

    fun rescheduleAll(ctx: Context) {
        scheduleDaily(ctx)
        scheduleSmart(ctx)
    }

    fun scheduleDaily(ctx: Context) {
        val p = prefs(ctx)
        if (!p.getBoolean("daily_on", false)) {
            cancel(ctx, ACTION_DAILY, REQ_DAILY); return
        }
        val cal = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, p.getInt("daily_h", 20))
            set(Calendar.MINUTE, p.getInt("daily_m", 0))
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
            if (timeInMillis <= System.currentTimeMillis() + 5_000) add(Calendar.DAY_OF_YEAR, 1)
        }
        setAlarm(ctx, cal.timeInMillis, pending(ctx, ACTION_DAILY, REQ_DAILY), exact = true)
    }

    fun scheduleSmart(ctx: Context) {
        val p = prefs(ctx)
        if (!p.getBoolean("smart_on", false)) {
            cancel(ctx, ACTION_SMART, REQ_SMART); return
        }
        val interval = p.getInt("smart_int", 90)
        val cal = Calendar.getInstance().apply { add(Calendar.MINUTE, interval) }
        val h = cal.get(Calendar.HOUR_OF_DAY)
        if (h >= QUIET_START_HOUR || h < QUIET_END_HOUR) {
            if (h >= QUIET_START_HOUR) cal.add(Calendar.DAY_OF_YEAR, 1)
            cal.set(Calendar.HOUR_OF_DAY, QUIET_END_HOUR)
            cal.set(Calendar.MINUTE, Random.nextInt(0, 30))
        }
        setAlarm(ctx, cal.timeInMillis, pending(ctx, ACTION_SMART, REQ_SMART), exact = false)
    }

    /** يرجّع عنوان ونص الإشعار الجاهز للعرض. */
    fun dailyMessage(ctx: Context): Pair<String, String> {
        val p = prefs(ctx)
        return Pair(
            p.getString("daily_title", null) ?: "آفاق 🌿",
            p.getString("daily_body", null) ?: "خذ لحظة لنفسك اليوم."
        )
    }

    fun smartMessage(ctx: Context): Pair<String, String>? {
        val p = prefs(ctx)
        return try {
            val arr = JSONArray(p.getString("smart_pool", "[]"))
            if (arr.length() == 0) return null
            var idx = Random.nextInt(arr.length())
            if (arr.length() > 1 && idx == p.getInt("smart_last", -1)) idx = (idx + 1) % arr.length()
            p.edit().putInt("smart_last", idx).apply()
            val o = arr.getJSONObject(idx)
            Pair(o.optString("t", "آفاق"), o.optString("b", ""))
        } catch (_: Exception) {
            null
        }
    }

    private fun setAlarm(ctx: Context, at: Long, pi: PendingIntent, exact: Boolean) {
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        try {
            var canExact = true
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                canExact = am.canScheduleExactAlarms()
            }
            if (exact && canExact) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
            }
        } catch (_: SecurityException) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
        }
    }

    private fun intent(ctx: Context, action: String) =
        Intent(ctx, ReminderReceiver::class.java).setAction(action)

    private fun pending(ctx: Context, action: String, req: Int): PendingIntent =
        PendingIntent.getBroadcast(
            ctx, req, intent(ctx, action),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

    private fun hasPending(ctx: Context, action: String, req: Int): Boolean =
        PendingIntent.getBroadcast(
            ctx, req, intent(ctx, action),
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        ) != null

    private fun cancel(ctx: Context, action: String, req: Int) {
        val pi = PendingIntent.getBroadcast(
            ctx, req, intent(ctx, action),
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        ) ?: return
        (ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager).cancel(pi)
        pi.cancel()
    }
}

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val ctx = context.applicationContext
        when (intent.action) {
            ReminderScheduler.ACTION_DAILY -> {
                val (t, b) = ReminderScheduler.dailyMessage(ctx)
                NotificationHelper(ctx).showNotification(t, b, "home")
                ReminderScheduler.scheduleDaily(ctx)
            }
            ReminderScheduler.ACTION_SMART -> {
                ReminderScheduler.smartMessage(ctx)?.let { (t, b) ->
                    NotificationHelper(ctx).showNotification(t, b, "home")
                }
                ReminderScheduler.scheduleSmart(ctx)
            }
        }
    }
}

/** يرجّع يجدول التذكيرات بعد إعادة تشغيل الجوال أو تحديث التطبيق أو تغيير الوقت. */
class ReminderBootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_MY_PACKAGE_REPLACED,
            Intent.ACTION_TIME_CHANGED,
            Intent.ACTION_TIMEZONE_CHANGED -> {
                ReminderScheduler.rescheduleAll(context.applicationContext)
                HabitAlarms.reschedule(context.applicationContext)
            }
        }
    }
}
