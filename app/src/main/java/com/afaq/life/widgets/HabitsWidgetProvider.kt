package com.afaq.life.widgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.view.View
import android.widget.RemoteViews
import com.afaq.life.MainActivity
import com.afaq.life.R
import org.json.JSONArray
import org.json.JSONObject

/**
 * آفاق 2.2: ودجة "عاداتك اليوم".
 * تعرض حتى 5 عادات مستحقة اليوم، ولمسة على العادة تعلّمها منجزة (أو تلغيها).
 * التطبيق يرسل قائمة اليوم (updateHabitsWidget)، والودجة تحفظ لمساتها في طابور
 * يقرأه التطبيق عند الفتح (takeHabitsWidgetQueue) حتى تبقى البيانات بمكان واحد.
 */
class HabitsWidgetProvider : AppWidgetProvider() {

    companion object {
        private const val PREFS = "afaq_habits_widget"
        private const val KEY_LIST = "list"
        private const val KEY_DATE = "date"
        private const val KEY_QUEUE = "queue"
        private const val KEY_TITLE = "title"
        const val ACTION_TOGGLE = "com.afaq.life.ACTION_TOGGLE_HABIT"
        private const val EXTRA_INDEX = "habit_index"
        private const val MAX_ROWS = 5

        private val rowIds = intArrayOf(R.id.habitRow1, R.id.habitRow2, R.id.habitRow3, R.id.habitRow4, R.id.habitRow5)
        private val checkIds = intArrayOf(R.id.habitCheck1, R.id.habitCheck2, R.id.habitCheck3, R.id.habitCheck4, R.id.habitCheck5)
        private val labelIds = intArrayOf(R.id.habitLabel1, R.id.habitLabel2, R.id.habitLabel3, R.id.habitLabel4, R.id.habitLabel5)

        fun todayKey(): String {
            val d = java.util.Calendar.getInstance()
            return "${d.get(java.util.Calendar.YEAR)}-${String.format(java.util.Locale.ROOT, "%02d", d.get(java.util.Calendar.MONTH) + 1)}-${String.format(java.util.Locale.ROOT, "%02d", d.get(java.util.Calendar.DAY_OF_MONTH))}"
        }

        /** من التطبيق: [{id,label,done}] لليوم + عنوان باللغة الحالية. */
        fun update(context: Context, json: String, title: String) {
            val arr = runCatching { JSONArray(json) }.getOrNull() ?: return
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                .putString(KEY_LIST, arr.toString())
                .putString(KEY_DATE, todayKey())
                .putString(KEY_TITLE, title.take(40))
                .apply()
            refreshAll(context)
        }

        /** يرجّع لمسات الودجة اللي ما وصلت للتطبيق بعد، ويفرّغ الطابور. */
        fun takeQueue(context: Context): String {
            val p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            val q = p.getString(KEY_QUEUE, "[]") ?: "[]"
            p.edit().putString(KEY_QUEUE, "[]").apply()
            return q
        }

        fun refreshAll(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val ids = mgr.getAppWidgetIds(ComponentName(context, HabitsWidgetProvider::class.java))
            for (id in ids) mgr.updateAppWidget(id, build(context, id))
        }

        fun requestPin(context: Context): Boolean {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return false
            val mgr = context.getSystemService(AppWidgetManager::class.java) ?: return false
            if (!mgr.isRequestPinAppWidgetSupported) return false
            return runCatching { mgr.requestPinAppWidget(ComponentName(context, HabitsWidgetProvider::class.java), null, null) }.getOrDefault(false)
        }

        private fun list(context: Context): JSONArray {
            val p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            val arr = runCatching { JSONArray(p.getString(KEY_LIST, "[]")) }.getOrDefault(JSONArray())
            // يوم جديد: كل العادات ترجع غير منجزة لين يفتح التطبيق ويرسل قائمة اليوم
            if (p.getString(KEY_DATE, "") != todayKey()) {
                for (i in 0 until arr.length()) arr.optJSONObject(i)?.put("done", false)?.put("qty", 0)
            }
            return arr
        }

        /** سماء هذا الوقت. قوائم 2.6.0 المحفوظة بلا مواعيد، فتتوزع نقاطها بالتساوي حتى يُفتح التطبيق. */
        private fun sky(arr: JSONArray, rtl: Boolean): android.graphics.Bitmap {
            val c = java.util.Calendar.getInstance()
            val minute = c.get(java.util.Calendar.HOUR_OF_DAY) * 60 + c.get(java.util.Calendar.MINUTE)
            val first = arr.optJSONObject(0)
            val wake = (first?.optInt("wake", 390) ?: 390).coerceIn(0, 1439)
            val sleep = (first?.optInt("sleep", 1350) ?: 1350).coerceIn(0, 1439)
            val n = minOf(arr.length(), 14)
            val dots = (0 until n).map { i ->
                val o = arr.optJSONObject(i)
                val at = o?.optInt("at", -1) ?: -1
                val q = if (at in 0..1439) com.afaq.life.SkyColors.position(at, wake, sleep) else (i + 1f) / (n + 1)
                q to (o?.optBoolean("done") == true)
            }
            return SkyStrip.draw(minute, wake, sleep, dots, rtl)
        }

        private fun build(context: Context, widgetId: Int): RemoteViews {
            val p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            val views = RemoteViews(context.packageName, R.layout.widget_habits)
            val arr = list(context)
            var done = 0
            val rows = arr.optJSONObject(0)?.optInt("rows", MAX_ROWS) ?: MAX_ROWS
            val n = minOf(arr.length(), rows.coerceIn(1, MAX_ROWS))
            for (i in 0 until arr.length()) if (arr.optJSONObject(i)?.optBoolean("done") == true) done++
            views.setTextViewText(R.id.widgetHabitsTitle, p.getString(KEY_TITLE, null) ?: context.getString(R.string.widget_habits_title))
            val arabic = p.getString(KEY_TITLE, "")?.any { it in 'ء'..'ي' } == true
            val total = arr.length()
            val count = when {
                total == 0 -> if (arabic) "ابدأ هنا" else "Start here"
                // «2 / 4» تنقلب في سطر عربي، فتُكتب كلامًا
                arabic -> (if (done == total) "✓ " else "") + "$done من $total"
                done == total -> "✓ $done / $total"
                else -> "$done / $total"
            }
            views.setTextViewText(R.id.widgetHabitsCount, count)
            views.setImageViewBitmap(R.id.widgetHabitsSky, sky(arr, arabic))
            // لغة التطبيق قد تختلف عن لغة الهاتف، والاتجاه يتبع التطبيق
            views.setInt(R.id.widgetHabitsRoot, "setLayoutDirection", if (arabic) View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR)
            views.setViewVisibility(R.id.widgetHabitsEmpty, if (n == 0) View.VISIBLE else View.GONE)
            for (i in 0 until MAX_ROWS) {
                if (i >= n) { views.setViewVisibility(rowIds[i], View.GONE); continue }
                val o = arr.optJSONObject(i) ?: JSONObject()
                val isDone = o.optBoolean("done")
                views.setViewVisibility(rowIds[i], View.VISIBLE)
                val goal = o.optInt("goal", 1)
                val label = o.optString("label").take(32) + if (goal > 1) " · " + o.optInt("qty") + "/" + goal else ""
                views.setTextViewText(labelIds[i], label)
                val hint = when {
                    isDone -> if (arabic) "مكتملة، اضغط للتراجع" else "Completed, tap to undo"
                    goal > 1 -> if (arabic) "أضف وحدة" else "Add one"
                    else -> if (arabic) "سجّل الإنجاز" else "Mark complete"
                }
                views.setContentDescription(rowIds[i], "$label · $hint")
                views.setImageViewResource(checkIds[i], if (isDone) R.drawable.widget_check_on else R.drawable.widget_check_off)
                val tap = Intent(context, HabitsWidgetProvider::class.java).apply {
                    action = ACTION_TOGGLE
                    putExtra(EXTRA_INDEX, i)
                    putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId)
                }
                views.setOnClickPendingIntent(
                    rowIds[i],
                    PendingIntent.getBroadcast(context, 700 + i, tap, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
                )
            }
            val open = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                putExtra("target_screen", "home")
            }
            views.setOnClickPendingIntent(
                R.id.widgetHabitsHeader,
                PendingIntent.getActivity(context, 799, open, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            )
            return views
        }
    }

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        for (id in appWidgetIds) appWidgetManager.updateAppWidget(id, build(context, id))
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action != ACTION_TOGGLE) return
        val idx = intent.getIntExtra(EXTRA_INDEX, -1)
        val p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val arr = list(context)
        val o = arr.optJSONObject(idx) ?: return
        val goal = o.optInt("goal", 1).coerceIn(1, 999)
        val qty = if (o.optBoolean("done")) 0 else (o.optInt("qty") + 1).coerceAtMost(goal)
        o.put("qty", qty)
        val now = qty == goal
        o.put("done", now)
        val queue = runCatching { JSONArray(p.getString(KEY_QUEUE, "[]")) }.getOrDefault(JSONArray())
        queue.put(JSONObject().put("id", o.optString("id")).put("date", todayKey()).put("qty", qty).put("done", now))
        p.edit()
            .putString(KEY_LIST, arr.toString())
            .putString(KEY_DATE, todayKey())
            .putString(KEY_QUEUE, queue.toString())
            .apply()
        refreshAll(context)
    }
}
