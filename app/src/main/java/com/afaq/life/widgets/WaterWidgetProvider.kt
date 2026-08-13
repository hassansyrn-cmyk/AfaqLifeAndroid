package com.afaq.life.widgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import com.afaq.life.MainActivity
import com.afaq.life.R

/**
 * ودجة شرب الماء v1.8
 *
 * تعرض 8 كؤوس يمكن لمسها مباشرة لتعبئتها/إفراغها (نفس سلوك التطبيق).
 * - لمس كوب فارغ يملأه (ويملأ كل الأكواب قبله)
 * - لمس كوب ممتلئ يفرغه (ويفرغ كل الأكواب بعده)
 * - النقر على العنوان يفتح التطبيق على شاشة الماء
 *
 * المزامنة عكسية: التطبيق يقرأ قيمة الودجة عند الفتح.
 */
class WaterWidgetProvider : AppWidgetProvider() {

    companion object {
        const val PREFS_NAME = "afaq_widget_prefs"
        const val KEY_WATER_CUPS = "water_cups"
        const val KEY_WATER_DATE = "water_date"
        const val KEY_WATER_GOAL = "water_goal"
        const val KEY_WIDGET_UPDATED_AT = "widget_updated_at"
        const val DEFAULT_GOAL = 8
        const val ACTION_TAP_CUP = "com.afaq.life.ACTION_TAP_CUP"
        const val EXTRA_CUP_INDEX = "cup_index"

        fun updateWidgetData(context: Context, cups: Int, goal: Int) {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
            prefs.putInt(KEY_WATER_CUPS, cups)
            prefs.putInt(KEY_WATER_GOAL, if (goal > 0) goal else DEFAULT_GOAL)
            prefs.putString(KEY_WATER_DATE, todayKey())
            prefs.apply()
            refreshAllWidgets(context)
        }

        fun getCurrentCups(context: Context): Int {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val today = todayKey()
            val savedDate = prefs.getString(KEY_WATER_DATE, "") ?: ""
            return if (savedDate == today) prefs.getInt(KEY_WATER_CUPS, 0) else 0
        }

        fun getCurrentGoal(context: Context): Int {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            return prefs.getInt(KEY_WATER_GOAL, DEFAULT_GOAL)
        }

        fun getWidgetUpdatedAt(context: Context): Long {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            return prefs.getLong(KEY_WIDGET_UPDATED_AT, 0)
        }

        private fun todayKey(): String {
            val d = java.util.Calendar.getInstance()
            return "${d.get(java.util.Calendar.YEAR)}-${String.format("%02d", d.get(java.util.Calendar.MONTH) + 1)}-${String.format("%02d", d.get(java.util.Calendar.DAY_OF_MONTH))}"
        }

        fun refreshAllWidgets(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val cn = ComponentName(context, WaterWidgetProvider::class.java)
            val ids = mgr.getAppWidgetIds(cn)
            for (id in ids) {
                val rv = buildRemoteViewsStatic(context, id)
                mgr.updateAppWidget(id, rv)
            }
        }

        private fun buildRemoteViewsStatic(context: Context, appWidgetId: Int): RemoteViews {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val today = todayKey()
            val savedDate = prefs.getString(KEY_WATER_DATE, "") ?: ""
            val cups = if (savedDate == today) prefs.getInt(KEY_WATER_CUPS, 0) else 0
            val goal = prefs.getInt(KEY_WATER_GOAL, DEFAULT_GOAL)

            val views = RemoteViews(context.packageName, R.layout.widget_water)
            views.setTextViewText(R.id.widgetWaterCount, "$cups / $goal")
            views.setTextViewText(R.id.widgetWaterTitle, context.getString(R.string.widget_water_title))
            views.setTextViewText(
                R.id.widgetWaterSub,
                if (cups >= goal) context.getString(R.string.widget_water_done)
                else context.getString(R.string.widget_water_sub)
            )

            // كل كوب قابل للنقر (لمسه يملأه/يفرغه - نفس سلوك التطبيق)
            val cupIds = listOf(
                R.id.cup1, R.id.cup2, R.id.cup3, R.id.cup4,
                R.id.cup5, R.id.cup6, R.id.cup7, R.id.cup8
            )
            for (i in cupIds.indices) {
                val cupNumber = i + 1 // الكوب رقم 1 إلى 8
                val filled = i < cups
                views.setImageViewResource(
                    cupIds[i],
                    if (filled) R.drawable.widget_cup_filled else R.drawable.widget_cup_empty
                )
                // النقر على الكوب يملأه/يفرغه
                val cupIntent = Intent(context, WaterWidgetProvider::class.java).apply {
                    action = ACTION_TAP_CUP
                    putExtra(EXTRA_CUP_INDEX, cupNumber)
                    putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
                }
                val cupPending = PendingIntent.getBroadcast(
                    context, cupNumber, cupIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                views.setOnClickPendingIntent(cupIds[i], cupPending)
            }

            // النقر على العنوان/العدّاد يفتح التطبيق على شاشة الماء
            val openIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                putExtra("target_screen", "water")
            }
            val openPending = PendingIntent.getActivity(
                context, 1001, openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widgetWaterTitle, openPending)
            views.setOnClickPendingIntent(R.id.widgetWaterCount, openPending)
            views.setOnClickPendingIntent(R.id.widgetWaterSub, openPending)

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
            ACTION_TAP_CUP -> {
                val cupIndex = intent.getIntExtra(EXTRA_CUP_INDEX, 1)
                val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                val today = todayKey()
                val savedDate = prefs.getString(KEY_WATER_DATE, "") ?: ""
                val currentCups = if (savedDate == today) prefs.getInt(KEY_WATER_CUPS, 0) else 0
                val goal = prefs.getInt(KEY_WATER_GOAL, DEFAULT_GOAL)

                // نفس منطق التطبيق: إذا لمس كوب ممتلئ، أفرغه (وكل ما بعده)
                // إذا لمس كوب فارغ، املأه (وكل ما قبله)
                val newCups: Int
                if (cupIndex <= currentCups) {
                    // الكوب ممتلئ - أفرغه (اضبط إلى cupIndex - 1)
                    newCups = cupIndex - 1
                } else {
                    // الكوب فارغ - املأه (اضبط إلى cupIndex)
                    newCups = cupIndex
                }
                val clamped = newCups.coerceIn(0, goal + 4)
                prefs.edit()
                    .putInt(KEY_WATER_CUPS, clamped)
                    .putString(KEY_WATER_DATE, today)
                    .putLong(KEY_WIDGET_UPDATED_AT, System.currentTimeMillis())
                    .apply()
                refreshAllWidgets(context)
            }
            Intent.ACTION_BOOT_COMPLETED -> {
                refreshAllWidgets(context)
            }
        }
    }

    private fun todayKey(): String {
        val d = java.util.Calendar.getInstance()
        return "${d.get(java.util.Calendar.YEAR)}-${String.format("%02d", d.get(java.util.Calendar.MONTH) + 1)}-${String.format("%02d", d.get(java.util.Calendar.DAY_OF_MONTH))}"
    }
}
