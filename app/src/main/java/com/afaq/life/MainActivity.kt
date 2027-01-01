package com.afaq.life

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.util.Log
import android.view.View
import android.view.ViewGroup
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.LinearLayout
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import com.google.android.gms.ads.AdListener
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.AdSize
import com.google.android.gms.ads.AdView
import com.google.android.gms.ads.LoadAdError
import android.view.HapticFeedbackConstants
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import org.json.JSONObject

class MainActivity : ComponentActivity() {
    private val horizonSteps = if (Build.VERSION.SDK_INT >= 34) HorizonSteps(this) else null
    fun showSteps(metric: String = "steps") {
        if (Build.VERSION.SDK_INT >= 34) horizonSteps?.read(metric)
        else callJs("window.hzSteps && window.hzSteps(-1)")
    }
    private lateinit var webView: WebView
    private lateinit var notificationHelper: NotificationHelper
    private lateinit var consentManager: AdConsentManager

    private lateinit var adContainer: FrameLayout
    private var adView: AdView? = null
    private var isAdRequestInProgress = false
    private var canRequestAds = false

    // آفاق برو: الاشتراك والنسخ السحابي
    lateinit var proBilling: ProBilling
    private var pendingCloudPass: String? = null

    private var currentLanguage = "ar"

    // v2.0: صفحة الويب جاهزة؟ وشاشة بانتظار الفتح (من ودجة أو إشعار)
    private var pageLoaded = false
    private var pendingTargetScreen: String? = null
    private var pendingBackupJson: String? = null
    private lateinit var rootLayout: LinearLayout

