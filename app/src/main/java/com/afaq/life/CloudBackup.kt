package com.afaq.life

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.security.KeyStore
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.PBEKeySpec
import javax.crypto.spec.SecretKeySpec

/**
 * آفاق برو: نسخة احتياطية مشفّرة في مكان يختاره المستخدم (Google Drive أو غيره)
 * عبر منتقي ملفات النظام، بدون حساب ولا خادم ولا إعداد OAuth.
 *
 * الملف: "AFAQB1" + خوارزمية (بايت) + salt(16) + iv(12) + نص مشفّر AES-GCM.
 * المفتاح يُشتق من عبارة السر (PBKDF2)، ويُحفظ على الجهاز مغلّفًا بمفتاح Android Keystore
 * حتى يصير النسخ التلقائي بدون ما نسأل عن العبارة كل مرة.
 */
object CloudBackup {
    private const val PREFS = "afaq_cloud"
    private const val WRAP_ALIAS = "afaq_backup_wrap"
    private val MAGIC = "AFAQB1".toByteArray(Charsets.US_ASCII)
    private const val ALG_SHA256: Byte = 1
    private const val ALG_SHA1: Byte = 2
    private const val ITERATIONS = 120_000
    const val FILE_NAME = "afaq-cloud-backup.afaq"

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun statusJson(ctx: Context): String {
        val p = prefs(ctx)
        return JSONObject()
            .put("linked", p.getString("uri", null) != null && p.getString("wrapped", null) != null)
            .put("last", p.getLong("last", 0L))
            .put("lastOk", p.getBoolean("last_ok", false))
            .toString()
    }

    fun unlink(ctx: Context) {
        val uri = prefs(ctx).getString("uri", null)
        if (uri != null) runCatching {
            ctx.contentResolver.releasePersistableUriPermission(
                Uri.parse(uri), Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
            )
        }
        prefs(ctx).edit().clear().apply()
    }

    private fun bestAlg(): Byte = if (runCatching { SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256") }.isSuccess) ALG_SHA256 else ALG_SHA1

    private fun derive(passphrase: String, salt: ByteArray, alg: Byte): ByteArray {
        val name = if (alg == ALG_SHA256) "PBKDF2WithHmacSHA256" else "PBKDF2WithHmacSHA1"
        val spec = PBEKeySpec(passphrase.toCharArray(), salt, ITERATIONS, 256)
        try {
            return SecretKeyFactory.getInstance(name).generateSecret(spec).encoded
        } finally {
            spec.clearPassword()
        }
    }

    private fun wrapKey(): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getKey(WRAP_ALIAS, null) as? SecretKey)?.let { return it }
        val gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        gen.init(
            KeyGenParameterSpec.Builder(WRAP_ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build()
        )
        return gen.generateKey()
    }

    /** يشتق المفتاح من العبارة ويحفظه مغلّفًا. يُستدعى بخيط خلفي لأن الاشتقاق ياخذ ثانية تقريبًا. */
    fun rememberPassphrase(ctx: Context, passphrase: String, salt: ByteArray? = null, alg: Byte? = null) {
        val a = alg ?: bestAlg()
        val s = salt ?: ByteArray(16).also { SecureRandom().nextBytes(it) }
        val key = derive(passphrase, s, a)
        val c = Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.ENCRYPT_MODE, wrapKey())
        val wrapped = c.doFinal(key)
        key.fill(0)
        prefs(ctx).edit()
            .putString("wrapped", b64(wrapped))
            .putString("wrap_iv", b64(c.iv))
            .putString("salt", b64(s))
            .putInt("alg", a.toInt())
            .apply()
    }

    private fun storedKey(ctx: Context): ByteArray? {
        val p = prefs(ctx)
        val wrapped = p.getString("wrapped", null) ?: return null
        val iv = p.getString("wrap_iv", null) ?: return null
        return runCatching {
            val c = Cipher.getInstance("AES/GCM/NoPadding")
            c.init(Cipher.DECRYPT_MODE, wrapKey(), GCMParameterSpec(128, unb64(iv)))
            c.doFinal(unb64(wrapped))
        }.getOrNull()
    }

    fun setUri(ctx: Context, uri: Uri) {
        runCatching {
            ctx.contentResolver.takePersistableUriPermission(
                uri, Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
            )
        }
        prefs(ctx).edit().putString("uri", uri.toString()).apply()
    }

    /** يشفّر النسخة ويكتبها في المكان المربوط. يرجّع true إذا نجح. */
    fun write(ctx: Context, json: String): Boolean {
        val p = prefs(ctx)
        val uri = p.getString("uri", null) ?: return false
        val salt = p.getString("salt", null)?.let { unb64(it) } ?: return false
        val alg = p.getInt("alg", ALG_SHA256.toInt()).toByte()
        val key = storedKey(ctx) ?: return false
        val ok = runCatching {
            val c = Cipher.getInstance("AES/GCM/NoPadding")
            c.init(Cipher.ENCRYPT_MODE, SecretKeySpec(key, "AES"))
            val enc = c.doFinal(json.toByteArray(Charsets.UTF_8))
            val out = ByteArrayOutputStream()
            out.write(MAGIC); out.write(byteArrayOf(alg)); out.write(salt); out.write(c.iv); out.write(enc)
            val bytes = out.toByteArray()
            val stream = runCatching { ctx.contentResolver.openOutputStream(Uri.parse(uri), "wt") }.getOrNull()
                ?: ctx.contentResolver.openOutputStream(Uri.parse(uri), "w")
            stream?.use { it.write(bytes) } != null
        }.getOrDefault(false)
        key.fill(0)
        p.edit().putLong("last", System.currentTimeMillis()).putBoolean("last_ok", ok).apply()
        return ok
    }

    /** يفك ملف نسخة بعبارة السر. يرجّع النص أو null إذا العبارة غلط أو الملف مو نسخة آفاق. */
    fun seal(json: String, phrase: String): ByteArray {
        val salt = ByteArray(16).also { SecureRandom().nextBytes(it) }
        val algorithm = bestAlg()
        val key = derive(phrase, salt, algorithm)
        try {
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.ENCRYPT_MODE, SecretKeySpec(key, "AES"))
            return MAGIC + byteArrayOf(algorithm) + salt + cipher.iv + cipher.doFinal(json.toByteArray())
        } finally { key.fill(0) }
    }

    fun decrypt(bytes: ByteArray, passphrase: String): Pair<String, Pair<ByteArray, Byte>>? {
        val head = MAGIC.size + 1 + 16 + 12
        if (bytes.size <= head || !bytes.copyOfRange(0, MAGIC.size).contentEquals(MAGIC)) return null
        val alg = bytes[MAGIC.size]
        val salt = bytes.copyOfRange(MAGIC.size + 1, MAGIC.size + 17)
        val iv = bytes.copyOfRange(MAGIC.size + 17, head)
        return runCatching {
            val key = derive(passphrase, salt, alg)
            val c = Cipher.getInstance("AES/GCM/NoPadding")
            c.init(Cipher.DECRYPT_MODE, SecretKeySpec(key, "AES"), GCMParameterSpec(128, iv))
            val text = String(c.doFinal(bytes.copyOfRange(head, bytes.size)), Charsets.UTF_8)
            key.fill(0)
            text to (salt to alg)
        }.getOrNull()
    }

    private fun b64(b: ByteArray) = Base64.encodeToString(b, Base64.NO_WRAP)
    private fun unb64(s: String) = Base64.decode(s, Base64.NO_WRAP)
}
