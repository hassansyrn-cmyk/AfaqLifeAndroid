package com.afaq.life

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONArray

/**
 * آفاق 2.3: تذكير لكل عادة بوقتها (وقت ثابت أو مربوط بالصلاة).
 * الواجهة تحسب مواعيد خمسة أسابيع وترسلها هنا، ونحن نجدولها بـ AlarmManager.
 * تنعاد الجدولة كل ما انفتح التطبيق، وبعد إعادة تشغيل الجوال.
 */
object HabitAlarms {
    private const val PREFS = "afaq_habit_alarms"
    private const val BASE_REQ = 9000
    private const val MAX = 40
    const val ACTION = "com.afaq.life.ACTION_HABIT_ALARM"
    private const val EXTRA_T = "t"
    private const val EXTRA_B = "b"

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    /** json: [{at: ms, t: "title", b: "body"}] */
    @Synchronized fun schedule(ctx: Context, json: String) {
        val arr = runCatching { JSONArray(json) }.getOrNull() ?: return
        cancelAll(ctx)
        val now = System.currentTimeMillis()
        var n = 0
        val kept = JSONArray()
        for (i in 0 until arr.length()) {
            if (i >= 1800) break
            val o = arr.optJSONObject(i) ?: continue
            val at = o.optLong("at", 0L)
            if (at <= now + 5_000 || at > now + 36L * 86_400_000) continue
            val t = o.optString("t").take(80)
            val b = o.optString("b").take(160)
            if (n < MAX) setAlarm(ctx, at, pending(ctx, n++, t, b))
            kept.put(o)
        }
        prefs(ctx).edit().putInt("count", n).putString("json", kept.toString()).apply()
    }

    @Synchronized fun reschedule(ctx: Context) {
        val json = prefs(ctx).getString("json", null) ?: return
        schedule(ctx, json)
    }

    @Synchronized fun cancelAll(ctx: Context) {
        prefs(ctx).edit().remove("json").apply()
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val count = prefs(ctx).getInt("count", MAX)
        for (i in 0 until maxOf(count, 0)) {
            val pi = PendingIntent.getBroadcast(
                ctx, BASE_REQ + i, Intent(ctx, HabitAlarmReceiver::class.java).setAction(ACTION),
                PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
            ) ?: continue
            am.cancel(pi); pi.cancel()
        }
        prefs(ctx).edit().putInt("count", 0).apply()
    }

    private fun pending(ctx: Context, i: Int, t: String, b: String): PendingIntent =
        PendingIntent.getBroadcast(
            ctx, BASE_REQ + i,
            Intent(ctx, HabitAlarmReceiver::class.java).setAction(ACTION).putExtra(EXTRA_T, t).putExtra(EXTRA_B, b),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

    private fun setAlarm(ctx: Context, at: Long, pi: PendingIntent) {
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        try {
            val exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()
            if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
        } catch (_: SecurityException) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
        }
    }

    fun title(intent: Intent) = intent.getStringExtra(EXTRA_T) ?: "آفاق"
    fun body(intent: Intent) = intent.getStringExtra(EXTRA_B) ?: ""
}

class HabitAlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != HabitAlarms.ACTION) return
        val job = goAsync()
        Thread {
            try { HabitAlarms.reschedule(context.applicationContext) }
            finally { job.finish() }
        }.start()
        NotificationHelper(context.applicationContext).showNotification(HabitAlarms.title(intent), HabitAlarms.body(intent), "home")
    }
}
