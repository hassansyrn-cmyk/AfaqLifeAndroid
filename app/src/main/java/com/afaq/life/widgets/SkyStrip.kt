package com.afaq.life.widgets

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import com.afaq.life.SkyColors
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/** رأس ودجة العادات: سماء هذا الوقت، وقوس اليوم، ونقطة تضيء مع كل عادة منجزة. */
internal object SkyStrip {
    private const val W = 660
    private const val H = 210

    fun draw(minute: Int, wake: Int, sleep: Int, dots: List<Pair<Float, Boolean>>, rtl: Boolean): Bitmap {
        val bmp = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        val clip = Path().apply { addRoundRect(RectF(0f, 0f, W.toFloat(), H.toFloat()), 44f, 44f, Path.Direction.CW) }
        val sky = SkyColors.at(minute)
        p.shader = LinearGradient(0f, 0f, 0f, H.toFloat(), sky, floatArrayOf(0f, .46f, .8f, 1f), Shader.TileMode.CLAMP)
        c.drawPath(clip, p)
        p.shader = null
        c.save()
        c.clipPath(clip)

        p.color = 0x73101F2A
        c.drawPath(Path().apply {
            moveTo(0f, H - 26f)
            cubicTo(120f, H - 62f, 230f, H - 50f, 340f, H - 26f)
            cubicTo(450f, H - 4f, 560f, H - 8f, W.toFloat(), H - 44f)
            lineTo(W.toFloat(), H.toFloat())
            lineTo(0f, H.toFloat())
            close()
        }, p)

        fun point(q: Float): FloatArray {
            val a = .3 + (PI - .6) * q
            val x = cos(a) * 285
            return floatArrayOf((if (rtl) W / 2 + x else W / 2 - x).toFloat(), (H + 16 - sin(a) * 162).toFloat())
        }
        fun arc(from: Float, to: Float) = Path().apply {
            for (i in 0..40) {
                val (x, y) = point(from + (to - from) * i / 40)
                if (i == 0) moveTo(x, y) else lineTo(x, y)
            }
        }
        val now = SkyColors.position(minute, wake, sleep)
        p.style = Paint.Style.STROKE
        p.strokeCap = Paint.Cap.ROUND
        p.color = 0x8CFFFFFF.toInt()
        p.strokeWidth = 3f
        c.drawPath(arc(0f, 1f), p)
        p.color = 0xFFFFF1CC.toInt()
        p.strokeWidth = 6f
        if (now > 0f) c.drawPath(arc(0f, now), p)
        p.style = Paint.Style.FILL

        val (sx, sy) = point(now)
        p.shader = RadialGradient(sx, sy, 74f, intArrayOf(0xA6FFE3A6.toInt(), 0x00FFE3A6), null, Shader.TileMode.CLAMP)
        c.drawCircle(sx, sy, 74f, p)
        p.shader = null
        p.color = if (SkyColors.isDay(minute)) 0xFFFFE2A3.toInt() else 0xFFF4F1E2.toInt()
        c.drawCircle(sx, sy, 19f, p)

        var last = -1f
        for ((at, lit) in dots.sortedBy { it.first }) {
            val q = maxOf(at.coerceIn(0f, 1f), last + .055f).coerceAtMost(1f)
            last = q
            val (x, y) = point(q)
            if (lit) {
                p.color = 0x59FFC15E
                c.drawCircle(x, y, 21f, p)
            }
            p.color = 0xFFFFFFFF.toInt()
            c.drawCircle(x, y, 12.5f, p)
            p.color = if (lit) 0xFFFFC15E.toInt() else sky[1]
            c.drawCircle(x, y, 8.5f, p)
        }

        c.restore()
        return bmp
    }
}
