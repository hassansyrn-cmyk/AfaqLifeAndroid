package com.afaq.life

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.util.Log
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import org.json.JSONObject

/**
 * آفاق برو: اشتراك Google Play واحد (afaq_pro) بخطتين أساسيتين: monthly و yearly،
 * وعرض تجربة مجانية 7 أيام يُضبط في Play Console.
 *
 * مصدر الحقيقة دائمًا Google Play (queryPurchasesAsync). نحفظ نسخة محلية فقط
 * حتى تفتح الشاشة بسرعة ولا تظهر الإعلانات لحظة لمشترك قبل ما يرد Play.
 */
class ProBilling(private val activity: MainActivity) : PurchasesUpdatedListener {

    companion object {
        const val PRODUCT_ID = "afaq_pro"
        const val PLAN_MONTHLY = "monthly"
        const val PLAN_YEARLY = "yearly"
        private const val PREFS = "afaq_pro"
        private const val TAG = "ProBilling"

        private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

        /** نسخة الاختبار فقط: محاكاة البرو بدون شراء، حتى تنجرب الخصائص على debug APK. */
        fun debugOverride(ctx: Context): Boolean =
            BuildConfig.DEBUG && prefs(ctx).getBoolean("debug_pro", false)

        fun setDebugOverride(ctx: Context, on: Boolean) {
            if (BuildConfig.DEBUG) prefs(ctx).edit().putBoolean("debug_pro", on).apply()
        }

        fun isPro(ctx: Context): Boolean = prefs(ctx).getBoolean("active", false) || debugOverride(ctx)

        fun stateJson(ctx: Context): String {
            val p = prefs(ctx)
            return JSONObject()
                .put("active", isPro(ctx))
                .put("purchased", p.getBoolean("active", false))
                .put("debug", debugOverride(ctx))
                .put("debugBuild", BuildConfig.DEBUG)
                .put("plan", p.getString("plan", "") ?: "")
                .put("autoRenewing", p.getBoolean("auto_renewing", false))
                .put("since", p.getLong("since", 0L))
                .put("checkedAt", p.getLong("checked_at", 0L))
                .put("pending", p.getBoolean("pending", false))
                .toString()
        }
    }

    private val client: BillingClient = BillingClient.newBuilder(activity)
        .setListener(this)
        .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
        .enableAutoServiceReconnection()
        .build()

    @Volatile private var productDetails: ProductDetails? = null
    private var connecting = false

