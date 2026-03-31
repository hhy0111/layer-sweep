package com.layersweep.game;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(LayerSweepAdsPlugin.class);
        registerPlugin(LayerSweepBillingPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
