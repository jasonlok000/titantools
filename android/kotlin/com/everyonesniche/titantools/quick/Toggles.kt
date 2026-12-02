package com.everyonesniche.titantools.quick

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.net.Uri
import android.os.SystemClock
import android.provider.Settings
import android.view.KeyEvent
import com.everyonesniche.titantools.core.Feedback
import com.everyonesniche.titantools.core.Prefs

/**
 * Simple on/off and quick actions for keys and shortcuts (#11, #1, #4), all without Shizuku. Do Not Disturb needs Do Not
 * Disturb access, and brightness and auto-rotate need "Modify system settings": the first time, the action opens that page
 * and says so. Where Android lets apps only open a panel or a settings page (Wi-Fi, Bluetooth, mobile data, hotspot, NFC,
 * location, airplane mode, battery saver, dark theme), the action opens it.
 *
 * Saved in key actions as "set:<id>", and as a shortcut's action the same way (TriggerActivity).
 */
object Toggles {
    val LABELS = linkedMapOf(
        "keylight" to "Keyboard light off/on",
        "dnd" to "Do Not Disturb on/off",
        "ringer" to "Ringer or vibrate",
        "brightness_auto" to "Auto-brightness on/off",
        "brightness_up" to "Brighter",
        "brightness_down" to "Dimmer",
        "autorotate" to "Auto-rotate on/off",
        "next" to "Next track",
        "previous" to "Previous track",
        "volume_up" to "Volume up",
        "volume_down" to "Volume down",
        "wifi" to "Wi-Fi panel",
        "internet" to "Internet panel (Wi-Fi, mobile data, airplane mode)",
        "bluetooth" to "Bluetooth settings",
        "hotspot" to "Hotspot settings",
        "nfc" to "NFC panel",
        "location" to "Location settings",
        "airplane" to "Airplane mode settings",
        "battery_saver" to "Battery saver settings",
        "dark_theme" to "Dark theme settings",
    )

    private const val ALLOW = "Allow TitanTools here first, then try again."
    private const val BRIGHTNESS_STEP = 26

