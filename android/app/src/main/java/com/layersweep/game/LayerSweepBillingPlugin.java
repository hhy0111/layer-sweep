package com.layersweep.game;

import androidx.annotation.NonNull;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import org.json.JSONObject;

@CapacitorPlugin(name = "LayerSweepBilling")
public class LayerSweepBillingPlugin extends Plugin implements PurchasesUpdatedListener {

    private BillingClient billingClient;
    private final Map<String, ProductDetails> cachedProductDetails = new HashMap<>();
    private PluginCall pendingPurchaseCall;

    @Override
    public void load() {
        ensureBillingClient();
    }

    @PluginMethod
    public void getProducts(PluginCall call) {
        List<ProductRequest> requests = readProductRequests(call, false);
        if (requests.isEmpty()) {
            call.reject("products are required");
            return;
        }

        withReady(
            () -> queryProductDetails(
                requests,
                productDetails -> {
                    Map<String, ProductDetails> detailByKey = new HashMap<>();
                    for (ProductDetails detail : productDetails) {
                        detailByKey.put(makeProductKey(detail.getProductId(), detail.getProductType()), detail);
                    }

                    JSArray products = new JSArray();
                    for (ProductRequest request : requests) {
                        JSObject item = new JSObject();
                        item.put("productId", request.productId);
                        item.put("productType", request.productType);

                        ProductDetails detail = detailByKey.get(makeProductKey(request.productId, request.productType));
                        if (detail == null) {
                            item.put("available", false);
                        } else {
                            cacheProductDetails(detail);
                            item.put("available", true);
                            item.put("title", detail.getTitle());
                            item.put("description", detail.getDescription());
                            item.put("price", resolvePriceLabel(detail, request.productType));
                            String offerToken = resolveOfferToken(detail, request.productType);
                            if (offerToken != null) {
                                item.put("offerToken", offerToken);
                            }
                        }
                        products.put(item);
                    }

                    JSObject result = new JSObject();
                    result.put("ready", true);
                    result.put("products", products);
                    call.resolve(result);
                },
                call::reject
            ),
            call::reject
        );
    }

    @PluginMethod
    public void getPurchases(PluginCall call) {
        JSArray productTypesArray = call.getArray("productTypes");
        List<String> productTypes = new ArrayList<>();

        if (productTypesArray != null) {
            for (int index = 0; index < productTypesArray.length(); index += 1) {
                String productType = productTypesArray.optString(index, null);
                if (productType != null && !productType.isEmpty()) {
                    productTypes.add(productType);
                }
            }
        }

        if (productTypes.isEmpty()) {
            productTypes.add("subs");
        }

        withReady(
            () -> queryActivePurchases(
                productTypes,
                activeProductIds -> {
                    JSArray ids = new JSArray();
                    for (String productId : activeProductIds) {
                        ids.put(productId);
                    }

                    JSObject result = new JSObject();
                    result.put("activeProductIds", ids);
                    call.resolve(result);
                },
                call::reject
            ),
            call::reject
        );
    }

    @PluginMethod
    public void purchase(PluginCall call) {
        String productId = call.getString("productId");
        String productType = call.getString("productType");
        String offerToken = call.getString("offerToken");

        if (productId == null || productId.isEmpty() || productType == null || productType.isEmpty()) {
            call.reject("productId and productType are required");
            return;
        }

        if (pendingPurchaseCall != null) {
            call.reject("A purchase is already in progress");
            return;
        }

        List<ProductRequest> requests = new ArrayList<>();
        requests.add(new ProductRequest(productId, productType));

        withReady(
            () -> queryProductDetails(
                requests,
                productDetails -> {
                    if (productDetails.isEmpty()) {
                        resolvePurchase(call, false, false, "Product details unavailable", new HashSet<>());
                        return;
                    }

                    ProductDetails detail = productDetails.get(0);
                    cacheProductDetails(detail);
                    launchBillingFlow(call, detail, productType, offerToken);
                },
                message -> resolvePurchase(call, false, false, message, new HashSet<>())
            ),
            message -> resolvePurchase(call, false, false, message, new HashSet<>())
        );
    }

    @Override
    public void onPurchasesUpdated(@NonNull BillingResult billingResult, List<Purchase> purchases) {
        if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK && purchases != null) {
            acknowledgePurchasesIfNeeded(
                purchases,
                () -> queryActivePurchases(
                    getKnownProductTypes(),
                    activeProductIds -> resolvePendingPurchase(true, false, "Purchase completed", activeProductIds),
                    message -> resolvePendingPurchase(false, false, message, new HashSet<>())
                ),
                message -> resolvePendingPurchase(false, false, message, new HashSet<>())
            );
            return;
        }

