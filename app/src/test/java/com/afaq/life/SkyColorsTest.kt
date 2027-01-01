package com.afaq.life

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SkyColorsTest {
    @Test fun everyMinuteIsAnOpaqueColour() {
        for (m in -1440..2880) for (c in SkyColors.at(m)) assertEquals(0xFF, c ushr 24)
        assertEquals(SkyColors.at(0).toList(), SkyColors.at(1440).toList())
    }
    @Test fun nightIsDarkAndNoonIsBright() {
        fun sum(c: Int) = ((c shr 16) and 0xFF) + ((c shr 8) and 0xFF) + (c and 0xFF)
        assertTrue(sum(SkyColors.at(0)[3]) < 250)
        assertTrue(sum(SkyColors.at(740)[3]) > 600)
        // منتصف الليل ثابت اللون، لا يمتزج بالفجر
        assertEquals(SkyColors.at(1300).toList(), SkyColors.at(120).toList())
    }
    @Test fun dayShiftPosition() {
        assertEquals(0f, SkyColors.position(390, 390, 1350), .001f)
        assertEquals(.5f, SkyColors.position(870, 390, 1350), .001f)
        assertEquals(1f, SkyColors.position(1350, 390, 1350), .001f)
        assertEquals(1f, SkyColors.position(1400, 390, 1350), .001f)
        assertEquals(0f, SkyColors.position(330, 390, 1350), .001f)
    }
    @Test fun nightWorkerPositionCrossesMidnight() {
        // يستيقظ 3 عصرًا وينام 8 صباحًا
        assertEquals(0f, SkyColors.position(900, 900, 480), .001f)
        assertEquals(540f / 1020f, SkyColors.position(0, 900, 480), .001f)
        assertEquals(1f, SkyColors.position(500, 900, 480), .001f)
    }
    @Test fun onlyRealColoursAreAccepted() {
        assertEquals(0xFF135E78.toInt(), SkyColors.parse("#135E78", 1))
        for (bad in listOf(null, "", "red", "#FFF", "#135E7", "#135E788", "135E78")) assertEquals(1, SkyColors.parse(bad, 1))
        assertTrue(SkyColors.isDay(740)); assertFalse(SkyColors.isDay(1300))
    }
}
