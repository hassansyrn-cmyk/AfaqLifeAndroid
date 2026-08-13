package com.afaq.life

import android.Manifest
<<<<<<< HEAD
import android.app.Activity
=======
>>>>>>> 81c2ce4 (Update Afaq Life Android v1.8 modified)
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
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
<<<<<<< HEAD
=======
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
>>>>>>> 81c2ce4 (Update Afaq Life Android v1.8 modified)
import com.google.android.gms.ads.AdListener
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.AdSize
import com.google.android.gms.ads.AdView
import com.google.android.gms.ads.LoadAdError

<<<<<<< HEAD
class MainActivity : Activity() {
=======
class MainActivity : ComponentActivity() {
>>>>>>> 81c2ce4 (Update Afaq Life Android v1.8 modified)
    private lateinit var webView: WebView
    private lateinit var notificationHelper: NotificationHelper
    private lateinit var consentManager: AdConsentManager

    private lateinit var adContainer: FrameLayout
    private var adView: AdView? = null
    private var isAdRequestInProgress = false

<<<<<<< HEAD
=======
    private var currentLanguage = "ar"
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

>>>>>>> 81c2ce4 (Update Afaq Life Android v1.8 modified)
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        window.statusBarColor = Color.parseColor("#4A6760")
        window.navigationBarColor = Color.parseColor("#F8F5ED")

        notificationHelper = NotificationHelper(this)
        requestNotificationPermissionIfNeeded()

        consentManager = AdConsentManager(this)

        webView = WebView(this)
        webView.setBackgroundColor(Color.parseColor("#F8F5ED"))

<<<<<<< HEAD
=======
        // v1.8: اقرأ target_screen من intent (من ودجة أو إشعار)
        handleTargetScreen(intent)

>>>>>>> 81c2ce4 (Update Afaq Life Android v1.8 modified)
        // Root container is a vertical LinearLayout to place WebView on top and Banner at the bottom.
        val mainLayout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#F8F5ED"))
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
            setBackgroundColor(Color.parseColor("#F8F5ED"))
            visibility = View.GONE // GONE initially, hides space until loaded
        }
        mainLayout.addView(adContainer)

        setContentView(mainLayout)

<<<<<<< HEAD
=======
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

>>>>>>> 81c2ce4 (Update Afaq Life Android v1.8 modified)
        if (savedInstanceState == null) {
            webView.loadUrl(LOCAL_INDEX_URL)
        } else {
            webView.restoreState(savedInstanceState)
        }

        // Start Consent process and load Ads when allowed
        consentManager.gatherConsent(object : AdConsentManager.ConsentListener {
            override fun onConsentCompleted(canRequestAds: Boolean) {
                // Update JS UI about Privacy Options button requirements
                updatePrivacyButtonStateInJS()
                if (canRequestAds) {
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
                        // Ad loaded successfully! Show the container
                        adContainer.visibility = View.VISIBLE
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

<<<<<<< HEAD
    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }

=======
>>>>>>> 81c2ce4 (Update Afaq Life Android v1.8 modified)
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
                // Set the debug flag on JavaScript for conditional layouts/options
                val isDebug = BuildConfig.DEBUG
                webView.evaluateJavascript("window.isAfaqDebug = $isDebug;", null)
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

<<<<<<< HEAD
=======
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

>>>>>>> 81c2ce4 (Update Afaq Life Android v1.8 modified)
    override fun onPause() {
        adView?.pause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        adView?.resume()
    }

<<<<<<< HEAD
=======
    /**
     * v1.8: يقرأ target_screen من intent ويفتح الشاشة المطلوبة في WebView.
     * يُستدعى من: ودجة (water, todos, pomodoro) أو إشعار.
     */
    private fun handleTargetScreen(intent: Intent?) {
        val target = intent?.getStringExtra("target_screen") ?: return
        // انتظر حتى يتم تحميل WebView
        webView.postDelayed({
            try {
                val jsCode = when (target) {
                    "water" -> "if(typeof go==='function') go('water');"
                    "todos" -> "if(typeof go==='function') go('todos');"
                    "pomodoro", "focus" -> "if(typeof go==='function') go('pomodoro');"
                    "mood" -> "if(typeof go==='function') go('mood');"
                    "breathing" -> "if(typeof go==='function') go('breathing');"
                    "library" -> "if(typeof go==='function') go('library');"
                    "daily-tip" -> "if(typeof go==='function') go('daily-tip');"
                    "affirmations" -> "if(typeof go==='function') go('affirmations');"
                    "challenge" -> "if(typeof go==='function') go('challenge');"
                    "gratitude" -> "if(typeof go==='function') go('gratitude');"
                    "reflection" -> "if(typeof go==='function') go('reflection');"
                    "habit" -> "if(typeof go==='function') go('habit');"
                    "matrix" -> "if(typeof go==='function') go('matrix');"
                    "routine" -> "if(typeof go==='function') go('routine');"
                    "journal" -> "if(typeof go==='function') go('journal');"
                    "goals" -> "if(typeof go==='function') go('goals');"
                    "weekly" -> "if(typeof go==='function') go('weekly');"
                    "reading" -> "if(typeof go==='function') go('reading');"
                    "wheel" -> "if(typeof go==='function') go('wheel');"
                    "stats" -> "if(typeof go==='function') go('stats');"
                    "achievements" -> "if(typeof go==='function') go('achievements');"
                    "tips-library" -> "if(typeof go==='function') go('tips-library');"
                    "programs" -> "if(typeof go==='function') go('programs');"
                    "life-areas" -> "if(typeof go==='function') go('life-areas');"
                    "habit-builder" -> "if(typeof go==='function') go('habit-builder');"
                    "onboarding" -> "if(typeof go==='function') go('onboarding');"
                    else -> ""
                }
                if (jsCode.isNotEmpty()) {
                    webView.evaluateJavascript(jsCode, null)
                }
            } catch (_: Exception) {}
        }, 1500) // انتظر تحميل الصفحة
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleTargetScreen(intent)
    }

>>>>>>> 81c2ce4 (Update Afaq Life Android v1.8 modified)
    override fun onDestroy() {
        adView?.destroy()
        super.onDestroy()
    }

    companion object {
        private const val REQUEST_POST_NOTIFICATIONS = 1001
<<<<<<< HEAD
=======
        private const val REQUEST_POST_NOTIFICATIONS_FROM_JS = 1002
>>>>>>> 81c2ce4 (Update Afaq Life Android v1.8 modified)
        private const val LOCAL_WEB_BASE_URL = "file:///android_asset/web/"
        private const val LOCAL_INDEX_URL = "${LOCAL_WEB_BASE_URL}index.html"
    }
}
