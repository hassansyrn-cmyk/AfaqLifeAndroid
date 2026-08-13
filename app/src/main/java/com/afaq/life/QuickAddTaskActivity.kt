package com.afaq.life

import android.app.Activity
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.util.TypedValue
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import com.afaq.life.widgets.TodosWidgetProvider

/**
 * Activity شفافة تُفتح من ودجة المهام لإضافة مهمة سريعة.
 * تظهر كـ dialog صغير عائم فوق الشاشة الرئيسية.
 */
class QuickAddTaskActivity : Activity() {

    companion object {
        const val EXTRA_ACTION = "action"
        const val ACTION_ADD = "add"
        const val ACTION_TOGGLE = "toggle"
        const val EXTRA_TASK_INDEX = "task_index"
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val action = intent.getStringExtra(EXTRA_ACTION) ?: ACTION_ADD

        when (action) {
            ACTION_ADD -> showAddDialog()
            ACTION_TOGGLE -> {
                val idx = intent.getIntExtra(EXTRA_TASK_INDEX, -1)
                if (idx >= 0) toggleTaskFromWidget(idx)
                finish()
            }
            else -> finish()
        }
    }

    private fun showAddDialog() {
        // خلفية شفافة
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#CC000000"))
            setPadding(48, 48, 48, 48)
            gravity = Gravity.CENTER
        }

        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#F8F5ED"))
            setPadding(40, 32, 40, 24)
            val params = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            )
            layoutParams = params
            elevation = 16f
        }
        // زاوية مستديرة
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            val shape = android.graphics.drawable.GradientDrawable()
            shape.shape = android.graphics.drawable.GradientDrawable.RECTANGLE
            shape.setColor(Color.parseColor("#F8F5ED"))
            shape.cornerRadius = 32f
            shape.setStroke(1, Color.parseColor("#E7E1D2"))
            card.background = shape
        }

        // العنوان
        val title = TextView(this).apply {
            text = "إضافة مهمة سريعة"
            setTextColor(Color.parseColor("#26342F"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 18f)
            setTypeface(typeface, android.graphics.Typeface.BOLD)
            gravity = Gravity.CENTER
            setPadding(0, 0, 0, 16)
        }
        card.addView(title)

        // حقل الإدخال
        val input = EditText(this).apply {
            hint = "اكتب المهمة هنا..."
            setTextColor(Color.parseColor("#26342F"))
            setHintTextColor(Color.parseColor("#6D7B75"))
            setBackgroundColor(Color.parseColor("#FFFFFF"))
            setPadding(24, 16, 24, 16)
            textSize = 14f
            imeOptions = EditorInfo.IME_ACTION_DONE
            setOnEditorActionListener { _, actionId, event ->
                if (actionId == EditorInfo.IME_ACTION_DONE ||
                    (event != null && event.keyCode == KeyEvent.KEYCODE_ENTER && event.action == KeyEvent.ACTION_DOWN)) {
                    val text = this.text.toString().trim()
                    if (text.isNotEmpty()) {
                        addTaskFromWidget(text)
                        finish()
                        true
                    } else {
                        false
                    }
                } else {
                    false
                }
            }
        }
        // زاوية مستديرة للحقل
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            val shape = android.graphics.drawable.GradientDrawable()
            shape.shape = android.graphics.drawable.GradientDrawable.RECTANGLE
            shape.setColor(Color.parseColor("#FFFFFF"))
            shape.cornerRadius = 16f
            shape.setStroke(1, Color.parseColor("#E7E1D2"))
            input.background = shape
        }
        card.addView(input)

        // صف الأزرار
        val btnRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setPadding(0, 20, 0, 0)
        }

        // زر الإلغاء
        val cancelBtn = Button(this).apply {
            text = "إلغاء"
            setTextColor(Color.parseColor("#6D7B75"))
            setBackgroundColor(Color.TRANSPARENT)
            setPadding(20, 12, 20, 12)
            val params = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            params.setMargins(0, 0, 8, 0)
            layoutParams = params
            setOnClickListener { finish() }
        }
        btnRow.addView(cancelBtn)

        // زر الإضافة
        val addBtn = Button(this).apply {
            text = "إضافة"
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#4A6760"))
            setPadding(20, 12, 20, 12)
            val params = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            layoutParams = params
            setOnClickListener {
                val text = input.text.toString().trim()
                if (text.isNotEmpty()) {
                    addTaskFromWidget(text)
                    finish()
                } else {
                    Toast.makeText(this@QuickAddTaskActivity, "اكتب مهمة أولاً", Toast.LENGTH_SHORT).show()
                }
            }
        }
        // زاوية مستديرة للزر
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            val shape = android.graphics.drawable.GradientDrawable()
            shape.shape = android.graphics.drawable.GradientDrawable.RECTANGLE
            shape.setColor(Color.parseColor("#4A6760"))
            shape.cornerRadius = 24f
            addBtn.background = shape
        }
        btnRow.addView(addBtn)

        card.addView(btnRow)
        root.addView(card)

        setContentView(root)

        // اعرض لوحة المفاتيح تلقائيًا
        input.requestFocus()
        val imm = getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager
        imm.showSoftInput(input, InputMethodManager.SHOW_IMPLICIT)
    }

    private fun addTaskFromWidget(text: String) {
        val prefs = getSharedPreferences("afaq_widget_todos_list", Context.MODE_PRIVATE)
        val json = prefs.getString("todos_json", "[]") ?: "[]"
        val list = parseTodosJson(json).toMutableList()
        list.add(TodoItem(text = text, done = false, createdAt = System.currentTimeMillis()))
        saveTodosJson(prefs, list)
        TodosWidgetProvider.refreshAllWidgetsStatic(this)
        Toast.makeText(this, "تمت إضافة المهمة", Toast.LENGTH_SHORT).show()
    }

    private fun toggleTaskFromWidget(index: Int) {
        val prefs = getSharedPreferences("afaq_widget_todos_list", Context.MODE_PRIVATE)
        val json = prefs.getString("todos_json", "[]") ?: "[]"
        val list = parseTodosJson(json).toMutableList()
        if (index in list.indices) {
            list[index] = list[index].copy(done = !list[index].done)
            saveTodosJson(prefs, list)
            TodosWidgetProvider.refreshAllWidgetsStatic(this)
        }
    }

    data class TodoItem(val text: String, val done: Boolean, val createdAt: Long)

    private fun parseTodosJson(json: String): List<TodoItem> {
        val list = mutableListOf<TodoItem>()
        // تحليل JSON بسيط (التطبيق يستخدم تنسيق: [{text,done,createdAt},...])
        val regex = Regex("""\{"text":"(.*?)","done":(true|false),"createdAt":(\d+)\}""")
        for (match in regex.findAll(json)) {
            val text = match.groupValues[1].replace("\\\"", "\"").replace("\\\\", "\\")
            val done = match.groupValues[2].toBoolean()
            val createdAt = match.groupValues[3].toLong()
            list.add(TodoItem(text, done, createdAt))
        }
        return list
    }

    private fun saveTodosJson(prefs: SharedPreferences, list: List<TodoItem>) {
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
        prefs.edit().putString("todos_json", sb.toString()).apply()
    }
}
