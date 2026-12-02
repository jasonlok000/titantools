package com.everyonesniche.titantools.hold

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.view.KeyEvent
import com.everyonesniche.titantools.core.Prefs
import com.everyonesniche.titantools.quick.TriggerActivity
import org.json.JSONObject

/**
 * Keys for actions, kept simple like Key Mapper (owner, 2026-11-24): hold a key (RemapRule.KEYS: letters, numbers,
 * punctuation, Space, Enter, Backspace and Back) to open an app or run an action, only while you're not typing. No special
 * buttons and no double presses.
 *
 * Saved as a JSON object, key code → action id: "app:<package>", "do:<TriggerActivity action>", "widget:<1-5>",
 * "global:<home|back|recents|notifications|quick|lock|screenshot>" or "set:<Toggles id>".
 */
object KeyRemap {
    const val ON = "remap_on"
    const val MAP = "remap_map"
    const val HOLD = "remap_hold_millis"
    val HOLD_TIMES = listOf(400, 500, 700, 1000)
    const val DEFAULT_HOLD = 500

    /**
     * Back is the one special key (owner, 2026-11-24): hold only, and its press is never held back, even with Shizuku, so a
     * plain Back always reaches TitanKeys and the app as it is.
     */
    const val BACK = KeyEvent.KEYCODE_BACK
    val KEYS = RemapRule.KEYS

    /**
     * The keys to offer: letters, Space, Enter, Backspace and Back always; numbers and punctuation only where the built-in
     * keyboard has them, so the list holds no keys the phone doesn't have. A key that already has an action stays listed.
     */
    fun available(context: Context): List<Int> {
        val extra = KEYS.filter { it !in RemapRule.ALWAYS }
        val has = BooleanArray(extra.size)
        try {
            for (id in android.view.InputDevice.getDeviceIds()) {
                val d = android.view.InputDevice.getDevice(id) ?: continue
                if (d.isVirtual || d.isExternal || !d.supportsSource(android.view.InputDevice.SOURCE_KEYBOARD)
                    || d.keyboardType != android.view.InputDevice.KEYBOARD_TYPE_ALPHABETIC) continue
                d.hasKeys(*extra.toIntArray()).forEachIndexed { i, yes -> if (yes) has[i] = true }
            }
        } catch (error: Exception) { }
        val set = map(context).keys
        return KEYS.filter { it in RemapRule.ALWAYS || it in set || has[extra.indexOf(it)] }
    }

    val GLOBALS = linkedMapOf(
        "home" to ("Home" to AccessibilityService.GLOBAL_ACTION_HOME),
        "back" to ("Back" to AccessibilityService.GLOBAL_ACTION_BACK),
        "recents" to ("Recent apps" to AccessibilityService.GLOBAL_ACTION_RECENTS),
        "notifications" to ("Notifications" to AccessibilityService.GLOBAL_ACTION_NOTIFICATIONS),
        "quick" to ("Quick settings" to AccessibilityService.GLOBAL_ACTION_QUICK_SETTINGS),
        "lock" to ("Lock screen" to AccessibilityService.GLOBAL_ACTION_LOCK_SCREEN),
        "screenshot" to ("Screenshot" to AccessibilityService.GLOBAL_ACTION_TAKE_SCREENSHOT),
    )

    fun on(context: Context): Boolean = Prefs.of(context).getBoolean(ON, false)

    fun holdMillis(context: Context): Int = Prefs.of(context).getInt(HOLD, DEFAULT_HOLD).takeIf { it in HOLD_TIMES } ?: DEFAULT_HOLD

    /** The keys' actions. Anything saved for another key by builds 29–40 is left out. */
    fun map(context: Context): Map<Int, String> {
        val json = try { JSONObject(Prefs.of(context).getString(MAP, null) ?: "{}") } catch (error: Exception) { JSONObject() }
        return json.keys().asSequence().mapNotNull { k -> k.toIntOrNull()?.takeIf { it in KEYS }?.let { it to json.getString(k) } }.toMap()
    }