    /** Runs toggle [id], saying what it did. False when it couldn't. */
    fun run(context: Context, id: String): Boolean = try {
        when (id) {
            "keylight" -> say(context, com.everyonesniche.titantools.light.LightService.instance?.toggleByKey()
                ?: "The keyboard light is off. Turn it on in TitanTools first.")
            "dnd" -> {
                val notifications = context.getSystemService(NotificationManager::class.java)
                if (!notifications.isNotificationPolicyAccessGranted) ask(context, Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS))
                else {
                    val on = notifications.currentInterruptionFilter == NotificationManager.INTERRUPTION_FILTER_ALL
                    notifications.setInterruptionFilter(if (on) NotificationManager.INTERRUPTION_FILTER_PRIORITY else NotificationManager.INTERRUPTION_FILTER_ALL)
                    say(context, if (on) "Do Not Disturb on" else "Do Not Disturb off")
                }
            }
            "ringer" -> {
                val audio = context.getSystemService(AudioManager::class.java)
                val ring = audio.ringerMode != AudioManager.RINGER_MODE_NORMAL
                try {
                    audio.ringerMode = if (ring) AudioManager.RINGER_MODE_NORMAL else AudioManager.RINGER_MODE_VIBRATE
                    say(context, if (ring) "Ringer on" else "Vibrate, ringer off")
                } catch (error: SecurityException) {
                    // From silent with Do Not Disturb on, Android wants Do Not Disturb access.
                    ask(context, Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS))
                }
            }
            "brightness_auto" -> system(context) {
                val auto = Settings.System.getInt(context.contentResolver, Settings.System.SCREEN_BRIGHTNESS_MODE, 0) == Settings.System.SCREEN_BRIGHTNESS_MODE_AUTOMATIC
                Settings.System.putInt(context.contentResolver, Settings.System.SCREEN_BRIGHTNESS_MODE,
                    if (auto) Settings.System.SCREEN_BRIGHTNESS_MODE_MANUAL else Settings.System.SCREEN_BRIGHTNESS_MODE_AUTOMATIC)
                if (auto) "Auto-brightness off" else "Auto-brightness on"
            }
            "brightness_up", "brightness_down" -> system(context) {
                val resolver = context.contentResolver
                Settings.System.putInt(resolver, Settings.System.SCREEN_BRIGHTNESS_MODE, Settings.System.SCREEN_BRIGHTNESS_MODE_MANUAL)
                val now = Settings.System.getInt(resolver, Settings.System.SCREEN_BRIGHTNESS, 128)
                val next = (now + if (id == "brightness_up") BRIGHTNESS_STEP else -BRIGHTNESS_STEP).coerceIn(1, 255)
                Settings.System.putInt(resolver, Settings.System.SCREEN_BRIGHTNESS, next)
                "Brightness ${Math.round(next / 2.55f)}%"
            }
            "autorotate" -> if (Prefs.on(context, Prefs.ROTATION_ON)) say(context, "Turn off Rotate in TitanTools first.") else system(context) {
                val auto = Settings.System.getInt(context.contentResolver, Settings.System.ACCELEROMETER_ROTATION, 0) == 1
                Settings.System.putInt(context.contentResolver, Settings.System.ACCELEROMETER_ROTATION, if (auto) 0 else 1)
                if (auto) "Auto-rotate off" else "Auto-rotate on"
            }
            "next" -> { media(context, KeyEvent.KEYCODE_MEDIA_NEXT); say(context, "Next track") }
            "previous" -> { media(context, KeyEvent.KEYCODE_MEDIA_PREVIOUS); say(context, "Previous track") }
            // The phone's volume bar shows what changed, as with the volume keys.
            "volume_up", "volume_down" -> {
                context.getSystemService(AudioManager::class.java).adjustSuggestedStreamVolume(
                    if (id == "volume_up") AudioManager.ADJUST_RAISE else AudioManager.ADJUST_LOWER,
                    AudioManager.USE_DEFAULT_STREAM_TYPE, AudioManager.FLAG_SHOW_UI)
                true
            }
            "wifi" -> open(context, Intent(Settings.Panel.ACTION_WIFI))
            "internet" -> open(context, Intent(Settings.Panel.ACTION_INTERNET_CONNECTIVITY))
            "bluetooth" -> open(context, Intent(Settings.ACTION_BLUETOOTH_SETTINGS))
            "hotspot" -> open(context, Intent("android.settings.TETHER_SETTINGS"), Intent(Settings.ACTION_WIRELESS_SETTINGS))
            "nfc" -> open(context, Intent(Settings.Panel.ACTION_NFC), Intent(Settings.ACTION_NFC_SETTINGS))
            "location" -> open(context, Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS))
            "airplane" -> open(context, Intent(Settings.ACTION_AIRPLANE_MODE_SETTINGS))
            "battery_saver" -> open(context, Intent(Settings.ACTION_BATTERY_SAVER_SETTINGS))
            "dark_theme" -> open(context, Intent("android.settings.DARK_THEME_SETTINGS"), Intent(Settings.ACTION_DISPLAY_SETTINGS))
            else -> false
        }
    } catch (error: Exception) {
        say(context, "Couldn't do that: ${error.javaClass.simpleName}")
        false
    }

    private fun say(context: Context, message: String): Boolean {
        Feedback.say(context, message)
        return true
    }

    /** Brightness and auto-rotate need "Modify system settings": its page opens the first time. */
    private fun system(context: Context, change: () -> String): Boolean =
        if (!Settings.System.canWrite(context))
            ask(context, Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS, Uri.parse("package:${context.packageName}")))
        else say(context, change())

    private fun ask(context: Context, page: Intent): Boolean {
        open(context, page)
        return say(context, ALLOW)
    }

    /** Opens [intent], or [fallback] where the phone hasn't got the first. */
    private fun open(context: Context, intent: Intent, fallback: Intent? = null): Boolean = try {
        context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        true
    } catch (error: Exception) {
        // Not on this phone, or not open to apps (ActivityNotFoundException, SecurityException): the fallback page.
        if (fallback != null) open(context, fallback) else false
    }

    private fun media(context: Context, key: Int) {
        val audio = context.getSystemService(AudioManager::class.java)
        val time = SystemClock.uptimeMillis()
        audio.dispatchMediaKeyEvent(KeyEvent(time, time, KeyEvent.ACTION_DOWN, key, 0))
        audio.dispatchMediaKeyEvent(KeyEvent(time, time, KeyEvent.ACTION_UP, key, 0))
    }
}