    fun start() {
        if (client.isReady) {
            queryProduct(); refresh(); return
        }
        if (connecting) return
        connecting = true
        client.startConnection(object : BillingClientStateListener {
            override fun onBillingSetupFinished(result: BillingResult) {
                connecting = false
                if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                    queryProduct()
                    refresh()
                } else {
                    Log.w(TAG, "Billing setup failed: ${result.responseCode} ${result.debugMessage}")
                }
            }

            override fun onBillingServiceDisconnected() {
                connecting = false
            }
        })
    }

    fun end() {
        runCatching { client.endConnection() }
    }

    private fun queryProduct() {
        val params = QueryProductDetailsParams.newBuilder()
            .setProductList(
                listOf(
                    QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(PRODUCT_ID)
                        .setProductType(BillingClient.ProductType.SUBS)
                        .build()
                )
            ).build()
        client.queryProductDetailsAsync(params) { result, details ->
            if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                productDetails = details.productDetailsList.firstOrNull { it.productId == PRODUCT_ID }
                pushPrices()
            } else {
                Log.w(TAG, "Product query failed: ${result.responseCode}")
            }
        }
    }

    /** يسأل Play عن الاشتراك الحالي. يغطي التجديد والإلغاء والانتهاء وفترة السماح. */
    fun refresh() {
        if (!client.isReady) { start(); return }
        val params = QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build()
        client.queryPurchasesAsync(params) { result, purchases ->
            if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                handlePurchases(purchases, fullList = true)
            }
        }
    }

    fun restore() {
        if (!client.isReady) {
            start()
            activity.callJs("window.afaqOnProEvent && afaqOnProEvent('restoring')")
            return
        }
        val params = QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build()
        client.queryPurchasesAsync(params) { result, purchases ->
            if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                handlePurchases(purchases, fullList = true)
                val ev = if (isPro(activity)) "restored" else "nothing_to_restore"
                activity.callJs("window.afaqOnProEvent && afaqOnProEvent('$ev')")
            } else {
                activity.callJs("window.afaqOnProEvent && afaqOnProEvent('error')")
            }
        }
    }

    fun buy(plan: String) {
        val details = productDetails
        if (details == null) {
            activity.callJs("window.afaqOnProEvent && afaqOnProEvent('unavailable')")
            start()
            return
        }
        val basePlan = if (plan == PLAN_MONTHLY) PLAN_MONTHLY else PLAN_YEARLY
        val offers = details.subscriptionOfferDetails.orEmpty().filter { it.basePlanId == basePlan }
        // نفضّل عرض التجربة المجانية إذا Play يعتبر المستخدم مؤهلًا له (Play لا يرجّع العرض لغير المؤهل).
        val offer = offers.firstOrNull { o -> o.offerId != null && o.pricingPhases.pricingPhaseList.any { it.priceAmountMicros == 0L } }
            ?: offers.firstOrNull { it.offerId == null }
            ?: offers.firstOrNull()
        if (offer == null) {
            activity.callJs("window.afaqOnProEvent && afaqOnProEvent('unavailable')")
            return
        }
        prefs(activity).edit().putString("pending_plan", basePlan).apply()
        val flow = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(
                listOf(
                    BillingFlowParams.ProductDetailsParams.newBuilder()
                        .setProductDetails(details)
                        .setOfferToken(offer.offerToken)
                        .build()
                )
            ).build()
        val result = client.launchBillingFlow(activity, flow)
        if (result.responseCode != BillingClient.BillingResponseCode.OK) {
            activity.callJs("window.afaqOnProEvent && afaqOnProEvent('error')")
        }
    }

    override fun onPurchasesUpdated(result: BillingResult, purchases: MutableList<Purchase>?) {
        when (result.responseCode) {
            BillingClient.BillingResponseCode.OK -> {
                handlePurchases(purchases.orEmpty(), fullList = false)
                if (isPro(activity)) activity.callJs("window.afaqOnProEvent && afaqOnProEvent('purchased')")
                else if (prefs(activity).getBoolean("pending", false)) activity.callJs("window.afaqOnProEvent && afaqOnProEvent('pending')")
            }
            BillingClient.BillingResponseCode.USER_CANCELED ->
                activity.callJs("window.afaqOnProEvent && afaqOnProEvent('cancelled')")
            BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED -> restore()
            else -> activity.callJs("window.afaqOnProEvent && afaqOnProEvent('error')")
        }
    }

    private fun handlePurchases(purchases: List<Purchase>, fullList: Boolean) {
        val mine = purchases.filter { it.products.contains(PRODUCT_ID) }
        val owned = mine.filter { it.purchaseState == Purchase.PurchaseState.PURCHASED }
        val pending = mine.any { it.purchaseState == Purchase.PurchaseState.PENDING }
        owned.filter { !it.isAcknowledged }.forEach { acknowledge(it) }

        val p = prefs(activity)
        val wasActive = p.getBoolean("active", false)
        val edit = p.edit()
        if (owned.isNotEmpty()) {
            val newest = owned.maxBy { it.purchaseTime }
            edit.putBoolean("active", true)
                .putBoolean("auto_renewing", newest.isAutoRenewing)
                .putLong("since", newest.purchaseTime)
            if (!wasActive) edit.putString("plan", p.getString("pending_plan", "") ?: "")
        } else if (fullList) {
            // القائمة الكاملة من Play ما فيها اشتراك فعّال: انتهى أو انلغى وخلصت فترته.
            edit.putBoolean("active", false).putBoolean("auto_renewing", false)
        }
        edit.putBoolean("pending", pending && owned.isEmpty())
            .putLong("checked_at", System.currentTimeMillis())
            .apply()
        if (wasActive != isPro(activity) || owned.isNotEmpty() || fullList) activity.onProStateChanged()
    }

    private fun acknowledge(purchase: Purchase) {
        val params = AcknowledgePurchaseParams.newBuilder().setPurchaseToken(purchase.purchaseToken).build()
        client.acknowledgePurchase(params) { r ->
            if (r.responseCode != BillingClient.BillingResponseCode.OK) {
                Log.w(TAG, "Acknowledge failed: ${r.responseCode}; will retry on next refresh")
            }
        }
    }

    /** الأسعار الحقيقية من Play بعملة المستخدم، حتى لا نكتب أي سعر بالكود. */
    fun pricesJson(): String {
        val details = productDetails ?: return JSONObject().put("ready", false).toString()
        val out = JSONObject().put("ready", true)
        for (plan in listOf(PLAN_MONTHLY, PLAN_YEARLY)) {
            val offers = details.subscriptionOfferDetails.orEmpty().filter { it.basePlanId == plan }
            if (offers.isEmpty()) continue
            val base = offers.firstOrNull { it.offerId == null } ?: offers.first()
            val recurring = base.pricingPhases.pricingPhaseList.lastOrNull() ?: continue
            val trial = offers.firstOrNull { o -> o.offerId != null && o.pricingPhases.pricingPhaseList.any { it.priceAmountMicros == 0L } }
            val trialPeriod = trial?.pricingPhases?.pricingPhaseList?.firstOrNull { it.priceAmountMicros == 0L }?.billingPeriod ?: ""
            out.put(
                plan, JSONObject()
                    .put("price", recurring.formattedPrice)
                    .put("micros", recurring.priceAmountMicros)
                    .put("currency", recurring.priceCurrencyCode)
                    .put("period", recurring.billingPeriod)
                    .put("trialPeriod", trialPeriod)
            )
        }
        return out.toString()
    }

    private fun pushPrices() {
        activity.callJs("window.afaqOnProPrices && afaqOnProPrices(${pricesJson()})")
    }

    fun openManageSubscription() {
        val url = "https://play.google.com/store/account/subscriptions?sku=$PRODUCT_ID&package=${activity.packageName}"
        runCatching { activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
    }
}
