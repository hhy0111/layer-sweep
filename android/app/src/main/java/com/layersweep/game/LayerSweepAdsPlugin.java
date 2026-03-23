package com.layersweep.game;

import android.content.pm.ApplicationInfo;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.view.LayoutInflater;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.coordinatorlayout.widget.CoordinatorLayout;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdLoader;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.appopen.AppOpenAd;
import com.google.android.gms.ads.nativead.NativeAd;
import com.google.android.gms.ads.nativead.NativeAdView;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "LayerSweepAds")
public class LayerSweepAdsPlugin extends Plugin {

    private static final long APP_OPEN_TIMEOUT_MS = 12000L;
    private static final String APP_OPEN_TEST_AD_UNIT_ID = "ca-app-pub-3940256099942544/9257395921";
    private static final String NATIVE_TEST_AD_UNIT_ID = "ca-app-pub-3940256099942544/2247696110";

    private FrameLayout nativeOfferHost;
    private NativeAd currentNativeAd;
    private int nativeRequestToken = 0;

    @Override
    public void load() {
        getActivity().runOnUiThread(this::ensureNativeOfferHost);
    }

    @PluginMethod
    public void showAppOpen(PluginCall call) {
        final String adId = call.getString("adId");
        if (adId == null || adId.isEmpty()) {
            call.reject("adId is required");
            return;
        }

        final AtomicBoolean settled = new AtomicBoolean(false);
        final String finalAdId = resolveUnitId(adId, call.getBoolean("isTesting", false), APP_OPEN_TEST_AD_UNIT_ID);
        final Handler mainHandler = new Handler(Looper.getMainLooper());
        final Runnable timeoutRunnable = () -> resolveShowResult(call, settled, false, "timeout");

        if (getActivity() == null) {
            resolveShowResult(call, settled, false, "activityUnavailable");
            return;
        }

        mainHandler.postDelayed(timeoutRunnable, APP_OPEN_TIMEOUT_MS);

        getActivity().runOnUiThread(() ->
            AppOpenAd.load(
                getContext(),
                finalAdId,
                buildAdRequest(),
                new AppOpenAd.AppOpenAdLoadCallback() {
                    @Override
                    public void onAdLoaded(@NonNull AppOpenAd appOpenAd) {
                        if (settled.get()) {
                            return;
                        }

                        if (getActivity() == null) {
                            mainHandler.removeCallbacks(timeoutRunnable);
                            resolveShowResult(call, settled, false, "activityUnavailable");
                            return;
                        }

                        getActivity().runOnUiThread(() -> {
                            if (getActivity() == null || getActivity().isFinishing()) {
                                mainHandler.removeCallbacks(timeoutRunnable);
                                resolveShowResult(call, settled, false, "activityUnavailable");
                                return;
                            }

                            if (settled.get()) {
                                return;
                            }

                            appOpenAd.setFullScreenContentCallback(
                                new FullScreenContentCallback() {
                                    @Override
                                    public void onAdShowedFullScreenContent() {
                                        mainHandler.removeCallbacks(timeoutRunnable);
                                        resolveShowResult(call, settled, true, "showed");
                                    }

                                    @Override
                                    public void onAdDismissedFullScreenContent() {
                                        mainHandler.removeCallbacks(timeoutRunnable);
                                        resolveShowResult(call, settled, true, "dismissed");
                                    }

                                    @Override
                                    public void onAdFailedToShowFullScreenContent(@NonNull AdError adError) {
                                        mainHandler.removeCallbacks(timeoutRunnable);
                                        resolveShowResult(call, settled, false, "failedToShow");
                                    }
                                }
                            );

                            appOpenAd.show(getActivity());
                        });
                    }

                    @Override
                    public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                        mainHandler.removeCallbacks(timeoutRunnable);
                        resolveShowResult(call, settled, false, "failedToLoad");
                    }
                }
            )
        );
    }

    @PluginMethod
    public void showMenuNativeOfferCard(PluginCall call) {
        final String adId = call.getString("adId");
        final Integer x = call.getInt("x");
        final Integer y = call.getInt("y");
        final Integer width = call.getInt("width");
        final Integer height = call.getInt("height");

        if (adId == null || adId.isEmpty()) {
            call.reject("adId is required");
            return;
        }

        if (x == null || y == null || width == null || height == null) {
            call.reject("x, y, width and height are required");
            return;
        }

        final boolean isTesting = call.getBoolean("isTesting", false);
        final int requestToken = ++nativeRequestToken;
        final String finalAdId = resolveUnitId(adId, isTesting, NATIVE_TEST_AD_UNIT_ID);

        getActivity().runOnUiThread(() -> {
            ensureNativeOfferHost();
            applyNativeOfferFrame(x, y, width, height);
            nativeOfferHost.setVisibility(View.INVISIBLE);
            nativeOfferHost.removeAllViews();
            destroyCurrentNativeAd();
        });

        if (getActivity() == null) {
            resolveBoolean(call, false, "activityUnavailable");
            return;
        }

        getActivity().runOnUiThread(() -> {
            AdLoader adLoader = new AdLoader.Builder(getContext(), finalAdId)
                .forNativeAd(nativeAd -> {
                    if (requestToken != nativeRequestToken) {
                        nativeAd.destroy();
                        return;
                    }

                    if (getActivity() == null) {
                        nativeAd.destroy();
                        resolveBoolean(call, false, "activityUnavailable");
                        return;
                    }

                    getActivity().runOnUiThread(() -> {
                        if (requestToken != nativeRequestToken) {
                            nativeAd.destroy();
                            return;
                        }

                        ensureNativeOfferHost();
                        applyNativeOfferFrame(x, y, width, height);
                        destroyCurrentNativeAd();

                        NativeAdView nativeAdView = (NativeAdView) LayoutInflater
                            .from(getContext())
                            .inflate(R.layout.native_offer_card, nativeOfferHost, false);

                        populateNativeAdView(nativeAd, nativeAdView);

                        nativeOfferHost.removeAllViews();
                        nativeOfferHost.addView(
                            nativeAdView,
                            new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT)
                        );
                        nativeOfferHost.setVisibility(View.VISIBLE);
                        currentNativeAd = nativeAd;
                        resolveBoolean(call, true, "loaded");
                    });
                })
                .withAdListener(
                    new AdListener() {
                        @Override
                        public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                            if (requestToken != nativeRequestToken) {
                                return;
                            }

                            if (getActivity() != null) {
                                getActivity().runOnUiThread(() -> {
                                    if (nativeOfferHost != null) {
                                        nativeOfferHost.removeAllViews();
                                        nativeOfferHost.setVisibility(View.GONE);
                                    }
                                });
                            }

                            resolveBoolean(call, false, "failedToLoad");
                        }
                    }
                )
                .build();

            adLoader.loadAd(buildAdRequest());
        });
    }

    @PluginMethod
    public void updateMenuNativeOfferCardFrame(PluginCall call) {
        final Integer x = call.getInt("x");
        final Integer y = call.getInt("y");
        final Integer width = call.getInt("width");
        final Integer height = call.getInt("height");

        if (x == null || y == null || width == null || height == null) {
            call.reject("x, y, width and height are required");
            return;
        }

        if (getActivity() == null) {
            call.resolve();
            return;
        }

        getActivity().runOnUiThread(() -> {
            ensureNativeOfferHost();
            applyNativeOfferFrame(x, y, width, height);
            call.resolve();
        });
    }

    @PluginMethod
    public void hideMenuNativeOfferCard(PluginCall call) {
        nativeRequestToken += 1;

        if (getActivity() == null) {
            destroyCurrentNativeAd();
            call.resolve();
            return;
        }

        getActivity().runOnUiThread(() -> {
            if (nativeOfferHost != null) {
                nativeOfferHost.removeAllViews();
                nativeOfferHost.setVisibility(View.GONE);
            }
            destroyCurrentNativeAd();
            call.resolve();
        });
    }

    @PluginMethod
    public void getEnvironment(PluginCall call) {
        JSObject result = new JSObject();
        result.put("isDebugBuild", isDebuggableApp());
        result.put("isEmulator", isEmulator());
        call.resolve(result);
    }

    @PluginMethod
    public void consumePendingAutomationPlacement(PluginCall call) {
        JSObject result = new JSObject();

        if (getActivity() == null || getActivity().getIntent() == null) {
            result.put("placement", (String) null);
            call.resolve(result);
            return;
        }

        String placement = getActivity().getIntent().getStringExtra("adPlacementTest");
        if (placement != null) {
            getActivity().getIntent().removeExtra("adPlacementTest");
        }

        result.put("placement", placement);
        call.resolve(result);
    }

    @Override
    protected void handleOnDestroy() {
        destroyCurrentNativeAd();
        nativeOfferHost = null;
        super.handleOnDestroy();
    }

    private void ensureNativeOfferHost() {
        if (nativeOfferHost != null || getActivity() == null) {
            return;
        }

        CoordinatorLayout rootContent = (CoordinatorLayout) ((FrameLayout) getActivity().findViewById(android.R.id.content)).getChildAt(0);
        nativeOfferHost = new FrameLayout(getContext());
        nativeOfferHost.setVisibility(View.GONE);
        nativeOfferHost.setClipToPadding(true);
        nativeOfferHost.setClipChildren(true);
        nativeOfferHost.setElevation(toDevicePx(12));

        CoordinatorLayout.LayoutParams params = new CoordinatorLayout.LayoutParams(
            CoordinatorLayout.LayoutParams.WRAP_CONTENT,
            CoordinatorLayout.LayoutParams.WRAP_CONTENT
        );
        params.leftMargin = 0;
        params.topMargin = 0;
        rootContent.addView(nativeOfferHost, params);
    }

    private void applyNativeOfferFrame(int x, int y, int width, int height) {
        if (nativeOfferHost == null) {
            return;
        }

        CoordinatorLayout.LayoutParams params = (CoordinatorLayout.LayoutParams) nativeOfferHost.getLayoutParams();
        params.width = toDevicePx(width);
        params.height = toDevicePx(height);
        params.leftMargin = toDevicePx(x);
        params.topMargin = toDevicePx(y);
        nativeOfferHost.setLayoutParams(params);
    }

    private void populateNativeAdView(NativeAd nativeAd, NativeAdView nativeAdView) {
        TextView headlineView = nativeAdView.findViewById(R.id.ad_headline);
        TextView bodyView = nativeAdView.findViewById(R.id.ad_body);
        Button ctaButton = nativeAdView.findViewById(R.id.ad_call_to_action);
        ImageView iconView = nativeAdView.findViewById(R.id.ad_app_icon);

        nativeAdView.setHeadlineView(headlineView);
        nativeAdView.setBodyView(bodyView);
        nativeAdView.setCallToActionView(ctaButton);
        nativeAdView.setIconView(iconView);

        headlineView.setText(nativeAd.getHeadline());

        if (nativeAd.getBody() != null) {
            bodyView.setVisibility(View.VISIBLE);
            bodyView.setText(nativeAd.getBody());
        } else {
            bodyView.setVisibility(View.GONE);
        }

        if (nativeAd.getCallToAction() != null) {
            ctaButton.setVisibility(View.VISIBLE);
            ctaButton.setText(nativeAd.getCallToAction());
        } else {
            ctaButton.setVisibility(View.GONE);
        }

        ctaButton.setClickable(false);
        ctaButton.setFocusable(false);

        if (nativeAd.getIcon() != null && nativeAd.getIcon().getDrawable() != null) {
            iconView.setVisibility(View.VISIBLE);
            iconView.setImageDrawable(nativeAd.getIcon().getDrawable());
        } else {
            iconView.setVisibility(View.GONE);
        }
        nativeAdView.setNativeAd(nativeAd);
    }

    private void destroyCurrentNativeAd() {
        if (currentNativeAd != null) {
            currentNativeAd.destroy();
            currentNativeAd = null;
        }
    }

    private void resolveShowResult(PluginCall call, AtomicBoolean settled, boolean shown, String reason) {
        if (settled.compareAndSet(false, true)) {
            resolveBoolean(call, shown, reason);
        }
    }

    private void resolveBoolean(PluginCall call, boolean shown, String reason) {
        JSObject result = new JSObject();
        result.put("shown", shown);
        result.put("reason", reason);
        call.resolve(result);
    }

    private String resolveUnitId(String adId, boolean isTesting, String testAdUnitId) {
        return isTesting ? testAdUnitId : adId;
    }

    private AdRequest buildAdRequest() {
        return new AdRequest.Builder().build();
    }

    private boolean isDebuggableApp() {
        return (getContext().getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
    }

    private boolean isEmulator() {
        return Build.FINGERPRINT.startsWith("generic")
            || Build.FINGERPRINT.startsWith("unknown")
            || Build.MODEL.contains("google_sdk")
            || Build.MODEL.contains("Emulator")
            || Build.MODEL.contains("Android SDK built for x86")
            || Build.MANUFACTURER.contains("Genymotion")
            || Build.BRAND.startsWith("generic") && Build.DEVICE.startsWith("generic")
            || "google_sdk".equals(Build.PRODUCT)
            || Build.HARDWARE.contains("ranchu")
            || Build.HARDWARE.contains("goldfish");
    }

    private int toDevicePx(int cssPixels) {
        return Math.round(cssPixels * getContext().getResources().getDisplayMetrics().density);
    }
}
