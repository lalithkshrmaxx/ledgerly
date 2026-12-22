package com.ledgerly.expenses;

import android.app.Notification;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.util.UUID;

/**
 * Listens for payment/bank notifications strictly on-device and queues parsed transactions
 * in app-private SharedPreferences so Ledgerly updates your wallet balance even after running in background.
 */
public class TransactionNotificationListener extends NotificationListenerService {

    public static final String PREFS_NAME = "ledgerly_auto_track";
    public static final String KEY_ENABLED = "auto_track_enabled";
    public static final String KEY_PENDING = "pending_transactions";
    public static final String KEY_DEDUPE = "dedupe_keys";
    public static final String KEY_DETECTED_COUNT = "detected_count";
    public static final String KEY_LAST_EVENT = "last_event";
    public static final String ACTION_TX_DETECTED = "com.ledgerly.expenses.TX_DETECTED";

    private static final int MAX_PENDING = 200;
    private static final int MAX_DEDUPE = 200;

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null) return;

        String pkg = sbn.getPackageName();
        if (pkg == null || pkg.equals(getPackageName())) return;

        Notification notification = sbn.getNotification();
        if (notification == null) return;

        // Ignore ongoing notifications (e.g., music, downloads) and group summaries
        if (sbn.isOngoing() || (notification.flags & Notification.FLAG_GROUP_SUMMARY) != 0) {
            return;
        }

        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        if (!prefs.getBoolean(KEY_ENABLED, true)) {
            return;
        }

        Bundle extras = notification.extras;
        if (extras == null) return;

        String title = getCharSeq(extras, Notification.EXTRA_TITLE);
        String text = getCharSeq(extras, Notification.EXTRA_TEXT);
        String bigText = getCharSeq(extras, Notification.EXTRA_BIG_TEXT);
        String body = (bigText != null && bigText.length() > text.length()) ? bigText : text;

        String appLabel = resolveAppLabel(pkg);
        TransactionParser.ParsedTransaction parsed = TransactionParser.parse(
                pkg,
                appLabel,
                title,
                body,
                sbn.getPostTime() > 0 ? sbn.getPostTime() : System.currentTimeMillis()
        );
        if (parsed == null) return;

        enqueueParsedTransaction(this, parsed);
    }

    public static synchronized boolean enqueueParsedTransaction(
            Context context,
            TransactionParser.ParsedTransaction parsed
    ) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        try {
            JSONArray dedupe = new JSONArray(prefs.getString(KEY_DEDUPE, "[]"));
            for (int i = 0; i < dedupe.length(); i++) {
                if (parsed.dedupeKey.equals(dedupe.optString(i))) {
                    return false; // Duplicate notification ignored
                }
            }
            dedupe.put(parsed.dedupeKey);
            while (dedupe.length() > MAX_DEDUPE) {
                dedupe.remove(0);
            }

            JSONArray pending = new JSONArray(prefs.getString(KEY_PENDING, "[]"));
            JSONObject obj = new JSONObject();
            String safeId = "auto-" + parsed.timestampMs + "-" + UUID.randomUUID().toString().substring(0, 6);
            obj.put("id", safeId);
            obj.put("title", parsed.title);
            obj.put("amount", parsed.amount);
            obj.put("type", parsed.type);
            obj.put("category", parsed.category);
            obj.put("paymentMethod", parsed.paymentMethod);
            obj.put("date", parsed.date);
            obj.put("note", parsed.note);
            pending.put(obj);
            while (pending.length() > MAX_PENDING) {
                pending.remove(0);
            }

            int totalCount = prefs.getInt(KEY_DETECTED_COUNT, 0) + 1;
            String summary = ("income".equals(parsed.type) ? "+" : "-")
                    + parsed.amount + " • " + parsed.title;

            prefs.edit()
                    .putString(KEY_DEDUPE, dedupe.toString())
                    .putString(KEY_PENDING, pending.toString())
                    .putInt(KEY_DETECTED_COUNT, totalCount)
                    .putString(KEY_LAST_EVENT, summary)
                    .apply();

            Intent broadcast = new Intent(ACTION_TX_DETECTED);
            broadcast.setPackage(context.getPackageName());
            context.sendBroadcast(broadcast);
            return true;
        } catch (JSONException e) {
            return false;
        }
    }

    private String getCharSeq(Bundle extras, String key) {
        CharSequence cs = extras.getCharSequence(key);
        return cs == null ? "" : cs.toString();
    }

    private String resolveAppLabel(String pkg) {
        try {
            PackageManager pm = getPackageManager();
            ApplicationInfo ai = pm.getApplicationInfo(pkg, 0);
            CharSequence label = pm.getApplicationLabel(ai);
            return label == null ? pkg : label.toString();
        } catch (PackageManager.NameNotFoundException e) {
            return pkg;
        }
    }
}
