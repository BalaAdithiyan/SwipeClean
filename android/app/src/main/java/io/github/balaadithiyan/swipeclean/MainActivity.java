package io.github.balaadithiyan.swipeclean;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(android.os.Bundle state) {
        registerPlugin(CleanPlugin.class);
        super.onCreate(state);
    }
}

