package com.ledgerly.expenses;

import java.text.SimpleDateFormat;
import java.util.Arrays;
import java.util.Date;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Pure Java on-device parser for bank, UPI, card, and wallet payment notifications.
 * No network calls, no third-party dependencies.
 */
public class TransactionParser {

    public static class ParsedTransaction {
        public final String title;
        public final double amount;
        public final String type; // "expense" | "income"
        public final String category;
        public final String paymentMethod;
        public final String date; // YYYY-MM-DD
        public final String note;
        public final String dedupeKey;
        public final long timestampMs;

        public ParsedTransaction(
                String title,
                double amount,
                String type,
                String category,
                String paymentMethod,
                String date,
                String note,
                String dedupeKey,
                long timestampMs
        ) {
            this.title = title;
            this.amount = amount;
            this.type = type;
            this.category = category;
            this.paymentMethod = paymentMethod;
            this.date = date;
            this.note = note;
            this.dedupeKey = dedupeKey;
            this.timestampMs = timestampMs;
        }
    }

    private static final Set<String> KNOWN_FINANCE_PACKAGES = new HashSet<>(Arrays.asList(
            "com.google.android.apps.nbu.paisa.user", // Google Pay (India)
            "com.google.android.apps.walletnfcrel",   // Google Wallet
            "com.phonepe.app",                        // PhonePe
            "net.one97.paytm",                        // Paytm
            "in.org.npci.upiapp",                     // BHIM
            "in.amazon.mShop.android.shopping",       // Amazon / Amazon Pay
            "com.dreamplug.androidapp",               // CRED
            "com.mobikwik_new",                       // MobiKwik
            "com.freecharge.android",                 // Freecharge
            "com.naviapp",                            // Navi UPI
            "com.whatsapp",                           // WhatsApp Pay
            "com.snapwork.hdfc",                      // HDFC MobileBanking
            "com.csam.icici.bank.imobile",            // ICICI iMobile
            "com.sbi.lotusintouch",                   // YONO SBI
            "com.axis.mobile",                        // Axis Mobile
            "com.msf.kbank.mobile",                   // Kotak 811
            "com.Version1",                           // PNB One
            "com.bankofbaroda.mconnect",              // BoB World
            "com.infrasofttech.centralbank",          // Central Bank
            "com.idfcfirstbank.optimus",              // IDFC FIRST
            "com.fedmobile",                          // Federal Bank
            "com.indusind.indusmobile",               // IndusInd
            "com.jupiter.money",                      // Jupiter
            "com.fi.money",                           // Fi Money
            "com.slice.pay",                          // slice
            "com.paypal.android.p2pmobile",           // PayPal
            "com.revolut.revolut",                    // Revolut
            "com.google.android.apps.messaging",      // Google Messages (bank SMS alerts)
            "com.samsung.android.messaging",          // Samsung Messages (bank SMS alerts)
            "com.android.mms"                         // Default SMS app
    ));

