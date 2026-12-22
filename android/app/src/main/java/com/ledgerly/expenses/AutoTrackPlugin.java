package com.ledgerly.expenses;

import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

@CapacitorPlugin(name = "AutoTrack")
public class AutoTrackPlugin extends Plugin {

    private BroadcastReceiver receiver;

    @Override
    public void load() {
        super.load();
        receiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                notifyListeners("txDetected", new JSObject());
            }
        };
        IntentFilter filter = new IntentFilter(TransactionNotificationListener.ACTION_TX_DETECTED);
        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ctx.registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            ctx.registerReceiver(receiver, filter);
        }
    }

    @Override
    protected void handleOnDestroy() {
        super.handleOnDestroy();
        if (receiver != null) {
            try {
                getContext().unregisterReceiver(receiver);
            } catch (IllegalArgumentException ignored) {
                // already unregistered
            }
            receiver = null;
        }
    }

    private boolean isListenerPermissionGranted() {
        Context ctx = getContext();
        String flat = Settings.Secure.getString(ctx.getContentResolver(), "enabled_notification_listeners");
        if (flat == null || flat.isEmpty()) return false;
        ComponentName target = new ComponentName(ctx, TransactionNotificationListener.class);
        return flat.contains(target.flattenToString()) || flat.contains(target.flattenToShortString());
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(
                TransactionNotificationListener.PREFS_NAME, Context.MODE_PRIVATE);
        int pendingCount = 0;
        try {
            pendingCount = new JSONArray(prefs.getString(TransactionNotificationListener.KEY_PENDING, "[]")).length();
        } catch (JSONException ignored) {
            pendingCount = 0;
        }

        JSObject ret = new JSObject();
        ret.put("permissionGranted", isListenerPermissionGranted());
        ret.put("enabled", prefs.getBoolean(TransactionNotificationListener.KEY_ENABLED, true));
        ret.put("pendingCount", pendingCount);
        ret.put("detectedCount", prefs.getInt(TransactionNotificationListener.KEY_DETECTED_COUNT, 0));
        ret.put("lastEvent", prefs.getString(TransactionNotificationListener.KEY_LAST_EVENT, ""));
        call.resolve(ret);
    }

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not open Notification Access settings", e);
        }
    }

    @PluginMethod
    public void setEnabled(PluginCall call) {
        boolean enabled = call.getBoolean("enabled", true);
        getContext()
                .getSharedPreferences(TransactionNotificationListener.PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putBoolean(TransactionNotificationListener.KEY_ENABLED, enabled)
                .apply();
        JSObject ret = new JSObject();
        ret.put("enabled", enabled);
        call.resolve(ret);
    }

    @PluginMethod
    public void drainPendingTransactions(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(
                TransactionNotificationListener.PREFS_NAME, Context.MODE_PRIVATE);
        JSArray out = new JSArray();
        synchronized (TransactionNotificationListener.class) {
            String raw = prefs.getString(TransactionNotificationListener.KEY_PENDING, "[]");
            try {
                JSONArray pending = new JSONArray(raw);
                for (int i = 0; i < pending.length(); i++) {
                    JSONObject item = pending.optJSONObject(i);
                    if (item != null) {
                        out.put(new JSObject(item.toString()));
                    }
                }
            } catch (JSONException ignored) {
                // reset corrupted queue
            }
            prefs.edit().putString(TransactionNotificationListener.KEY_PENDING, "[]").apply();
        }
        JSObject ret = new JSObject();
        ret.put("transactions", out);
        call.resolve(ret);
    }

    @PluginMethod
    public void simulateTestNotification(PluginCall call) {
        String text = call.getString("text", "Paid ₹250 to Zomato via UPI");
        String appName = call.getString("appName", "Google Pay");
        // Use a unique timestamp per test click so repeated tests aren't deduplicated
        long ts = System.currentTimeMillis();
        TransactionParser.ParsedTransaction parsed = TransactionParser.parse(
                "com.google.android.apps.nbu.paisa.user",
                appName,
                appName,
                text + " Ref" + (ts % 100000),
                ts
        );
        if (parsed == null) {
            call.reject("Could not parse a transaction from that notification text.");
            return;
        }
        // Make dedupe key unique for explicit user tests
        TransactionParser.ParsedTransaction testTx = new TransactionParser.ParsedTransaction(
                parsed.title,
                parsed.amount,
                parsed.type,
                parsed.category,
                parsed.paymentMethod,
                parsed.date,
                parsed.note,
                "test|" + ts,
                ts
        );
        TransactionNotificationListener.enqueueParsedTransaction(getContext(), testTx);
        JSObject ret = new JSObject();
        ret.put("queued", true);
        call.resolve(ret);
    }
}
