package com.afaq.life

import android.app.Activity
import android.health.connect.*
import android.health.connect.datatypes.StepsRecord
import android.os.OutcomeReceiver
import androidx.activity.result.contract.ActivityResultContracts
import android.content.pm.PackageManager
import android.os.Bundle
import android.widget.TextView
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

@androidx.annotation.RequiresApi(34)
class HorizonSteps(private val host: MainActivity) {
    private val permission = "android.permission.health.READ_STEPS"
    private val request = host.registerForActivityResult(ActivityResultContracts.RequestPermission()) {
        if (it) read(false) else result(-2)
    }

    private fun result(n: Long) {
        if (!host.isDestroyed) host.callJs("window.hzSteps && window.hzSteps($n)")
    }

    fun read(ask: Boolean = true) {
        try {
            val client = host.getSystemService(HealthConnectManager::class.java) ?: return result(-1)
            if (host.checkSelfPermission(permission) != PackageManager.PERMISSION_GRANTED) {
                if (ask) request.launch(permission) else result(-2)
                return
            }
            val midnight = LocalDate.now().atStartOfDay(ZoneId.systemDefault()).toInstant()
            val range = TimeInstantRangeFilter.Builder().setStartTime(midnight).setEndTime(Instant.now()).build()
            val metric = StepsRecord.STEPS_COUNT_TOTAL
            val query = AggregateRecordsRequest.Builder<Long>(range).addAggregationType(metric).build()
            client.aggregate(query, host.mainExecutor,
                object : OutcomeReceiver<AggregateRecordsResponse<Long>, HealthConnectException> {
                    override fun onResult(data: AggregateRecordsResponse<Long>) = result(data.get(metric) ?: 0L)
                    override fun onError(error: HealthConnectException) = result(-1)
                })
        } catch (_: Exception) { result(-1) }
    }
}
