package com.afaq.life

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build

class NotificationHelper(private val context: Context) {
    private val channelId = "afaq_reminders"

    init {
        createChannel()
    }

    fun showNotification(title: String, body: String) = showNotification(title, body, null)

    /** v2.0: الإشعار بيفتح الشاشة المناسبة لما تضغط عليه. */
    fun showNotification(title: String, body: String, targetScreen: String?, habit: Intent? = null) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            return
        }

        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            if (targetScreen != null) putExtra("target_screen", targetScreen)
        }
        val pendingIntent = PendingIntent.getActivity(
            context,
            targetScreen?.hashCode() ?: 0,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(context, channelId)
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(context)
        }

        val notificationId = if (habit != null) habit.getStringExtra("id").orEmpty().hashCode() else System.currentTimeMillis().toInt()
        if (habit != null) {
            val ar = habit.getBooleanExtra("ar", true)
            fun action(kind: String, label: String) {
                val event = Intent(habit).setAction(kind).putExtra("nid", notificationId)
                val pi = PendingIntent.getBroadcast(context, notificationId, event,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
                builder.addAction(Notification.Action.Builder(R.drawable.ic_stat_afaq, label, pi).build())
            }
            action(HabitAlarms.DONE, if (ar) "أنجزت الهدف" else "Goal met")
            action(HabitAlarms.LATER, if (ar) "بعد ١٥ دقيقة" else "In 15 min")
            action(HabitAlarms.SKIP, if (ar) "تجاهل" else "Dismiss")
        }
        val notification = builder
            .setSmallIcon(R.drawable.ic_stat_afaq)
            .setContentTitle(title.ifBlank { context.getString(R.string.app_name_english) })
            .setContentText(body)
            .setStyle(Notification.BigTextStyle().bigText(body))
            .setContentIntent(pendingIntent)
            .setPriority(Notification.PRIORITY_DEFAULT)
            .setAutoCancel(true)
            .setVibrate(longArrayOf(0, 180, 80, 180))
            .build()

        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.notify(notificationId, notification)
    }

    private fun createChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return

        val channel = NotificationChannel(
            channelId,
            context.getString(R.string.notification_channel_name),
            NotificationManager.IMPORTANCE_DEFAULT
        ).apply {
            description = context.getString(R.string.notification_channel_description)
            enableVibration(true)
        }

        val manager = context.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(channel)
    }
}
