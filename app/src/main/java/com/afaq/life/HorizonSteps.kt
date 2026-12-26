package com.afaq.life

import android.app.Activity
import android.health.connect.*
import android.health.connect.datatypes.*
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
            text = "يقرأ آفاق مؤشر النشاط أو النوم المختار لليوم عند طلبك فقط. لا يحفظ القياسات ولا يرسله إلى خوادم آفاق أو الإعلانات. يمكنك إلغاء الإذن من Health Connect.\n\nAfaq reads one selected activity or sleep total today on request. Measurements are not stored, uploaded or used for ads. Revoke access in Health Connect."
        })
    }
}

@androidx.annotation.RequiresApi(34)
class HorizonSteps(private val host: MainActivity) {
    private val permissions = mapOf("steps" to "STEPS", "distance" to "DISTANCE", "sleep" to "SLEEP", "exercise" to "EXERCISE")
    private var pending: String? = null
    private val request = host.registerForActivityResult(ActivityResultContracts.RequestPermission()) {
        val key = pending
        pending = null
        if (key != null) {
            if (it) read(key, false) else result(key,-2)
        }
    }

    private fun result(key: String, n: Long) {
        if (!host.isDestroyed) host.callJs("window.hzMetric && window.hzMetric('$key',$n)")
    }

    fun read(key: String, ask: Boolean = true) {
        val suffix = permissions[key] ?: return
        if (pending != null) return
        val permission = "android.permission.health.READ_$suffix"
        try {
            val client = host.getSystemService(HealthConnectManager::class.java) ?: return result(key,-1)
            if (host.checkSelfPermission(permission) != PackageManager.PERMISSION_GRANTED) {
                if (ask) { pending = key; request.launch(permission) } else result(key,-2)
                return
            }
            val midnight = LocalDate.now().atStartOfDay(ZoneId.systemDefault()).toInstant()
            val range = TimeInstantRangeFilter.Builder().setStartTime(midnight).setEndTime(Instant.now()).build()
            when (key) {
                "steps" -> aggregate(client, range, key, StepsRecord.STEPS_COUNT_TOTAL) { it }
                "sleep" -> aggregate(client, range, key, SleepSessionRecord.SLEEP_DURATION_TOTAL) { ProgressMerge.minutes(it) }
                "exercise" -> aggregate(client, range, key, ExerciseSessionRecord.EXERCISE_DURATION_TOTAL) { ProgressMerge.minutes(it) }
                "distance" -> aggregate(client, range, key, DistanceRecord.DISTANCE_TOTAL) { it.inMeters.toLong() }
            }
        } catch (_: Exception) { pending=null; result(key,-1) }
    }

    private fun <T : Any> aggregate(client: HealthConnectManager, range: TimeRangeFilter, key: String,
                                    metric: AggregationType<T>, convert: (T) -> Long) {
        val query = AggregateRecordsRequest.Builder<T>(range).addAggregationType(metric).build()
        client.aggregate(query,host.mainExecutor,
            object : OutcomeReceiver<AggregateRecordsResponse<T>,HealthConnectException> {
                override fun onResult(data: AggregateRecordsResponse<T>) = result(key,data.get(metric)?.let(convert) ?: -3L)
                override fun onError(error: HealthConnectException) = result(key,-1)
            })
    }
}