        if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED) {
            resolvePendingPurchase(false, true, "Purchase cancelled", new HashSet<>());
            return;
        }

        resolvePendingPurchase(
            false,
            false,
            describeBillingResult(billingResult, "Purchase failed"),
            new HashSet<>()
        );
    }

    @Override
    protected void handleOnDestroy() {
        if (billingClient != null) {
            billingClient.endConnection();
            billingClient = null;
        }

        if (pendingPurchaseCall != null) {
            pendingPurchaseCall.reject("Billing plugin destroyed");
            pendingPurchaseCall = null;
        }

        super.handleOnDestroy();
    }

    private void withReady(Runnable onReady, ErrorCallback onError) {
        BillingClient client = ensureBillingClient();

        if (client.isReady()) {
            onReady.run();
            return;
        }

        client.startConnection(
            new BillingClientStateListener() {
                @Override
                public void onBillingSetupFinished(@NonNull BillingResult billingResult) {
                    if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                        onReady.run();
                    } else {
                        onError.onError(describeBillingResult(billingResult, "Billing unavailable"));
                    }
                }

                @Override
                public void onBillingServiceDisconnected() {
                    // BillingClient 8 auto-reconnects when enabled. The next request will retry.
                }
            }
        );
    }

    private BillingClient ensureBillingClient() {
        if (billingClient != null) {
            return billingClient;
        }

        billingClient = BillingClient
            .newBuilder(getContext())
            .setListener(this)
            .enablePendingPurchases(
                PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()
            )
            .enableAutoServiceReconnection()
            .build();
        return billingClient;
    }

    private void queryProductDetails(
        List<ProductRequest> requests,
        ProductDetailsCallback onSuccess,
        ErrorCallback onError
    ) {
        List<QueryProductDetailsParams.Product> products = new ArrayList<>();
        for (ProductRequest request : requests) {
            products.add(
                QueryProductDetailsParams.Product
                    .newBuilder()
                    .setProductId(request.productId)
                    .setProductType(resolveProductType(request.productType))
                    .build()
            );
        }

        QueryProductDetailsParams params = QueryProductDetailsParams
            .newBuilder()
            .setProductList(products)
            .build();

        ensureBillingClient().queryProductDetailsAsync(
            params,
            (billingResult, queryResult) -> {
                if (billingResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    onError.onError(describeBillingResult(billingResult, "Product lookup failed"));
                    return;
                }

                List<ProductDetails> details = queryResult.getProductDetailsList();
                for (ProductDetails detail : details) {
                    cacheProductDetails(detail);
                }
                onSuccess.onResult(details);
            }
        );
    }

    private void queryActivePurchases(
        List<String> productTypes,
        ActivePurchasesCallback onSuccess,
        ErrorCallback onError
    ) {
        if (productTypes.isEmpty()) {
            onSuccess.onResult(new HashSet<>());
            return;
        }

        Set<String> activeProductIds = new HashSet<>();
        AtomicInteger remaining = new AtomicInteger(productTypes.size());
        AtomicBoolean failed = new AtomicBoolean(false);

        for (String productType : productTypes) {
            QueryPurchasesParams params = QueryPurchasesParams
                .newBuilder()
                .setProductType(resolveProductType(productType))
                .build();

            ensureBillingClient().queryPurchasesAsync(
                params,
                (billingResult, purchases) -> {
                    if (failed.get()) {
                        return;
                    }

                    if (billingResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                        if (failed.compareAndSet(false, true)) {
                            onError.onError(describeBillingResult(billingResult, "Purchase restore failed"));
                        }
                        return;
                    }

                    for (Purchase purchase : purchases) {
                        if (purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                            activeProductIds.addAll(purchase.getProducts());
                        }
                    }
                    acknowledgePurchasesIfNeeded(purchases, () -> {}, ignored -> {});

                    if (remaining.decrementAndGet() == 0 && !failed.get()) {
                        onSuccess.onResult(activeProductIds);
                    }
                }
            );
        }
    }

    private void launchBillingFlow(
        PluginCall call,
        ProductDetails detail,
        String productType,
        String offerToken
    ) {
        if (getActivity() == null) {
            resolvePurchase(call, false, false, "Activity unavailable", new HashSet<>());
            return;
        }

        BillingFlowParams.ProductDetailsParams.Builder productBuilder = BillingFlowParams.ProductDetailsParams
            .newBuilder()
            .setProductDetails(detail);

        String resolvedOfferToken = offerToken;
        if (resolvedOfferToken == null || resolvedOfferToken.isEmpty()) {
            resolvedOfferToken = resolveOfferToken(detail, productType);
        }
        if ("subs".equals(productType) && resolvedOfferToken != null && !resolvedOfferToken.isEmpty()) {
            productBuilder.setOfferToken(resolvedOfferToken);
        }

        BillingFlowParams params = BillingFlowParams
            .newBuilder()
            .setProductDetailsParamsList(java.util.Collections.singletonList(productBuilder.build()))
            .build();

        pendingPurchaseCall = call;
        BillingResult launchResult = ensureBillingClient().launchBillingFlow(getActivity(), params);
        if (launchResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
            resolvePendingPurchase(
                false,
                launchResult.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED,
                describeBillingResult(launchResult, "Could not launch purchase"),
                new HashSet<>()
            );
        }
    }

    private void acknowledgePurchasesIfNeeded(
        List<Purchase> purchases,
        Runnable onComplete,
        ErrorCallback onError
    ) {
        List<Purchase> toAcknowledge = new ArrayList<>();
        for (Purchase purchase : purchases) {
            if (
                purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED
                && !purchase.isAcknowledged()
            ) {
                toAcknowledge.add(purchase);
            }
        }

        if (toAcknowledge.isEmpty()) {
            onComplete.run();
            return;
        }

        AtomicInteger remaining = new AtomicInteger(toAcknowledge.size());
        AtomicBoolean failed = new AtomicBoolean(false);

        for (Purchase purchase : toAcknowledge) {
            AcknowledgePurchaseParams params = AcknowledgePurchaseParams
                .newBuilder()
                .setPurchaseToken(purchase.getPurchaseToken())
                .build();

            ensureBillingClient().acknowledgePurchase(
                params,
                billingResult -> {
                    if (failed.get()) {
                        return;
                    }

                    if (billingResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                        if (failed.compareAndSet(false, true)) {
                            onError.onError(describeBillingResult(billingResult, "Purchase acknowledge failed"));
                        }
                        return;
                    }

                    if (remaining.decrementAndGet() == 0 && !failed.get()) {
                        onComplete.run();
                    }
                }
            );
        }
    }

    private void cacheProductDetails(ProductDetails detail) {
        cachedProductDetails.put(makeProductKey(detail.getProductId(), detail.getProductType()), detail);
    }

    private List<ProductRequest> readProductRequests(PluginCall call, boolean singleRequired) {
        List<ProductRequest> requests = new ArrayList<>();
        JSArray array = call.getArray("products");
        if (array != null) {
            for (int index = 0; index < array.length(); index += 1) {
                JSONObject item = array.optJSONObject(index);
                if (item == null) {
                    continue;
                }

                String productId = item.optString("productId", null);
                String productType = item.optString("productType", null);
                if (productId != null && productType != null) {
                    requests.add(new ProductRequest(productId, productType));
                }
            }
        }

        if (singleRequired && requests.size() > 1) {
            return new ArrayList<>();
        }

        return requests;
    }

    private String resolvePriceLabel(ProductDetails detail, String productType) {
        if ("subs".equals(productType) && detail.getSubscriptionOfferDetails() != null && !detail.getSubscriptionOfferDetails().isEmpty()) {
            List<ProductDetails.PricingPhase> pricingPhases = detail
                .getSubscriptionOfferDetails()
                .get(0)
                .getPricingPhases()
                .getPricingPhaseList();
            if (!pricingPhases.isEmpty()) {
                return pricingPhases.get(pricingPhases.size() - 1).getFormattedPrice();
            }
        }

        ProductDetails.OneTimePurchaseOfferDetails oneTimeOffer = detail.getOneTimePurchaseOfferDetails();
        if (oneTimeOffer != null) {
            return oneTimeOffer.getFormattedPrice();
        }

        return "Google Play";
    }

    private String resolveOfferToken(ProductDetails detail, String productType) {
        if (!"subs".equals(productType) || detail.getSubscriptionOfferDetails() == null || detail.getSubscriptionOfferDetails().isEmpty()) {
            return null;
        }

        return detail.getSubscriptionOfferDetails().get(0).getOfferToken();
    }

    private String resolveProductType(String productType) {
        return "inapp".equals(productType)
            ? BillingClient.ProductType.INAPP
            : BillingClient.ProductType.SUBS;
    }

    private List<String> getKnownProductTypes() {
        List<String> productTypes = new ArrayList<>();
        productTypes.add("subs");
        productTypes.add("inapp");
        return productTypes;
    }

    private void resolvePendingPurchase(
        boolean success,
        boolean cancelled,
        String message,
        Set<String> activeProductIds
    ) {
        PluginCall call = pendingPurchaseCall;
        pendingPurchaseCall = null;
        if (call == null) {
            return;
        }

        resolvePurchase(call, success, cancelled, message, activeProductIds);
    }

    private void resolvePurchase(
        PluginCall call,
        boolean success,
        boolean cancelled,
        String message,
        Set<String> activeProductIds
    ) {
        JSArray ids = new JSArray();
        for (String productId : activeProductIds) {
            ids.put(productId);
        }

        JSObject result = new JSObject();
        result.put("success", success);
        result.put("cancelled", cancelled);
        result.put("message", message);
        result.put("activeProductIds", ids);
        call.resolve(result);
    }

    private String describeBillingResult(BillingResult billingResult, String fallback) {
        if (billingResult == null) {
            return fallback;
        }

        String debugMessage = billingResult.getDebugMessage();
        if (debugMessage == null || debugMessage.isEmpty()) {
            return fallback + " (" + billingResult.getResponseCode() + ")";
        }

        return fallback + ": " + debugMessage;
    }

    private String makeProductKey(String productId, String productType) {
        return productType + "|" + productId;
    }

    private interface ErrorCallback {
        void onError(String message);
    }

    private interface ProductDetailsCallback {
        void onResult(List<ProductDetails> productDetails);
    }

    private interface ActivePurchasesCallback {
        void onResult(Set<String> activeProductIds);
    }

    private static class ProductRequest {
        final String productId;
        final String productType;

        ProductRequest(String productId, String productType) {
            this.productId = productId;
            this.productType = productType;
        }
    }
}
