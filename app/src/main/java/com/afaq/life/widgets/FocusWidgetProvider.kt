package com.afaq.life.widgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.widget.RemoteViews
import com.afaq.life.MainActivity
import com.afaq.life.R

/**
 * ودجة مؤقت التركيز (Focus Timer Widget) v1.7
 *
 * الميزات:
 * - عرض الوقت المتبقي للجلسة الحالية + زر للبدء/الإيقاف
 * - اختيار الوقت من الودجة (5، 10، 15، 25، 45 دقيقة)
 * - عند الانتهاء: إشعار + اهتزاز + صوت
 * - يزامن مع FocusTimerService في الخلفية
 */
class FocusWidgetProvider : AppWidgetProvider() {

    companion object {
        private const val PREFS_NAME = "afaq_focus_widget_prefs"
        private const val KEY_FOCUS_REMAINING = "focus_remaining_ms"
        private const val KEY_FOCUS_TOTAL = "focus_total_ms"
        private const val KEY_FOCUS_RUNNING = "focus_running"
        private const val KEY_FOCUS_END_AT = "focus_end_at"
        private const val KEY_FOCUS_SESSIONS_TODAY = "focus_sessions_today"
        private const val KEY_FOCUS_DATE = "focus_date"
        private const val KEY_FOCUS_SELECTED_MINUTES = "focus_selected_minutes"

        const val ACTION_START = "com.afaq.life.ACTION_FOCUS_START"
        const val ACTION_STOP = "com.afaq.life.ACTION_FOCUS_STOP"
        const val ACTION_SET_DURATION = "com.afaq.life.ACTION_FOCUS_SET_DURATION"
        const val EXTRA_MINUTES = "minutes"

        const val DEFAULT_MINUTES = 25

        /**
         * تحديث بيانات الودجة من WebView.
         */
        fun updateWidgetData(
            context: Context,
            remainingMs: Long,
            totalMs: Long,
            running: Boolean,
            endAt: Long,
            sessionsToday: Int
        ) {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
            prefs.putLong(KEY_FOCUS_REMAINING, remainingMs)
            prefs.putLong(KEY_FOCUS_TOTAL, totalMs)
            prefs.putBoolean(KEY_FOCUS_RUNNING, running)
            prefs.putLong(KEY_FOCUS_END_AT, endAt)
            prefs.putInt(KEY_FOCUS_SESSIONS_TODAY, sessionsToday)
            prefs.putString(KEY_FOCUS_DATE, todayKey())
            // احفظ الدقائق المختارة من totalMs
            if (totalMs > 0) {
                prefs.putInt(KEY_FOCUS_SELECTED_MINUTES, (totalMs / 60000).toInt())
            }
            prefs.apply()
            refreshAllWidgets(context)
        }

        fun refreshAllWidgets(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val cn = ComponentName(context, FocusWidgetProvider::class.java)
            val ids = mgr.getAppWidgetIds(cn)
            for (id in ids) {
                val rv = buildRemoteViewsStatic(context, id)
                mgr.updateAppWidget(id, rv)
            }
        }

        private fun todayKey(): String {
            val d = java.util.Calendar.getInstance()
            return "${d.get(java.util.Calendar.YEAR)}-${String.format("%02d", d.get(java.util.Calendar.MONTH) + 1)}-${String.format("%02d", d.get(java.util.Calendar.DAY_OF_MONTH))}"
        }

        private fun buildRemoteViewsStatic(context: Context, appWidgetId: Int): RemoteViews {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val today = todayKey()
            val savedDate = prefs.getString(KEY_FOCUS_DATE, "") ?: ""
            val sessionsToday = if (savedDate == today) prefs.getInt(KEY_FOCUS_SESSIONS_TODAY, 0) else 0
            val selectedMinutes = prefs.getInt(KEY_FOCUS_SELECTED_MINUTES, DEFAULT_MINUTES)
            val total = prefs.getLong(KEY_FOCUS_TOTAL, selectedMinutes * 60 * 1000L)
            val running = prefs.getBoolean(KEY_FOCUS_RUNNING, false)
            val endAt = prefs.getLong(KEY_FOCUS_END_AT, 0)

            // احسب الوقت المتبقي
            var remaining = prefs.getLong(KEY_FOCUS_REMAINING, total)
            if (running && endAt > 0) {
                remaining = endAt - System.currentTimeMillis()
                if (remaining < 0) remaining = 0
            }

            val views = RemoteViews(context.packageName, R.layout.widget_focus)
            views.setTextViewText(R.id.widgetFocusTitle, context.getString(R.string.widget_focus_title))

            // تنسيق الوقت MM:SS
            val mins = (remaining / 60000).toInt()
            val secs = ((remaining % 60000) / 1000).toInt()
            val timeStr = String.format("%02d:%02d", mins, secs)
            views.setTextViewText(R.id.widgetFocusTime, timeStr)

            views.setTextViewText(
                R.id.widgetFocusSub,
                if (running) context.getString(R.string.widget_focus_running)
                else if (remaining > 0 && remaining < total) context.getString(R.string.widget_focus_paused)
                else context.getString(R.string.widget_focus_tap_start)
            )

            views.setTextViewText(
                R.id.widgetFocusSessions,
                context.getString(R.string.widget_focus_sessions, sessionsToday)
            )

            // زر البدء/الإيقاف
            val btnText = if (running) context.getString(R.string.widget_focus_stop)
                          else context.getString(R.string.widget_focus_start)
            views.setTextViewText(R.id.widgetFocusBtn, btnText)

            val actionIntent = Intent(context, FocusWidgetProvider::class.java).apply {
                action = if (running) ACTION_STOP else ACTION_START
                putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
            }
            val actionPending = PendingIntent.getBroadcast(
                context, appWidgetId, actionIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widgetFocusBtn, actionPending)

            // أزرار اختيار المدة (5، 10، 25، 45 دقيقة)
            val durationButtons = listOf(
                Triple(R.id.widgetFocusDur5, 5, 5000),
                Triple(R.id.widgetFocusDur10, 10, 5010),
                Triple(R.id.widgetFocusDur25, 25, 5025),
                Triple(R.id.widgetFocusDur45, 45, 5045)
            )
            for ((btnId, minutes, requestCode) in durationButtons) {
                val isSelected = minutes == selectedMinutes && !running
                // ظلل الزر المختار بتغيير النص
                val label = if (isSelected) "▶ $minutes" else "$minutes"
                views.setTextViewText(btnId, label)

                val durIntent = Intent(context, FocusWidgetProvider::class.java).apply {
                    action = ACTION_SET_DURATION
                    putExtra(EXTRA_MINUTES, minutes)
                    putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
                }
                val durPending = PendingIntent.getBroadcast(
                    context, requestCode, durIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                views.setOnClickPendingIntent(btnId, durPending)
            }

            // النقر على العنوان يفتح التطبيق
            val openIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                putExtra("target_screen", "pomodoro")
            }
            val openPending = PendingIntent.getActivity(
                context, 3001, openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widgetFocusRoot, openPending)

            return views
        }
    }

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        for (id in appWidgetIds) {
            val rv = buildRemoteViewsStatic(context, id)
            appWidgetManager.updateAppWidget(id, rv)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        when (intent.action) {
            ACTION_START -> {
                val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                var remaining = prefs.getLong(KEY_FOCUS_REMAINING, 0)
                val selectedMinutes = prefs.getInt(KEY_FOCUS_SELECTED_MINUTES, DEFAULT_MINUTES)
                val total = prefs.getLong(KEY_FOCUS_TOTAL, selectedMinutes * 60 * 1000L)
                if (remaining <= 0) remaining = total
                val endAt = System.currentTimeMillis() + remaining
                updateWidgetData(context, remaining, total, true, endAt, prefs.getInt(KEY_FOCUS_SESSIONS_TODAY, 0))

                // ابدأ خدمة المؤقت
                try {
                    com.afaq.life.FocusTimerService.startService(
                        context,
                        remaining,
                        "focus",
                        prefs.getInt(KEY_FOCUS_SESSIONS_TODAY, 0)
                    )
                } catch (_: Exception) {}
            }
            ACTION_STOP -> {
                val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                val selectedMinutes = prefs.getInt(KEY_FOCUS_SELECTED_MINUTES, DEFAULT_MINUTES)
                val total = selectedMinutes * 60 * 1000L
                val sessions = prefs.getInt(KEY_FOCUS_SESSIONS_TODAY, 0)
                updateWidgetData(context, total, total, false, 0, sessions)

                // أوقف خدمة المؤقت
                try {
                    com.afaq.life.FocusTimerService.stopService(context)
                } catch (_: Exception) {}
            }
            ACTION_SET_DURATION -> {
                val minutes = intent.getIntExtra(EXTRA_MINUTES, DEFAULT_MINUTES)
                val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                val total = minutes * 60 * 1000L
                prefs.edit()
                    .putInt(KEY_FOCUS_SELECTED_MINUTES, minutes)
                    .putLong(KEY_FOCUS_TOTAL, total)
                    .putLong(KEY_FOCUS_REMAINING, total)
                    .putBoolean(KEY_FOCUS_RUNNING, false)
                    .putLong(KEY_FOCUS_END_AT, 0)
                    .apply()
                refreshAllWidgets(context)
            }
            Intent.ACTION_BOOT_COMPLETED -> {
                refreshAllWidgets(context)
            }
        }
    }
}
