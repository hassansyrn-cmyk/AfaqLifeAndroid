package com.afaq.life

/**
 * آفاق 3: ألوان السماء خارج الويب (أشرطة النظام وودجة العادات).
 * حساب صافٍ بلا أندرويد حتى يُختبر وحده.
 */
object SkyColors {
    /** الدقيقة من اليوم، ثم أربعة ألوان من أعلى السماء إلى الأفق. */
    private val KEYS = arrayOf(
        intArrayOf(255, 0x04101A, 0x0A2230, 0x123843, 0x1D4A4F),
        intArrayOf(325, 0x0A1C33, 0x243B5A, 0x77566F, 0xDE8F70),
        intArrayOf(402, 0x1F4E6B, 0x5F8E9C, 0xE2A987, 0xFFD59B),
        intArrayOf(520, 0x135E78, 0x3F8FA0, 0xA3CCC4, 0xF6E3BA),
        intArrayOf(740, 0x10627F, 0x348CA4, 0x93C7CB, 0xEEE9CC),
        intArrayOf(950, 0x1B6074, 0x57929A, 0xDDBE88, 0xF8C26E),
        intArrayOf(1058, 0x22405F, 0x8A6070, 0xE37F58, 0xFFC069),
        intArrayOf(1094, 0x14233F, 0x5A3D5E, 0xC95F57, 0xF5A05C),
        intArrayOf(1172, 0x071422, 0x133044, 0x2C4D5A, 0x5B6A68),
        intArrayOf(1235, 0x04101A, 0x0A2230, 0x123843, 0x1D4A4F)
    )

    fun mix(a: Int, b: Int, t: Float): Int {
        var out = 0xFF
        for (shift in intArrayOf(16, 8, 0)) {
            val x = (a shr shift) and 0xFF
            val y = (b shr shift) and 0xFF
            out = (out shl 8) or (x + (y - x) * t).toInt().coerceIn(0, 255)
        }
        return out
    }

    fun at(minute: Int): IntArray {
        val m = ((minute % 1440) + 1440) % 1440
        val next = KEYS.indexOfFirst { it[0] > m }
        val b = if (next < 0) KEYS[0] else KEYS[next]
        val a = if (next <= 0) KEYS[KEYS.size - 1] else KEYS[next - 1]
        val span = ((b[0] - a[0]) % 1440 + 1440) % 1440
        val t = if (span == 0) 0f else (((m - a[0]) % 1440 + 1440) % 1440).toFloat() / span
        return IntArray(4) { mix(a[it + 1], b[it + 1], t) }
    }

    fun isDay(minute: Int): Boolean = minute in 385..1095

    /** موضع دقيقة على قوس اليوم بين الاستيقاظ (0) والنوم (1)، ويصح حين يعبر اليوم منتصف الليل. */
    fun position(minute: Int, wake: Int, sleep: Int): Float {
        val len = ((sleep - wake) % 1440 + 1440) % 1440
        if (len == 0) return 0f
        val d = ((minute - wake) % 1440 + 1440) % 1440
        // بعد النوم وقبل الاستيقاظ: أقرب الطرفين
        if (d > len) return if (d - len < 1440 - d) 1f else 0f
        return d.toFloat() / len
    }

    /** يقبل لونًا من ستة أرقام فقط، وإلا يعيد البديل. */
    fun parse(hex: String?, fallback: Int): Int =
        if (hex != null && Regex("#[0-9a-fA-F]{6}").matches(hex)) hex.substring(1).toInt(16) or (0xFF shl 24) else fallback
}
