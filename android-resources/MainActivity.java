package com.yourname.amarsongsar;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Local plugins must be registered before super.onCreate().
        registerPlugin(SafBackupPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
