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
import com.afaq.life.QuickAddTaskActivity
import com.afaq.life.R

/**
 * ودجة قائمة المهام - تعرض حتى 5 مهام مع:
 * - زر ✓ لشطب كل مهمة مباشرة من الودجة
 * - زر + لإضافة مهمة سريعة من الودجة
 * - عدّاد المنجز/الإجمالي
 *
 * الودجة تقرأ/تكتب المهام من SharedPreferences المشتركة مع التطبيق.
 */
class TodosWidgetProvider : AppWidgetProvider() {

    companion object {
        const val PREFS_NAME = "afaq_widget_todos_list"
        const val KEY_TODOS_JSON = "todos_json"
        const val ACTION_ADD = "com.afaq.life.ACTION_TODO_ADD"
        const val ACTION_TOGGLE = "com.afaq.life.ACTION_TODO_TOGGLE"
        const val EXTRA_TASK_INDEX = "task_index"
        const val MAX_LINES = 5

        data class TodoItem(val text: String, val done: Boolean, val createdAt: Long)

        /**
         * تحديث الودجة من WebView (عند تغيير المهام في التطبيق).
         * يأخذ JSON بتنسيق التطبيق ويحفظه في SharedPreferences.
         */
        fun updateWidgetDataFromApp(context: Context, todosJson: String) {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            prefs.edit().putString(KEY_TODOS_JSON, todosJson).apply()
            refreshAllWidgetsStatic(context)
        }

        fun refreshAllWidgetsStatic(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val cn = ComponentName(context, TodosWidgetProvider::class.java)
            val ids = mgr.getAppWidgetIds(cn)
            for (id in ids) {
                val rv = buildRemoteViewsStatic(context, id)
                mgr.updateAppWidget(id, rv)
            }
        }

        private fun parseTodos(json: String): List<TodoItem> {
            val list = mutableListOf<TodoItem>()
            val regex = Regex("""\{"text":"(.*?)","done":(true|false),"createdAt":(\d+)\}""")
            for (match in regex.findAll(json)) {
                val text = match.groupValues[1].replace("\\\"", "\"").replace("\\\\", "\\")
                val done = match.groupValues[2].toBoolean()
                val createdAt = match.groupValues[3].toLong()
                list.add(TodoItem(text, done, createdAt))
            }
            return list
        }

        private fun saveTodos(context: Context, list: List<TodoItem>) {
            val sb = StringBuilder("[")
            list.forEachIndexed { i, item ->
                if (i > 0) sb.append(",")
                sb.append("{\"text\":\"")
                sb.append(item.text.replace("\\", "\\\\").replace("\"", "\\\""))
                sb.append("\",\"done\":")
                sb.append(item.done)
                sb.append(",\"createdAt\":")
                sb.append(item.createdAt)
                sb.append("}")
            }
            sb.append("]")
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            prefs.edit().putString(KEY_TODOS_JSON, sb.toString()).apply()
        }

        private fun buildRemoteViewsStatic(context: Context, appWidgetId: Int): RemoteViews {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val json = prefs.getString(KEY_TODOS_JSON, "[]") ?: "[]"
            val list = parseTodos(json)

            val views = RemoteViews(context.packageName, R.layout.widget_todos)
            views.setTextViewText(R.id.widgetTodosTitle, context.getString(R.string.widget_todos_title))

            val total = list.size
            val done = list.count { it.done }

            // اعرض أول MAX_LINES مهمة (غير المنجزة أولًا)
            val sorted = list.sortedWith(compareBy({ it.done }, { -it.createdAt }))
            val display = sorted.take(MAX_LINES)

            val lineIds = listOf(
                R.id.todoLine1, R.id.todoLine2, R.id.todoLine3,
                R.id.todoLine4, R.id.todoLine5
            )

            for (i in lineIds.indices) {
                if (i < display.size) {
                    val item = display[i]
                    // اعرض النص (مع شطب إذا منجز)
                    val displayText = if (item.done) "✓ ${item.text}" else "○ ${item.text}"
                    views.setTextViewText(lineIds[i], displayText)
                    views.setViewVisibility(lineIds[i], android.view.View.VISIBLE)

                    // النقر على السطر يشطب المهمة (يفتح activity شفافة)
                    val toggleIntent = Intent(context, QuickAddTaskActivity::class.java).apply {
                        action = QuickAddTaskActivity.ACTION_TOGGLE
                        putExtra(QuickAddTaskActivity.EXTRA_ACTION, QuickAddTaskActivity.ACTION_TOGGLE)
                        putExtra(QuickAddTaskActivity.EXTRA_TASK_INDEX, list.indexOf(item))
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_HISTORY)
                    }
                    val togglePending = PendingIntent.getActivity(
                        context, 4000 + i, toggleIntent,
                        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                    )
                    views.setOnClickPendingIntent(lineIds[i], togglePending)
                } else {
                    views.setViewVisibility(lineIds[i], android.view.View.GONE)
                }
            }

            // عدّاد
            views.setTextViewText(
                R.id.widgetTodosCount,
                if (total > 0) "$done / $total" else "0"
            )

            // نص فرعي
            views.setTextViewText(
                R.id.widgetTodosSub,
                if (total == 0) context.getString(R.string.widget_todos_empty)
                else if (done >= total) context.getString(R.string.widget_todos_all_done)
                else context.getString(R.string.widget_todos_sub)
            )

            // زر + لإضافة مهمة (يفتح QuickAddTaskActivity)
            val addIntent = Intent(context, QuickAddTaskActivity::class.java).apply {
                action = QuickAddTaskActivity.ACTION_ADD
                putExtra(QuickAddTaskActivity.EXTRA_ACTION, QuickAddTaskActivity.ACTION_ADD)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_HISTORY)
            }
            val addPending = PendingIntent.getActivity(
                context, 4100, addIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widgetTodosAddBtn, addPending)

            // النقر على العنوان يفتح التطبيق الكامل
            val openIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                putExtra("target_screen", "todos")
            }
            val openPending = PendingIntent.getActivity(
                context, 2001, openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widgetTodosRoot, openPending)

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
            ACTION_TOGGLE -> {
                val idx = intent.getIntExtra(EXTRA_TASK_INDEX, -1)
                if (idx >= 0) {
                    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                    val json = prefs.getString(KEY_TODOS_JSON, "[]") ?: "[]"
                    val list = parseTodos(json).toMutableList()
                    if (idx in list.indices) {
                        list[idx] = list[idx].copy(done = !list[idx].done)
                        saveTodos(context, list)
                        refreshAllWidgetsStatic(context)
                    }
                }
            }
            Intent.ACTION_BOOT_COMPLETED -> {
                refreshAllWidgetsStatic(context)
            }
        }
    }
}