    private static final Pattern IGNORE_PATTERN = Pattern.compile(
            "\\b(otp|one[\\s-]?time\\s+password|verification\\s+code|login\\s+code|cvv|"
                    + "failed|declined|unsuccessful|cancelled|canceled|pending|processing|"
                    + "requested\\s+money|request\\s+of|payment\\s+request|collect\\s+request|"
                    + "wants\\s+to\\s+collect|has\\s+requested|approve\\s+to\\s+pay|"
                    + "cashback\\s+offer|scratch\\s+card|win\\s+up\\s+to|get\\s+up\\s+to|"
                    + "flat\\s+\\d+%|coupon|promo\\s+code|pre[\\s-]?approved|apply\\s+now|"
                    + "upgrade\\s+your|bill\\s+generated|bill\\s+is\\s+due|due\\s+on|"
                    + "reminder|emi\\s+due|low\\s+balance|minimum\\s+balance|available\\s+limit|"
                    + "credit\\s+limit\\s+increased|statement\\s+is\\s+ready|e-statement|"
                    + "mandate\\s+created|autopay\\s+scheduled|will\\s+be\\s+debited)\\b",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern DEBIT_PATTERN = Pattern.compile(
            "\\b(debited|spent|paid|sent\\s+(?:rs\\.?|inr|₹|\\$|€|£)?\\s*[\\d,]+|"
                    + "you\\s+paid|you\\s+sent|payment\\s+of|paid\\s+to|transferred\\s+to|"
                    + "withdrawn|withdrawal|purchase\\s+(?:of|at)|charged|deducted|"
                    + "txn\\s+of|transaction\\s+of|order\\s+paid|auto[\\s-]?debited|emi\\s+paid)\\b",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern CREDIT_PATTERN = Pattern.compile(
            "\\b(credited|received|you\\s+received|paid\\s+you|sent\\s+you|refund(?:ed)?|"
                    + "deposited|cashback\\s+received|cashback\\s+of|salary\\s+credited|"
                    + "reversal|reversed|added\\s+to\\s+(?:your\\s+)?(?:account|wallet))\\b",
            Pattern.CASE_INSENSITIVE
    );

    // Matches ₹450, ₹ 1,25,000.50, Rs. 450, INR 1,200.00, $19.99, €10, £25.50
    private static final Pattern AMOUNT_PATTERN = Pattern.compile(
            "(?:₹|rs\\.?|inr|\\$|€|£)\\s*([0-9][0-9,]*(?:\\.[0-9]{1,2})?)",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern AMOUNT_SUFFIX_PATTERN = Pattern.compile(
            "([0-9][0-9,]*(?:\\.[0-9]{1,2})?)\\s*(?:rs\\.?|inr|rupees)\\b",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern MERCHANT_TO_PATTERN = Pattern.compile(
            "\\b(?:paid\\s+to|sent\\s+to|transferred\\s+to|to|at|towards|for)\\s+([A-Za-z0-9&'.\\- ]{2,45})",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern MERCHANT_FROM_PATTERN = Pattern.compile(
            "\\b(?:from|by)\\s+([A-Za-z0-9&'.\\- ]{2,45})",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern MERCHANT_CLEAN_TAIL = Pattern.compile(
            "\\s+(?:on|via|using|from|ref|utr|upi|txn|through|with|info|avl|avbl|bal|balance|account|a/c|ac)\\b.*$",
            Pattern.CASE_INSENSITIVE
    );

    public static boolean isKnownFinancePackage(String pkg) {
        return pkg != null && KNOWN_FINANCE_PACKAGES.contains(pkg);
    }

    public static ParsedTransaction parse(
            String pkg,
            String appLabel,
            String title,
            String body,
            long timestampMs
    ) {
        String safeTitle = cleanText(title, 180);
        String safeBody = cleanText(body, 600);
        String combined = (safeTitle + " " + safeBody).trim();
        if (combined.length() < 8) return null;

        // Always reject OTPs, promos, failed/pending alerts, and payment requests
        if (IGNORE_PATTERN.matcher(combined).find()) return null;

        // Must have a currency amount
        double amount = extractAmount(combined);
        if (Double.isNaN(amount) || amount <= 0 || amount > 1_000_000_000.0) {
            return null;
        }
        amount = Math.round(amount * 100.0) / 100.0;

        boolean hasCredit = CREDIT_PATTERN.matcher(combined).find();
        boolean hasDebit = DEBIT_PATTERN.matcher(combined).find();

        // Require an explicit debit or credit keyword to avoid false positives from random apps
        if (!hasCredit && !hasDebit) return null;

        // For unknown (non-finance/non-SMS) apps, also require a currency symbol or strong banking phrase
        if (!isKnownFinancePackage(pkg)) {
            boolean hasStrongCue = Pattern.compile(
                    "(debited|credited|upi|bank|account|a/c|card\\s+ending|you\\s+paid|you\\s+received|wallet)",
                    Pattern.CASE_INSENSITIVE
            ).matcher(combined).find();
            if (!hasStrongCue) return null;
        }

        // Resolve expense vs income ("paid you" / "sent you" / "received" wins over "paid"/"sent")
        String type;
        String lower = combined.toLowerCase(Locale.ROOT);
        if (hasCredit && (lower.contains("paid you") || lower.contains("sent you")
                || lower.contains("received") || lower.contains("credited")
                || lower.contains("refund") || lower.contains("deposited"))) {
            type = "income";
        } else if (hasDebit) {
            type = "expense";
        } else {
            type = "income";
        }

        String merchant = extractMerchant(combined, type, appLabel);
        String paymentMethod = detectPaymentMethod(pkg, lower);
        String category = detectCategory(merchant + " " + lower, type);
        String date = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(timestampMs));
        String note = buildNote(appLabel, safeBody);

        long bucket2Min = timestampMs / (2 * 60 * 1000L);
        String dedupeKey = (pkg == null ? "app" : pkg)
                + "|" + String.format(Locale.US, "%.2f", amount)
                + "|" + type
                + "|" + merchant.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "")
                + "|" + bucket2Min;

        return new ParsedTransaction(
                merchant,
                amount,
                type,
                category,
                paymentMethod,
                date,
                note,
                dedupeKey,
                timestampMs
        );
    }

    private static double extractAmount(String text) {
        Matcher m = AMOUNT_PATTERN.matcher(text);
        if (m.find()) {
            return parseNumber(m.group(1));
        }
        Matcher ms = AMOUNT_SUFFIX_PATTERN.matcher(text);
        if (ms.find()) {
            return parseNumber(ms.group(1));
        }
        return Double.NaN;
    }

    private static double parseNumber(String raw) {
        if (raw == null) return Double.NaN;
        try {
            return Double.parseDouble(raw.replace(",", "").trim());
        } catch (NumberFormatException e) {
            return Double.NaN;
        }
    }

    private static String extractMerchant(String combined, String type, String appLabel) {
        Pattern p = "income".equals(type) ? MERCHANT_FROM_PATTERN : MERCHANT_TO_PATTERN;
        Matcher m = p.matcher(combined);
        while (m.find()) {
            String candidate = m.group(1).trim();
            candidate = MERCHANT_CLEAN_TAIL.matcher(candidate).replaceAll("").trim();
            candidate = candidate.replaceAll("^[\\-:.,\\s]+|[\\-:.,\\s]+$", "");
            String low = candidate.toLowerCase(Locale.ROOT);
            if (candidate.length() >= 2
                    && !low.equals("your")
                    && !low.equals("account")
                    && !low.equals("your account")
                    && !low.equals("a/c")
                    && !low.equals("rs")
                    && !low.equals("inr")
                    && !low.startsWith("xx")
                    && !low.equals("upi")) {
                return cleanText(candidate, 80);
            }
        }
        String fallbackApp = (appLabel != null && !appLabel.trim().isEmpty())
                ? appLabel.trim()
                : "Bank";
        return cleanText(
                "income".equals(type) ? fallbackApp + " Credit" : fallbackApp + " Payment",
                80
        );
    }

    private static String detectPaymentMethod(String pkg, String lower) {
        if (lower.contains("credit card")) return "Credit Card";
        if (lower.contains("debit card")) return "Debit Card";
        if (lower.contains("upi") || (pkg != null && (pkg.contains("paisa")
                || pkg.contains("phonepe") || pkg.contains("paytm")
                || pkg.contains("upiapp") || pkg.contains("dreamplug")
                || pkg.contains("whatsapp")))) {
            return "UPI";
        }
        if (lower.contains("neft") || lower.contains("imps") || lower.contains("rtgs")
                || lower.contains("bank") || lower.contains("a/c") || lower.contains("debited")) {
            return "Bank Transfer";
        }
        if (lower.contains("wallet")) return "Wallet";
        return "UPI";
    }

    private static String detectCategory(String lower, String type) {
        if ("income".equals(type)) {
            if (matchesAny(lower, "salary", "payroll", "stipend", "wages")) return "salary";
            if (matchesAny(lower, "dividend", "interest", "mutual fund", "zerodha", "groww")) return "investments";
            if (matchesAny(lower, "freelance", "consulting", "payout")) return "freelance";
            if (matchesAny(lower, "gift", "bonus", "cashback", "reward")) return "gift";
            return "other_income";
        }

        if (matchesAny(lower, "swiggy", "zomato", "dominos", "domino's", "kfc", "mcdonald",
                "starbucks", "cafe", "coffee", "restaurant", "burger", "pizza", "biryani", "food", "eatclub")) {
            return "food";
        }
        if (matchesAny(lower, "blinkit", "zepto", "instamart", "bigbasket", "dmart", "d-mart",
                "supermarket", "grocery", "groceries", "jiomart", "nature's basket", "fresh")) {
            return "groceries";
        }
        if (matchesAny(lower, "uber", "ola", "rapido", "metro", "irctc", "redbus", "petrol",
                "diesel", "fuel", "hpcl", "bpcl", "iocl", "indian oil", "shell", "fastag", "toll", "auto")) {
            return "transport";
        }
        if (matchesAny(lower, "electricity", "bescom", "tneb", "airtel", "jio", "vodafone",
                "vi recharge", "broadband", "fiber", "act fibernet", "water bill", "gas bill", "recharge", "bill")) {
            return "utilities";
        }
        if (matchesAny(lower, "netflix", "spotify", "prime video", "hotstar", "disney",
                "youtube premium", "apple music", "icloud", "subscription", "chatgpt", "openai")) {
            return "subscriptions";
        }
        if (matchesAny(lower, "bookmyshow", "pvr", "inox", "movie", "cinema", "game", "steam", "playstation")) {
            return "entertainment";
        }
        if (matchesAny(lower, "amazon", "flipkart", "myntra", "meesho", "ajio", "nykaa",
                "croma", "reliance digital", "zara", "h&m", "nike", "decathlon", "shopping")) {
            return "shopping";
        }
        if (matchesAny(lower, "apollo", "medplus", "pharmeasy", "1mg", "hospital", "clinic",
                "pharmacy", "doctor", "dental", "medical", "lab", "diagnostics")) {
            return "health";
        }
        if (matchesAny(lower, "indigo", "air india", "makemytrip", "goibibo", "cleartrip",
                "hotel", "oyo", "airbnb", "flight", "booking.com")) {
            return "travel";
        }
        if (matchesAny(lower, "rent", "landlord", "nobroker", "society", "maintenance")) {
            return "housing";
        }
        if (matchesAny(lower, "udemy", "coursera", "college", "school", "tuition", "books", "exam")) {
            return "education";
        }
        return "other";
    }

    private static boolean matchesAny(String text, String... keywords) {
        for (String kw : keywords) {
            if (text.contains(kw)) return true;
        }
        return false;
    }

    private static String buildNote(String appLabel, String body) {
        String source = (appLabel != null && !appLabel.trim().isEmpty()) ? appLabel.trim() : "Notification";
        String snippet = cleanText(body, 140);
        return cleanText("Auto-tracked from " + source + (snippet.isEmpty() ? "" : ": " + snippet), 220);
    }

    public static String cleanText(String input, int maxLen) {
        if (input == null) return "";
        String cleaned = input.replaceAll("[\\u0000-\\u001F\\u007F]", " ")
                .replaceAll("\\s+", " ")
                .trim();
        if (cleaned.length() > maxLen) {
            return cleaned.substring(0, maxLen).trim();
        }
        return cleaned;
    }
}
