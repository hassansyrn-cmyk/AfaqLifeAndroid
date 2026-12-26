package com.afaq.life

/** Per-day three-way merge. An absent day never deletes another device's history. */
object ProgressMerge {
    private val entry = Regex("[a-zA-Z0-9_-]{1,96}:[0-9]{4}-[0-9]{2}-[0-9]{2}")
    fun merge(base: Map<String, Boolean>, local: Map<String, Boolean>, remote: Map<String, Boolean>): Map<String, Boolean> {
        val result = sortedMapOf<String, Boolean>()
        for (key in local.keys + remote.keys) {
            require(entry.matches(key))
            val a = local[key]
            val b = remote[key]
            result[key] = when {
                a == null -> requireNotNull(b)
                b == null || a == b -> a
                base[key] == a -> b
                base[key] == b -> a
                else -> true
            }
        }
        return result
    }
    fun minutes(milliseconds: Long): Long = milliseconds.coerceAtLeast(0L) / 60000L
}