    fun name(keyCode: Int): String = RemapRule.name(keyCode)

    /** Sets or clears ([action] empty) [keyCode]'s hold action. */
    fun set(context: Context, keyCode: Int, action: String) {
        require(keyCode in KEYS) { "That key can't hold an action" }
        require(action.isEmpty() || valid(action)) { "Unknown action" }
        val next = map(context).toMutableMap()
        if (action.isEmpty()) next.remove(keyCode) else next[keyCode] = action
        val json = JSONObject()
        next.forEach { (k, v) -> json.put(k.toString(), v) }
        Prefs.of(context).edit().putString(MAP, json.toString()).apply()
    }

    fun valid(action: String): Boolean = when {
        action.startsWith("app:") -> action.length > 4
        action.startsWith("do:") -> action.removePrefix("do:") in TriggerActivity.ACTIONS
        action.startsWith("widget:") -> action.removePrefix("widget:").toIntOrNull() in 1..5
        action.startsWith("global:") -> action.removePrefix("global:") in GLOBALS
        action.startsWith("set:") -> action.removePrefix("set:") in com.everyonesniche.titantools.quick.Toggles.LABELS
        else -> false
    }

    fun label(context: Context, action: String): String = when {
        action.startsWith("app:") -> try {
            val info = context.packageManager.getApplicationInfo(action.removePrefix("app:"), 0)
            "Open ${context.packageManager.getApplicationLabel(info)}"
        } catch (error: PackageManager.NameNotFoundException) { "The app is gone. Pick another." }
        action.startsWith("do:") -> TriggerActivity.ACTIONS[action.removePrefix("do:")] ?: action
        action.startsWith("widget:") -> {
            val slot = action.removePrefix("widget:").toIntOrNull() ?: 0
            val app = com.everyonesniche.titantools.quick.WidgetButton.all(context).firstOrNull { it.slot == slot }?.app
            if (app.isNullOrBlank()) "Widget $slot" else "Widget $slot – $app"
        }
        action.startsWith("global:") -> GLOBALS[action.removePrefix("global:")]?.first ?: action
        action.startsWith("set:") -> com.everyonesniche.titantools.quick.Toggles.LABELS[action.removePrefix("set:")] ?: action
        else -> action
    }

    /** Runs [action] from the Accessibility service. False when it couldn't. */
    fun run(service: AccessibilityService, action: String): Boolean = try {
        when {
            action.startsWith("app:") -> service.packageManager.getLaunchIntentForPackage(action.removePrefix("app:"))?.let {
                service.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                com.everyonesniche.titantools.core.Feedback.say(service, label(service, action).replaceFirst("Open ", "Opened "))
                true
            } ?: false
            action.startsWith("do:") -> TriggerActivity.target(service, Intent().putExtra(TriggerActivity.EXTRA_ACTION, action.removePrefix("do:")))
                ?.let { service.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); true } ?: false
            action.startsWith("widget:") -> TriggerActivity.target(service, Intent().putExtra(TriggerActivity.EXTRA_ACTION, "widget")
                .putExtra(TriggerActivity.EXTRA_SLOT, action.removePrefix("widget:").toInt()))
                ?.let { service.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); true } ?: false
            action.startsWith("global:") -> GLOBALS[action.removePrefix("global:")]?.let {
                val done = service.performGlobalAction(it.second)
                // Home, Back and screenshot speak for themselves; the panels and the lock get a word.
                if (done && action.removePrefix("global:") in listOf("notifications", "quick", "recents")) com.everyonesniche.titantools.core.Feedback.say(service, it.first)
                done
            } ?: false
            action.startsWith("set:") -> com.everyonesniche.titantools.quick.Toggles.run(service, action.removePrefix("set:"))
            else -> false
        }
    } catch (error: Exception) {
        false
    }
}