    private val createBackupLauncher =
        registerForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
            val json = pendingBackupJson
            pendingBackupJson = null
            var ok = false
            if (uri != null && json != null) {
                ok = runCatching {
                    contentResolver.openOutputStream(uri)?.use { it.write(json.toByteArray(Charsets.UTF_8)) } != null
                }.getOrDefault(false)
            }
            callJs("window.afaqOnBackupExported && window.afaqOnBackupExported($ok)")
        }

    private fun readBackup(uri: Uri): ByteArray? = runCatching {
        contentResolver.openInputStream(uri)?.use { stream ->
            val out = java.io.ByteArrayOutputStream()
            val block = ByteArray(8192)
            while (true) {
                val n = stream.read(block)
                if (n < 0) break
                require(out.size() + n <= 20_000_000)
                out.write(block, 0, n)
            }
            out.toByteArray()
        }
    }.getOrNull()

    private val openBackupLauncher =
        registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
            if (uri == null) return@registerForActivityResult
            Thread {
                val text = readBackup(uri)?.toString(Charsets.UTF_8)?.takeIf { it.length <= 5_000_000 }.orEmpty()
                callJs("window.afaqOnBackupImported && window.afaqOnBackupImported(${JSONObject.quote(text)})")
            }.start()
        }

    fun callJs(code: String) {
        runOnUiThread { if (!isDestroyed && !isFinishing && ::webView.isInitialized) webView.evaluateJavascript(code, null) }
    }

    private val cloudCreateLauncher =
        registerForActivityResult(ActivityResultContracts.CreateDocument("application/octet-stream")) { uri ->
            if (uri == null) {
                CloudBackup.unlink(this)
                callJs("window.afaqOnCloudLinked && window.afaqOnCloudLinked(false)")
            } else {
                CloudBackup.setUri(this, uri)
                callJs("window.afaqOnCloudLinked && window.afaqOnCloudLinked(true)")
            }
        }

    private val cloudOpenLauncher =
        registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
            val pass = pendingCloudPass
            pendingCloudPass = null
            if (uri == null || pass == null) {
                callJs("window.afaqOnCloudRestore && window.afaqOnCloudRestore('', 'cancelled')")
                return@registerForActivityResult
            }
            Thread {
                val bytes = readBackup(uri)
                if (bytes == null || bytes.size > 20_000_000) {
                    callJs("window.afaqOnCloudRestore && window.afaqOnCloudRestore('', 'read')")
                    return@Thread
                }
                val result = CloudBackup.decrypt(bytes, pass)
                if (result == null) {
                    callJs("window.afaqOnCloudRestore && window.afaqOnCloudRestore('', 'wrong')")
                    return@Thread
                }
                callJs("window.afaqOnCloudRestore && window.afaqOnCloudRestore(${JSONObject.quote(result.first)}, 'ok')")
            }.start()
        }

    /** يحفظ عبارة السر ثم يفتح منتقي الملفات ليختار المستخدم مكان النسخة (مثل Google Drive). */
    fun startCloudSetup(passphrase: String) {
        Thread {
            val ok = runCatching { CloudBackup.rememberPassphrase(this, passphrase) }.isSuccess
            runOnUiThread {
                if (!ok) {
                    callJs("window.afaqOnCloudLinked && window.afaqOnCloudLinked(false)")
                } else {
                    runCatching { cloudCreateLauncher.launch(CloudBackup.FILE_NAME) }
                        .onFailure { callJs("window.afaqOnCloudLinked && window.afaqOnCloudLinked(false)") }
                }
            }
        }.start()
    }

    fun startCloudRestore(passphrase: String) {
        pendingCloudPass = passphrase
        runCatching { cloudOpenLauncher.launch(arrayOf("*/*")) }
            .onFailure { pendingCloudPass = null }
    }

    fun cloudWrite(json: String) {
        Thread {
            val ok = CloudBackup.write(this, json)
            callJs("window.afaqOnCloudBackup && window.afaqOnCloudBackup($ok)")
        }.start()
    }

    fun isProBillingReady(): Boolean = ::proBilling.isInitialized

    /** يُستدعى كل ما تغيّرت حالة البرو: يشيل الإعلانات أو يرجّعها، ويخبر الواجهة. */
    fun onProStateChanged() {
        runOnUiThread {
            applyAdsForPro()
            callJs("window.afaqOnProState && window.afaqOnProState(${ProBilling.stateJson(this)})")
        }
    }

    private fun applyAdsForPro() {
        if (!::adContainer.isInitialized) return
        if (ProBilling.isPro(this)) {
            adView?.destroy()
            adView = null
            adContainer.removeAllViews()
            adContainer.visibility = View.GONE
            isAdRequestInProgress = false
        } else if (canRequestAds && adView == null) {
            loadBannerAd()
        }
    }

    fun startBackupExport(json: String, fileName: String) {
        pendingBackupJson = json
        runCatching { createBackupLauncher.launch(fileName) }
            .onFailure { callJs("window.afaqOnBackupExported && window.afaqOnBackupExported(false)") }
    }

    fun startBackupImport() {
        runCatching { openBackupLauncher.launch(arrayOf("application/json", "text/plain", "application/octet-stream", "*/*")) }
    }

    fun performHaptic(kind: String) {
        if (!::webView.isInitialized) return
        val constant = when (kind) {
            "success" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) HapticFeedbackConstants.CONFIRM else HapticFeedbackConstants.LONG_PRESS
            "heavy" -> HapticFeedbackConstants.LONG_PRESS
            "soft" -> HapticFeedbackConstants.CLOCK_TICK
            else -> HapticFeedbackConstants.KEYBOARD_TAP
        }
        webView.performHapticFeedback(constant)
    }

    /** شريط الحالة بلون أعلى السماء، وكل ما تحته بلون الأرض. */
    private class Ground(var top: Int, var ground: Int) : android.graphics.drawable.Drawable() {
        private val paint = android.graphics.Paint()
        var inset = 0
        override fun draw(canvas: android.graphics.Canvas) {
            paint.color = ground
            canvas.drawRect(bounds, paint)
            paint.color = top
            canvas.drawRect(0f, 0f, bounds.width().toFloat(), inset.toFloat(), paint)
        }
        override fun setAlpha(alpha: Int) = Unit
        override fun setColorFilter(filter: android.graphics.ColorFilter?) = Unit
        @Deprecated("Deprecated in Java")
        override fun getOpacity() = android.graphics.PixelFormat.OPAQUE
    }

    private val ground by lazy { Ground(SPLASH, SPLASH) }

    /** الويب يرسل لون أعلى السماء ولون الأرض كلما تغيّرت الشاشة أو الوقت. */
    fun setBarColors(top: String, bottom: String, lightIcons: Boolean, dark: Boolean) {
        val sky = SkyColors.parse(top, if (dark) GROUND_DARK else GROUND_LIGHT)
        val floor = SkyColors.parse(bottom, if (dark) GROUND_DARK else GROUND_LIGHT)
        paintBars(sky, floor, lightIcons, dark)
    }

    private fun paintBars(top: Int, floor: Int, lightIcons: Boolean, lightNavIcons: Boolean) {
        ground.top = top
        ground.ground = floor
        ground.invalidateSelf()
        if (Build.VERSION.SDK_INT < 35) {
            @Suppress("DEPRECATION")
            window.statusBarColor = top
            // قبل أندرويد 8 لا يقبل شريط التنقل أيقونات داكنة، فيبقى داكنًا
            @Suppress("DEPRECATION")
            window.navigationBarColor = if (Build.VERSION.SDK_INT < 26 && !lightNavIcons) SPLASH else floor
        }
        if (::webView.isInitialized) webView.setBackgroundColor(floor)
        if (::adContainer.isInitialized) adContainer.setBackgroundColor(floor)
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        controller.isAppearanceLightStatusBars = !lightIcons
        controller.isAppearanceLightNavigationBars = !lightNavIcons
    }

    /** v2.0: لون أشرطة النظام يتبع الوضع الداكن/الفاتح بالتطبيق. */
    fun applySystemTheme(dark: Boolean) {
        val bg = if (dark) GROUND_DARK else GROUND_LIGHT
        paintBars(bg, bg, dark, dark)
    }

    /** يكتب صورة الويب في ذاكرة مؤقتة خاصة، ثم يفتح نافذة المشاركة بإذن قراءة لمرة واحدة. */
    fun shareImage(base64: String, text: String) {
        if (base64.length > 12_000_000) return
        Thread {
            val file = runCatching {
                val bytes = android.util.Base64.decode(base64, android.util.Base64.DEFAULT)
                require(bytes.size > 8 && bytes[0] == 0x89.toByte() && bytes[1] == 'P'.code.toByte() && bytes[2] == 'N'.code.toByte() && bytes[3] == 'G'.code.toByte())
                val dir = java.io.File(cacheDir, "shared").apply { mkdirs() }
                java.io.File(dir, "afaq.png").apply { writeBytes(bytes) }
            }.getOrNull()
            runOnUiThread {
                if (isDestroyed || isFinishing) return@runOnUiThread
                runCatching {
                    val send = Intent(Intent.ACTION_SEND)
                    if (file == null) {
                        send.type = "text/plain"
                    } else {
                        val uri = androidx.core.content.FileProvider.getUriForFile(this, "$packageName.files", file)
                        send.type = "image/png"
                        send.putExtra(Intent.EXTRA_STREAM, uri)
                        send.clipData = android.content.ClipData.newRawUri(null, uri)
                        send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    }
                    send.putExtra(Intent.EXTRA_TEXT, text.take(2000))
                    startActivity(Intent.createChooser(send, null))
                }
            }
        }.start()
    }
    private var lastBackPressTime = 0L

    fun updateLanguage(lang: String) {
        currentLanguage = lang
    }

    private fun handleExitFlow() {
        val currentTime = System.currentTimeMillis()
        if (currentTime - lastBackPressTime < 2000) {
            finish()
        } else {
            lastBackPressTime = currentTime
            val msg = if (currentLanguage == "ar") {
                "اضغط مرة أخرى للخروج"
            } else {
                "Press again to exit"
            }
            android.widget.Toast.makeText(this, msg, android.widget.Toast.LENGTH_SHORT).show()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)


        notificationHelper = NotificationHelper(this)

        consentManager = AdConsentManager(this)
        proBilling = ProBilling(this)


        webView = WebView(this)
        webView.setBackgroundColor(SPLASH)

        // v1.8: اقرأ target_screen من intent (من ودجة أو إشعار)
        handleTargetScreen(intent)

        // Root container is a vertical LinearLayout to place WebView on top and Banner at the bottom.
        val mainLayout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            id = View.generateViewId()
            background = ground
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }

        // Configure WebView layout parameters
        webView.layoutParams = LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            0,
            1.0f // Weight 1.0 to fill all available space on top of the banner
        )

        configureWebView()
        mainLayout.addView(webView)

        // Banner layout container at the bottom
        adContainer = FrameLayout(this).apply {
            id = View.generateViewId()
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            )
            setBackgroundColor(SPLASH)
            visibility = View.GONE // GONE initially, hides space until loaded
        }
        mainLayout.addView(adContainer)

        WindowCompat.setDecorFitsSystemWindows(window, false)
        if (Build.VERSION.SDK_INT >= 29) window.isNavigationBarContrastEnforced = false
        setContentView(mainLayout)
        rootLayout = mainLayout
        // بلون شاشة البداية حتى ترسم الصفحة سماءها، فلا تومض شاشة بيضاء
        paintBars(SPLASH, SPLASH, true, true)

        // v2.0: Android 15+ يرسم التطبيق تحت شريط الحالة وشريط التنقل (edge-to-edge).
        // نضيف مسافات بقدر الأشرطة والكيبورد حتى ما يختفي شي تحتها.
        ViewCompat.setOnApplyWindowInsetsListener(mainLayout) { v, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
            v.setPadding(bars.left, bars.top, bars.right, maxOf(bars.bottom, ime.bottom))
            ground.inset = bars.top
            ground.invalidateSelf()
            WindowInsetsCompat.CONSUMED
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (::webView.isInitialized) {
                    webView.evaluateJavascript("window.handleAndroidBackButton ? window.handleAndroidBackButton() : false") { result ->
                        val handled = result == "true"
                        if (!handled) {
                            handleExitFlow()
                        }
                    }
                } else {
                    handleExitFlow()
                }
            }
        })

        if (savedInstanceState == null) {
            webView.loadUrl(LOCAL_INDEX_URL)
        } else {
            if (webView.restoreState(savedInstanceState) == null) webView.loadUrl(LOCAL_INDEX_URL)
        }

    }

    private var servicesStarted = false
    private fun startServices() {
        if (servicesStarted || isDestroyed || isFinishing) return
        servicesStarted = true
        proBilling.start()
        // Start Consent process and load Ads when allowed
        consentManager.gatherConsent(object : AdConsentManager.ConsentListener {
            override fun onConsentCompleted(canRequestAds: Boolean) {
                // Update JS UI about Privacy Options button requirements
                updatePrivacyButtonStateInJS()
                this@MainActivity.canRequestAds = canRequestAds
                if (canRequestAds && !ProBilling.isPro(this@MainActivity)) {
                    loadBannerAd()
                }
            }
        })
    }

    /**
     * Determines the optimal anchored adaptive banner size according to screen width.
     */
    private val adSize: AdSize
        get() {
            val displayMetrics = resources.displayMetrics
            val adWidthPixels = displayMetrics.widthPixels
            val density = displayMetrics.density
            val adWidth = (adWidthPixels / density).toInt()
            return AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(this, adWidth)
        }

    /**
     * Loads the banner ad safely.
     */
    fun loadBannerAd() {
        if (ProBilling.isPro(this)) return
        if (isAdRequestInProgress) return
        isAdRequestInProgress = true

        runOnUiThread {
            try {
                // Destroy old ad if any exists to prevent memory leaks or duplicates
                adView?.destroy()
                adContainer.removeAllViews()

                val adUnitId = if (BuildConfig.DEBUG) {
                    "ca-app-pub-3940256099942544/9214589741" // Test Banner ID
                } else {
                    "ca-app-pub-7778383086464835/3618325111" // Production Banner ID
                }

                val newAdView = AdView(this).apply {
                    setAdSize(this@MainActivity.adSize)
                    setAdUnitId(adUnitId)
                }
                adView = newAdView

                newAdView.adListener = object : AdListener() {
                    override fun onAdLoaded() {
                        super.onAdLoaded()
                        isAdRequestInProgress = false
                        // Ad loaded successfully! Show the container (unless the user became Pro meanwhile)
                        if (ProBilling.isPro(this@MainActivity)) applyAdsForPro()
                        else adContainer.visibility = View.VISIBLE
                    }

                    override fun onAdFailedToLoad(loadAdError: LoadAdError) {
                        super.onAdFailedToLoad(loadAdError)
                        isAdRequestInProgress = false
                        Log.w("MainActivity", "Ad failed to load: ${loadAdError.message}")
                        // Hide container completely if failed
                        adContainer.visibility = View.GONE
                    }
                }

                adContainer.addView(newAdView)
                val adRequest = AdRequest.Builder().build()
                newAdView.loadAd(adRequest)
            } catch (e: Exception) {
                isAdRequestInProgress = false
                adContainer.visibility = View.GONE
                Log.e("MainActivity", "Exception loading Ad: ${e.message}", e)
            }
        }
    }

    /**
     * Informs WebView JavaScript interface about Privacy Options button requirements.
     */
    fun updatePrivacyButtonStateInJS() {
        runOnUiThread {
            if (::webView.isInitialized) {
                val isRequired = consentManager.isPrivacyOptionsRequired()
                // Calls the JS function to show/hide the privacy options settings entry point
                webView.evaluateJavascript("if (typeof updatePrivacyOptionsVisibility === 'function') { updatePrivacyOptionsVisibility($isRequired); }", null)
            }
        }
    }

    /**
     * Safely show Privacy Options form natively.
     */
    fun showPrivacyOptionsForm() {
        runOnUiThread {
            try {
                consentManager.showPrivacyOptionsForm { success ->
                    Log.d("MainActivity", "Privacy Options form completed with status: $success")
                }
            } catch (e: Exception) {
                Log.e("MainActivity", "Failed to display Privacy Options: ${e.message}", e)
            }
        }
    }

    /**
     * Debug method to reset consent for testing purposes.
     */
    fun resetConsentForTesting() {
        if (BuildConfig.DEBUG) {
            runOnUiThread {
                try {
                    consentManager.resetConsentForTesting()
                    // Re-run consent flow to refresh state
                    consentManager.gatherConsent(object : AdConsentManager.ConsentListener {
                        override fun onConsentCompleted(canRequestAds: Boolean) {
                            updatePrivacyButtonStateInJS()
                            if (canRequestAds) {
                                loadBannerAd()
                            } else {
                                adView?.destroy()
                                adContainer.visibility = View.GONE
                            }
                        }
                    })
                } catch (e: Exception) {
                    Log.e("MainActivity", "Consent reset failed: ${e.message}", e)
                }
            }
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        webView.saveState(outState)
        super.onSaveInstanceState(outState)
    }

    private var lastRecovery = -60000L

    @android.annotation.TargetApi(26)
    private fun replaceRenderer(view: WebView) {
        if (view !== webView || isFinishing || isDestroyed) return
        pageLoaded = false
        val params = view.layoutParams
        rootLayout.removeView(view)
        view.destroy()
        webView = WebView(this)
        webView.setBackgroundColor(ground.ground)
        configureWebView()
        rootLayout.addView(webView, 0, params)
        val now = android.os.SystemClock.elapsedRealtime()
        if (now - lastRecovery >= 30000L) {
            lastRecovery = now
            webView.loadUrl(LOCAL_INDEX_URL)
        } else {
            // A broken page must not send Android into an automatic reload loop.
            val retry = android.widget.Button(this)
            retry.text = if (java.util.Locale.getDefault().language == "ar") "إعادة فتح آفاق" else "Reopen Afaq"
            rootLayout.addView(retry, 0)
            retry.setOnClickListener {
                rootLayout.removeView(retry)
                lastRecovery = android.os.SystemClock.elapsedRealtime()
                webView.loadUrl(LOCAL_INDEX_URL)
            }
        }
    }

    private fun configureWebView() {
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = true
            allowContentAccess = true
            loadsImagesAutomatically = true
            cacheMode = WebSettings.LOAD_DEFAULT
            mediaPlaybackRequiresUserGesture = false
            setSupportMultipleWindows(false)

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.JELLY_BEAN) {
                allowFileAccessFromFileURLs = true
                allowUniversalAccessFromFileURLs = false
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            }
        }

        webView.addJavascriptInterface(
            AfaqAndroid(this, notificationHelper),
            "AfaqAndroid"
        )

        webView.webChromeClient = WebChromeClient()

        webView.webViewClient = object : WebViewClient() {
            @android.annotation.TargetApi(26)
            override fun onRenderProcessGone(view: WebView, detail: android.webkit.RenderProcessGoneDetail): Boolean {
                replaceRenderer(view)
                return true
            }

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                return handleUrl(request.url)
            }

            @Deprecated("Kept for Android API 23 compatibility.")
            override fun shouldOverrideUrlLoading(view: WebView, url: String): Boolean {
                return handleUrl(Uri.parse(url))
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                if (view !== webView) return
                // Set the debug flag on JavaScript for conditional layouts/options
                val isDebug = BuildConfig.DEBUG
                webView.evaluateJavascript("window.isAfaqDebug = $isDebug;", null)
                pageLoaded = true
                webView.postDelayed({ startServices() }, 250L)
                openPendingTargetScreen()
                // Ensure JavaScript UI is updated when the page finishes loading
                updatePrivacyButtonStateInJS()
            }
        }
    }

    private fun handleUrl(uri: Uri): Boolean {
        val url = uri.toString()

        val isLocalWebAsset =
            url.startsWith(LOCAL_WEB_BASE_URL) ||
                (uri.scheme == null && (url == "privacy.html" || url == "index.html"))

        return if (isLocalWebAsset) {
            false
        } else {
            runCatching {
                startActivity(Intent(Intent.ACTION_VIEW, uri))
            }
            true
        }
    }

    private fun requestNotificationPermissionIfNeeded() {
        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            requestPermissions(
                arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                REQUEST_POST_NOTIFICATIONS
            )
        }
    }

    /**
     * v1.4: يُستدعى من JavaScript لطلب صلاحية POST_NOTIFICATIONS بشكل صريح.
     */
    fun requestNotificationPermissionFromJS() {
        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            requestPermissions(
                arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                REQUEST_POST_NOTIFICATIONS_FROM_JS
            )
        }
    }

    /**
     * v1.4: يفتح شاشة إضافة الودجة. يحاول طرقًا متعددة لضمان التوافق
     * مع كل الهواتف بما فيها Honor MagicOS و Huawei EMUI و Samsung OneUI.
     *
     * الترتيب:
     * 1) ACTION_APPWIDGET_PICK (Android 8+)
     * 2) إذا فشل: افتح إعدادات الودجات في النظام
     * 3) إذا فشل: افتح إعدادات التطبيق العامة
     */
    fun openWidgetPickerForType(widgetType: String) {
        try {
            // الطريقة 1: استخدم ACTION_APPWIDGET_PICK (تعمل على معظم الأجهزة)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                try {
                    val pickIntent = Intent("android.appwidget.action.APPWIDGET_PICK").apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                    }
                    startActivity(pickIntent)
                    return
                } catch (_: Exception) {
                    // المتابعة للطريقة التالية
                }
            }

            // الطريقة 2: افتح إعدادات التطبيق حيث يمكن للمستخدم تفعيل الودجة
            try {
                val intent = Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                    data = android.net.Uri.parse("package:$packageName")
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                startActivity(intent)
            } catch (_: Exception) {
                // الطريقة 3: fallback أخير
                val intent = Intent(android.provider.Settings.ACTION_SETTINGS).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                startActivity(intent)
            }
        } catch (_: Exception) {
            // تجاهل
        }
    }

    override fun onPause() {
        adView?.pause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        adView?.resume()
        if (servicesStarted) proBilling.refresh()
        if (pageLoaded) webView.evaluateJavascript("window.afaqRefreshDates?.()", null)
    }

    /**
     * v1.8: يقرأ target_screen من intent ويفتح الشاشة المطلوبة في WebView.
     * يُستدعى من: ودجة (water, todos, pomodoro) أو إشعار.
     */
    private fun handleTargetScreen(intent: Intent?) {
        val target = intent?.getStringExtra("target_screen") ?: return
        // v2.0: كان ينتظر 1.5 ثانية ثابتة، وعلى الجوالات البطيئة الصفحة ما تكون جاهزة فما تنفتح الشاشة.
        // هلأ نحفظ الطلب ونفتحه أول ما تجهز الصفحة.
        if (target.matches(Regex("^[a-z-]{2,20}$"))) pendingTargetScreen = target
        intent.removeExtra("target_screen")
        if (pageLoaded) openPendingTargetScreen()
    }

    private fun openPendingTargetScreen() {
        val target = pendingTargetScreen ?: return
        pendingTargetScreen = null
        val screen = if (target == "focus") "pomodoro" else target
        val js = if (screen == "home") {
            "if(typeof goTab==='function') goTab('home');"
        } else {
            "if(typeof go==='function' && document.getElementById('screen-$screen')) go('$screen');"
        }
        webView.evaluateJavascript(js, null)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleTargetScreen(intent)
    }

    override fun onDestroy() {
        adView?.destroy()
        if (::proBilling.isInitialized) proBilling.end()
        super.onDestroy()
    }

    companion object {
        private const val SPLASH = 0xFF0F3F45.toInt()
        private const val GROUND_LIGHT = 0xFFF1F5F3.toInt()
        private const val GROUND_DARK = 0xFF071316.toInt()
        private const val REQUEST_POST_NOTIFICATIONS = 1001
        private const val REQUEST_POST_NOTIFICATIONS_FROM_JS = 1002
        private const val LOCAL_WEB_BASE_URL = "file:///android_asset/web/"
        private const val LOCAL_INDEX_URL = "${LOCAL_WEB_BASE_URL}index.html"
    }
}
