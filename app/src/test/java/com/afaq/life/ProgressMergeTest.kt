package com.afaq.life

import org.junit.Test
import org.junit.Assert.*

class ProgressMergeTest {
    private val a = "reading:2026-12-20"
    private val b = "water:2026-12-21"
    private val on = mapOf(a to true)
    private val off = mapOf(a to false)
    private val empty = emptyMap<String,Boolean>()
    @Test fun joinIndependentDays() {
        assertEquals(on + (b to true), ProgressMerge.merge(empty,on,mapOf(b to true)))
    }
    @Test fun preserveUndoBothDirections() {
        assertEquals(off,ProgressMerge.merge(on,off,on))
        assertEquals(off,ProgressMerge.merge(on,on,off))
    }
    @Test fun neverWipeOnMissingHistory() {
        assertEquals(on,ProgressMerge.merge(on,empty,on))
        assertEquals(on,ProgressMerge.merge(empty,on,off))
    }
    @Test fun commutativeAndIdempotent() {
        for (base in listOf(on,off,empty)) for (left in listOf(on,off,empty)) for(right in listOf(on,off,empty)) {
            val merged = ProgressMerge.merge(base,left,right)
            assertEquals(merged,ProgressMerge.merge(base,right,left))
            assertEquals(merged,ProgressMerge.merge(base,merged,merged))
        }
    }
    @Test(expected=IllegalArgumentException::class) fun rejectOtherData() {
        ProgressMerge.merge(empty,empty,mapOf("journal" to true))
    }
    @Test fun convertDuration() {
        assertEquals(0L,ProgressMerge.minutes(-1))
        assertEquals(480L,ProgressMerge.minutes(28800000))
    }
}
