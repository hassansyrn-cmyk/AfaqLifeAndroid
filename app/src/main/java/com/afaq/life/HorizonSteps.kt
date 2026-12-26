package com.afaq.life

import android.app.Activity
import android.os.Build
import android.os.Bundle
import android.widget.TextView
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

class StepPrivacyActivity : Activity() {
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        setContentView(TextView(this).apply {
            setPadding(48,120,48,48)
            textSize = 18f
            text = "يقرأ آفاق مجموع خطوات اليوم عند طلبك فقط. لا يحفظ عدد الخطوات ولا يرسله إلى خوادم آفاق أو الإعلانات. يمكنك إلغاء الإذن من Health Connect.\n\nAfaq reads today's step total on request. Counts are not stored, uploaded or used for ads. Revoke access in Health Connect."
        })
    }
}

@androidx.annotation.RequiresApi(28)
class HorizonSteps(private val host: MainActivity) {
    private val permission = HealthPermission.getReadPermission(StepsRecord::class)
    private val request = host.registerForActivityResult(
        PermissionController.createRequestPermissionResultContract()
    ) { granted -> if (permission in granted) read(false) else result(-2) }

    private fun result(n: Long) = host.callJs("window.hzSteps && window.hzSteps($n)")
    fun read(ask: Boolean = true) {
        host.lifecycleScope.launch {
            try {
                if (HealthConnectClient.getSdkStatus(host) != HealthConnectClient.SDK_AVAILABLE) {
                    result(-1)
                    return@launch
                }
                val client = HealthConnectClient.getOrCreate(host)
                if (permission !in client.permissionController.getGrantedPermissions()) {
                    if (ask) request.launch(setOf(permission)) else result(-2)
                    return@launch
                }
                val midnight = LocalDate.now().atStartOfDay(ZoneId.systemDefault()).toInstant()
                val data = client.aggregate(AggregateRequest(
                    metrics = setOf(StepsRecord.COUNT_TOTAL),
                    timeRangeFilter = TimeRangeFilter.between(midnight, Instant.now())
                ))
                result(data[StepsRecord.COUNT_TOTAL] ?: 0L)
            } catch (_: Exception) { result(-1) }
        }
    }
}
