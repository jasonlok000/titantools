package com.everyonesniche.titantools.hold;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.InputMethod;
import android.app.KeyguardManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.database.ContentObserver;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.text.InputType;
import android.view.InputDevice;
import android.view.KeyCharacterMap;
import android.view.KeyEvent;
import android.view.accessibility.AccessibilityEvent;
import android.view.inputmethod.EditorInfo;
import com.everyonesniche.titantools.core.Installed;
import com.everyonesniche.titantools.core.OldApps;
import com.everyonesniche.titantools.core.Prefs;
import com.everyonesniche.titantools.core.Status;

/**
 * Hold a letter to type its symbol, from Hold Symbols 0.3.1. An eligible plain letter from the built-in keyboard is held back
 * until it's released (the letter), another key comes (the letter first, then that key), or the hold time passes (the
 * symbol). Everything else passes through untouched. No text is read and nothing is stored.
 *
 * It steps aside, and letters pass through, while: its switch is off, TitanKeys is the keyboard (TitanKeys does holds
 * itself), the old Hold Symbols is still on, Shizuku isn't ready, the screen is off or locked, or no text field is focused.
 */
public final class HoldService extends AccessibilityService
        implements SharedPreferences.OnSharedPreferenceChangeListener, HoldEngine.Output {
    public static volatile HoldService live;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final HoldEngine engine = new HoldEngine(this);
    private SharedPreferences prefs;
    private InputMethod input;
    private final SymbolMap map = SymbolMap.defaults();
    private boolean enabled, passwords, haptic, dead, titanKeysSelected, oldAppOn;
    private boolean editorActive, editorPassword, screenUsable = true;
    private int threshold = Prefs.DEFAULT_HOLD_MILLIS;
    /** Hold a key for an action (KeyRemap): the settings, and the key being watched (-1 for none), by its saved code. */
    private boolean remapOn, remapFired, remapSwallowed, remapBlocked;
    /** The dropped-tap notice was shown since Shizuku last ran: once is enough until it runs again. */
    private boolean toldNoShizuku;
    private java.util.Map<Integer, String> remapMap = java.util.Collections.emptyMap();
    private int remapHold = KeyRemap.DEFAULT_HOLD, remapKey = -1;
    private long remapDownTime;
    private int lastInputType;
    /**
     * The hold's own timer, from the press's time: a held-back key gets no repeats (they follow the press the app never saw),
     * so the hold can't wait for them.
     */
    private final Runnable holdDue = this::holdDue;

    private void holdDue() {
        if (remapKey == -1 || remapFired) return;
        String hold = remapMap.get(remapKey);
        if (hold == null) return;
        remapFired = true;
        log("key action fired", "hold timer, " + (SystemClock.uptimeMillis() - remapDownTime) + "ms");
        fire(hold);
    }

    private final BroadcastReceiver screens = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            refreshScreenState();
            if (Intent.ACTION_SCREEN_OFF.equals(i.getAction())) settle();
        }
    };
    private final ContentObserver settings = new ContentObserver(main) {
        @Override public void onChange(boolean selfChange) { refreshKeyboard(); }
    };

    @Override public void onServiceConnected() {
        live = this;
        prefs = Prefs.INSTANCE.of(this);
        prefs.registerOnSharedPreferenceChangeListener(this);
        load();
        IntentFilter f = new IntentFilter(Intent.ACTION_SCREEN_OFF);
        f.addAction(Intent.ACTION_SCREEN_ON);
        f.addAction(Intent.ACTION_USER_PRESENT);
        registerReceiver(screens, f, Context.RECEIVER_NOT_EXPORTED);
        getContentResolver().registerContentObserver(Settings.Secure.getUriFor(Settings.Secure.DEFAULT_INPUT_METHOD), false, settings);
        getContentResolver().registerContentObserver(Settings.Secure.getUriFor(Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES), false, settings);
        refreshKeyboard();
        refreshScreenState();
        Status.INSTANCE.changed();
    }

    private void load() {
        remapOn = KeyRemap.INSTANCE.on(this);
        remapMap = KeyRemap.INSTANCE.map(this);
        remapHold = KeyRemap.INSTANCE.holdMillis(this);
        enabled = prefs.getBoolean(Prefs.HOLD_ON, false);
        passwords = prefs.getBoolean(Prefs.HOLD_PASSWORDS, false);
        haptic = prefs.getBoolean(Prefs.HOLD_VIBRATE, true);
        threshold = Prefs.INSTANCE.holdMillis(this);
        engine.threshold(threshold);
    }

    /** Whether TitanKeys is the keyboard and whether the old Hold Symbols is on, read again whenever either changes. */
    private void refreshKeyboard() {
        boolean wasPaused = titanKeysSelected || oldAppOn;
        titanKeysSelected = HoldPause.INSTANCE.pausedFor(Settings.Secure.getString(getContentResolver(), Settings.Secure.DEFAULT_INPUT_METHOD));
        oldAppOn = Installed.INSTANCE.oldRunning(this, OldApps.INSTANCE.of(OldApps.Tool.Hold));
        if (!wasPaused && (titanKeysSelected || oldAppOn)) settle();
        Status.INSTANCE.changed();
    }

    @Override public void onSharedPreferenceChanged(SharedPreferences p, String key) {
        load();
        if (!enabled) settle();
        Status.INSTANCE.changed();
    }

    /** Delivers any held-back key now and forgets modifier state. Never drops a key. */
    public void settle() {
        main.removeCallbacksAndMessages(null);
        engine.reset(SystemClock.uptimeMillis());
    }

    @Override public InputMethod onCreateInputMethod() {
        input = new InputMethod(this) {
            @Override public void onStartInput(EditorInfo info, boolean restarting) {
                if (!restarting) engine.resolve(SystemClock.uptimeMillis());
                refreshScreenState();
                lastInputType = info.inputType;
                int kind = info.inputType & InputType.TYPE_MASK_CLASS;
                int variation = info.inputType & InputType.TYPE_MASK_VARIATION;
                editorActive = kind == InputType.TYPE_CLASS_TEXT;
                editorPassword = variation == InputType.TYPE_TEXT_VARIATION_PASSWORD
                        || variation == InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD
                        || variation == InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD;
            }
            @Override public void onFinishInput() {
                engine.resolve(SystemClock.uptimeMillis());
                editorActive = false;
                editorPassword = false;
            }
        };
        return input;
    }

    private void refreshScreenState() {
        PowerManager power = getSystemService(PowerManager.class);
        KeyguardManager keyguard = getSystemService(KeyguardManager.class);
        screenUsable = power != null && power.isInteractive() && (keyguard == null || !keyguard.isKeyguardLocked());
    }

    /** Why the tool is stepping aside overall, for the home screen, or null when it's working. */
    public String pauseReason() {
        if (dead) return "Paused: turn TitanTools on in Accessibility";
        if (titanKeysSelected) return "Paused: TitanKeys does holds itself";
        if (oldAppOn) return "Paused: the old Hold Symbols app is still on";
        if (!KeyInjector.INSTANCE.ready()) return "Paused: start Shizuku";
        return null;
    }

    /** Why letters pass through right now, or null when holds are active. */
    private String currentBlock() {
        if (!enabled) return "off";
        String pause = pauseReason();
        if (pause != null) return pause;
        if (!screenUsable) return "screen";
        if (!editorActive || input == null || !input.getCurrentInputStarted()) return "no field";
        if (editorPassword && !passwords) return "password";
        return null;
    }

    private static boolean modified(KeyEvent e) {
        int mask = KeyEvent.META_SHIFT_ON | KeyEvent.META_ALT_ON | KeyEvent.META_CTRL_ON | KeyEvent.META_META_ON
                | KeyEvent.META_SYM_ON | KeyEvent.META_FUNCTION_ON | KeyEvent.META_CAPS_LOCK_ON;
        return (KeyEvent.normalizeMetaState(e.getMetaState()) & mask) != 0;
    }

    private static boolean modifierKey(int key) {
        return KeyEvent.isModifierKey(key) || key == KeyEvent.KEYCODE_CAPS_LOCK || key == KeyEvent.KEYCODE_SYM
                || key == KeyEvent.KEYCODE_NUM_LOCK || key == KeyEvent.KEYCODE_SCROLL_LOCK;
    }

    /** Only the built-in keyboard: not typed keys, not external keyboards. */
    private static boolean physical(KeyEvent e) {
        if (e.getDeviceId() == KeyCharacterMap.VIRTUAL_KEYBOARD) return false;
        InputDevice d = e.getDevice();
        return d != null && !d.isVirtual() && !d.isExternal() && e.isFromSource(InputDevice.SOURCE_KEYBOARD);
    }

    @Override protected boolean onKeyEvent(KeyEvent e) {
        try {
            return handle(e);
        } catch (RuntimeException error) {
            try { engine.reset(SystemClock.uptimeMillis()); } catch (RuntimeException ignored) { }
            return false;
        }
    }

    private boolean handle(KeyEvent e) {
        int action = e.getAction(), key = e.getKeyCode();
        // Step 2 of Hold a key is waiting for a key: it takes the press (any key it's given, Back and Square too).
        Boolean captured = KeyCapture.INSTANCE.take(e);
        if (captured != null) return captured;
        if (!physical(e) || (action != KeyEvent.ACTION_DOWN && action != KeyEvent.ACTION_UP)) return false;
        if (action == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) {
            // The keyboard light's log notes that a key went down (never which one).
            com.everyonesniche.titantools.light.LightService light = com.everyonesniche.titantools.light.LightService.Companion.getInstance();
            if (light != null) light.keyPressed();
        }
        Boolean remapped = remap(e);
        if (remapped != null) return remapped;
        long now = SystemClock.uptimeMillis();
        boolean mod = modifierKey(key);
        if (action == KeyEvent.ACTION_UP) return engine.up(key, e.getDeviceId(), e.getEventTime(), mod);
        // Decisions use the events' own times, so a late delivery is harmless; only an absurd delay passes through.
        boolean eligible = currentBlock() == null && map.forKeyCode(key) != 0
                && e.getRepeatCount() == 0 && now >= e.getDownTime() && now - e.getDownTime() < 2000;
        boolean consume = engine.down(key, e.getDeviceId(), e.getDownTime(), mod, modified(e), eligible);
        HoldEngine.Press p = engine.pending();
        if (consume && p != null && p.downTime == e.getDownTime() && p.key == key) {
            final long id = p.id;
            main.postAtTime(() -> engine.holdDue(id), p.downTime + threshold);
        }
        return consume;
    }

    /**
     * You're typing, so holds stay the keyboard's (RemapRule.typing): a text field is connected, or TitanKeys is the keyboard
     * and its link says its window is open (exact typing in terminals and remote desktops, which report no text field, #8).
     * TitanKeys' typing messages alone don't count: older TitanKeys sent one for every key, even in apps with no field.
     */
    private boolean typing() {
        return RemapRule.INSTANCE.typing(fieldConnected(), titanKeysSelected, com.everyonesniche.titantools.core.Link.INSTANCE.current(this));
    }

    /**
     * A text field is connected: input started for a text class field (TYPE_NULL and fallback connections don't count).
     * Any field you type into: text, number, phone or date (Hold Symbols itself stays text-only through editorActive).
     */
    private boolean fieldConnected() {
        return (lastInputType & InputType.TYPE_MASK_CLASS) != InputType.TYPE_NULL && input != null && input.getCurrentInputStarted();
    }

    /** The facts behind a key action decision, for the log. Never which letter or number. */
    private String facts(int key, KeyEvent e) {
        com.everyonesniche.titantools.light.LightRule.Link link = com.everyonesniche.titantools.core.Link.INSTANCE.current(this);
        long now = System.currentTimeMillis();
        String typed = link.getTypedAt() > 0 ? ((now - link.getTypedAt()) / 1000.0) + "s" : "never";
        String last = link.getLastAt() > 0 ? ((now - link.getLastAt()) / 1000.0) + "s" : "never";
        return "key=" + RemapRule.INSTANCE.kind(key)
                + " field=" + new String[]{"none", "text", "number", "phone", "date"}[Math.min(4, lastInputType & InputType.TYPE_MASK_CLASS)] + " inputType=0x" + Integer.toHexString(lastInputType)
                + " started=" + (input != null && input.getCurrentInputStarted())
                + " titanKeys=" + titanKeysSelected + " titanKeysOpen=" + link.getTyping() + " lastLink=" + last
                + " titanKeysTyped=" + typed + " home=" + link.getOnHome() + (link.getTypedAt() == link.getLastAt() ? "" : " (last was a field opening)")
                + " shizuku=" + KeyInjector.INSTANCE.ready() + " screen=" + screenUsable + " hold=" + remapHold + "ms";
    }

    private static void log(String event, String details) {
        com.everyonesniche.titantools.light.LightLog.INSTANCE.write(event, details);
    }

    private void fire(String action) {
        boolean ran = action != null && KeyRemap.INSTANCE.run(this, action);
        if (!ran) log("key action failed", "the action didn't run");
    }

    /**
     * Keys for actions: hold a key for its action, only while you're not typing. A click is never changed.
     * With Shizuku the press is held back: the hold timer runs the action (and the release is taken), or on an earlier release
     * the click is sent again (KeyInjector). Without Shizuku a click can't be sent later: with no text field (the home screen,
     * most apps) the press is taken anyway, so a hold never types into a launcher's search and a quick tap of that key is lost;
     * in a text field the press goes on to the app. Either way the repeats are taken and the action runs at the hold time.
     * Shift, Alt, Sym and fn (RemapRule.MODIFIERS) are only watched: every event of theirs goes on, so they work with other
     * keys as always, and held alone for the hold time the action runs as well. Another key going down ends the watch.
     * Returns whether to take the event, or null when it isn't one of these keys.
     */
    private Boolean remap(KeyEvent e) {
        int key = RemapRule.INSTANCE.canonical(e.getKeyCode());
        boolean watchOnly = RemapRule.INSTANCE.getMODIFIERS().contains(key);
        long now = e.getEventTime();
        if (e.getAction() == KeyEvent.ACTION_UP) {
            if (key != remapKey) return null;
            if (!remapFired && main.hasCallbacks(holdDue)) log("key hold timer cancelled", "released before " + remapHold + "ms");
            main.removeCallbacks(holdDue);
            boolean fired = remapFired, swallowed = remapSwallowed, blocked = remapBlocked;
            remapKey = -1;
            remapFired = false;
            remapSwallowed = false;
            remapBlocked = false;
            if (watchOnly) return null;
            if (fired) return Boolean.TRUE;
            if (blocked) {
                log("key click dropped", "no Shizuku to send it again");
                if (!toldNoShizuku) {
                    toldNoShizuku = true;
                    com.everyonesniche.titantools.core.Feedback.INSTANCE.say(this,
                            "Start Shizuku first. Until then, a quick tap of this key does nothing.", 0, true);
                }
                return Boolean.TRUE;
            }
            if (!swallowed) return null;
            boolean sent = KeyInjector.INSTANCE.press(e.getKeyCode(), 0);
            log("key click sent again", sent ? "ok" : "FAILED");
            return Boolean.TRUE;
        }
        if (e.getRepeatCount() == 0) {
            remapKey = -1;
            remapFired = false;
            remapSwallowed = false;
            remapBlocked = false;
            String hold = remapMap.get(key);
            if (!remapOn || hold == null) return null;
            String why = RemapRule.INSTANCE.combined(key, KeyEvent.normalizeMetaState(e.getMetaState())) ? "a modifier is down"
                    : !screenUsable ? "screen off or locked"
                    : typing() ? "you're typing (a text field, or TitanKeys is open)" : null;
            if (why != null) {
                log("key action stood down", why + ": " + facts(key, e));
                return null;
            }
            remapKey = key;
            remapDownTime = e.getDownTime();
            main.removeCallbacks(holdDue);
            main.postAtTime(holdDue, remapDownTime + remapHold);
            if (watchOnly) {
                log("key watched (modifier)", facts(key, e));
                return null;
            }
            // Back always goes straight through: never held back, so a plain Back is exactly as it was.
            if (key != KeyRemap.BACK && KeyInjector.INSTANCE.ready()) {
                remapSwallowed = true;
                toldNoShizuku = false;
                log("key held back", facts(key, e));
                return Boolean.TRUE;
            }
            // No Shizuku and no text field: take the press so it can't reach the app (a launcher's type-to-search opening
            // on the held letter); a quick tap of this key is lost until Shizuku runs again.
            if (key != KeyRemap.BACK && !fieldConnected()) {
                remapBlocked = true;
                log("key held back (no Shizuku, no field)", facts(key, e));
                return Boolean.TRUE;
            }
            log("key let through (no Shizuku)", facts(key, e));
            return null;
        }
        if (key != remapKey) return null;
        if (watchOnly) {
            if (!remapFired && now - remapDownTime >= remapHold) {
                remapFired = true;
                main.removeCallbacks(holdDue);
                log("key action fired", "held " + (now - remapDownTime) + "ms: " + facts(key, e));
                fire(remapMap.get(key));
            }
            return null;
        }
        if (remapFired) return Boolean.TRUE;
        // Its repeats never reach the app (no "aaaa" in a launcher search); the hold timer runs the action.
        if (now - remapDownTime < remapHold) return Boolean.TRUE;
        remapFired = true;
        main.removeCallbacks(holdDue);
        log("key action fired", "held " + (now - remapDownTime) + "ms: " + facts(key, e));
        fire(remapMap.get(key));
        return Boolean.TRUE;
    }

    // HoldEngine.Output: runs before the triggering event's answer returns.
    @Override public void tap(int keyCode) {
        if (!KeyInjector.INSTANCE.press(keyCode, 0)) insertDirectly(String.valueOf((char) ('a' + keyCode - HoldEngine.KEYCODE_A)));
    }

    @Override public void hold(int keyCode) {
        char c = map.forKeyCode(keyCode);
        if (c == 0) { tap(keyCode); return; }
        if (!KeyInjector.INSTANCE.type(c) && !insertDirectly(String.valueOf(c))) return;
        if (haptic) Haptic.INSTANCE.play(this, Haptic.INSTANCE.getCHANGE());
    }

    /** Commits straight into the focused field: the last resort when typing a key fails. */
    private boolean insertDirectly(String text) {
        InputMethod.AccessibilityInputConnection c = input == null ? null : input.getCurrentInputConnection();
        if (c == null) return false;
        try {
            c.commitText(text, 1, null);
            return true;
        } catch (RuntimeException ignored) {
            return false;
        }
    }

    @Override public void onAccessibilityEvent(AccessibilityEvent e) {
        if (e.getEventType() == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) refreshScreenState();
    }

    @Override public void onInterrupt() {
        KeyCapture.INSTANCE.stop();
        settle();
    }

    @Override public boolean onUnbind(Intent intent) {
        KeyCapture.INSTANCE.stop();
        settle();
        return super.onUnbind(intent);
    }

    @Override public void onDestroy() {
        try { engine.resolve(SystemClock.uptimeMillis()); } catch (RuntimeException ignored) { }
        dead = true;
        KeyCapture.INSTANCE.stop();
        main.removeCallbacksAndMessages(null);
        if (prefs != null) prefs.unregisterOnSharedPreferenceChangeListener(this);
        try { unregisterReceiver(screens); } catch (IllegalArgumentException ignored) { }
        getContentResolver().unregisterContentObserver(settings);
        if (live == this) live = null;
        Status.INSTANCE.changed();
        super.onDestroy();
    }
}
