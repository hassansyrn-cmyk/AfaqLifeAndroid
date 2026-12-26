package com.afaq.life

import android.util.Base64
import org.json.JSONArray
import org.json.JSONObject
import java.net.URL
import java.util.concurrent.atomic.AtomicBoolean
import javax.net.ssl.HttpsURLConnection

/** Explicit cross-device transfers. Access tokens never enter the WebView or disk. */
class AfaqVault(private val activity: MainActivity) {
    private val busy = AtomicBoolean()
    private val host = "https://kpkjubbwcbnnfhtvhzdh.supabase.co"
    private val publishable = "sb_publishable_JSro6gC18dj9Jqq-mQSgDw_FpStInRw"
    private var token = ""
    private var revision: String? = null
    private val table = "/rest/v1/afaq_vault"
    private fun request(path: String, method: String, body: JSONObject? = null): String {
        val c = URL(host + path).openConnection() as HttpsURLConnection
        try {
            c.connectTimeout = 12000
            c.readTimeout = 25000
            c.instanceFollowRedirects = false
            c.requestMethod = method
            c.setRequestProperty("apikey", publishable)
            c.setRequestProperty("Content-Type", "application/json")
            if (path.startsWith("/rest/")) {
                check(token.isNotBlank())
                c.setRequestProperty("Authorization", "Bearer $token")
                c.setRequestProperty("Prefer", "return=representation")
            }
            if (body != null) {
                c.doOutput = true
                c.outputStream.use { it.write(body.toString().toByteArray()) }
            }
            if (c.responseCode == 409) return "[]"
            check(c.responseCode in 200..299)
            return c.inputStream.bufferedReader().use { it.readText() }
        } finally { c.disconnect() }
    }

    private fun notifyUi(status: String, data: String = "") {
        activity.callJs("window.hzVaultResult && window.hzVaultResult(" +
            JSONObject.quote(status) + "," + JSONObject.quote(data) + ")")
    }
    fun runAction(action: String, input: String) {
        if (!busy.compareAndSet(false, true)) return
        Thread {
            try {
                val args = JSONObject(input)
                when (action) {
                    "register", "login" -> {
                        token = ""
                        revision = null
                        val auth = JSONObject().put("email", args.getString("email"))
                            .put("password", args.getString("password"))
                        val path = if (action == "register") "signup" else "token?grant_type=password"
                        val result = JSONObject(request("/auth/v1/$path", "POST", auth))
                        token = result.optString("access_token")
                        notifyUi(if (token.isBlank()) "verify" else "ready")
                    }
                    "logout" -> {
                        token = ""
                        revision = null
                        notifyUi("out")
                    }
                    "pull" -> {
                        val rows = JSONArray(request("$table?select=revision,payload", "GET"))
                        val row = rows.optJSONObject(0)
                        if (row == null) { revision = null; notifyUi("empty") }
                        else {
                            val bytes = Base64.decode(row.getString("payload"), Base64.NO_WRAP)
                            val clear = CloudBackup.decrypt(bytes, args.getString("phrase"))
                            if (clear == null) notifyUi("phrase")
                            else {
                                revision = row.getString("revision")
                                notifyUi("preview", clear.first)
                            }
                        }
                    }
                    "push" -> {
                        check(ProBilling.isPro(activity))
                        val phrase = args.getString("phrase")
                        require(phrase.length >= 12)
                        val encrypted = CloudBackup.seal(args.getString("backup"), phrase)
                        val payload = Base64.encodeToString(encrypted, Base64.NO_WRAP)
                        require(payload.length <= 4_000_000)
                        val body = JSONObject().put("payload", payload)
                        val rev = revision
                        val rows = JSONArray(if (rev == null) request("$table?select=revision", "POST", body)
                            else request("$table?revision=eq.$rev&select=revision", "PATCH", body))
                        if (rows.length() == 0) notifyUi("conflict")
                        else {
                            revision = rows.getJSONObject(0).getString("revision")
                            notifyUi("saved")
                        }
                    }
                    "delete" -> {
                        request("$table?owner=not.is.null", "DELETE")
                        revision = null
                        notifyUi("deleted")
                    }
                }
            } catch (_: Exception) { notifyUi("error") }
            finally { busy.set(false) }
        }.start()
    }
}
