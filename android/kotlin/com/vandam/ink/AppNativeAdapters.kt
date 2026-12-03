package com.vandam.ink

import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.database.ContentObserver
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.DisplayMetrics
import android.view.ViewTreeObserver
import com.everyonesniche.titantools.core.Installed
import com.everyonesniche.titantools.core.Link
import com.everyonesniche.titantools.light.LightLevels
import com.everyonesniche.titantools.light.LightRule
import com.everyonesniche.titantools.core.OldApps
import com.everyonesniche.titantools.core.Prefs
import com.everyonesniche.titantools.core.Status
import com.everyonesniche.titantools.hold.HoldPause
import com.everyonesniche.titantools.hold.KeyCapture
import com.everyonesniche.titantools.hold.RemapRule
import com.everyonesniche.titantools.hold.HoldService
import com.everyonesniche.titantools.light.LightRecovery
import com.everyonesniche.titantools.light.LightService
import com.everyonesniche.titantools.quick.NightMode
import com.everyonesniche.titantools.quick.Shortcuts
import com.everyonesniche.titantools.quick.Torch
import com.everyonesniche.titantools.quick.HelperApps
import com.everyonesniche.titantools.quick.WidgetButton
import com.everyonesniche.titantools.quick.WidgetButtonActivity
import com.everyonesniche.titantools.quick.WidgetList
import com.everyonesniche.titantools.quick.WidgetSetupActivity
import com.everyonesniche.titantools.rotate.Rotation
import com.everyonesniche.titantools.scale.ScaleActivity
import com.everyonesniche.titantools.scale.ScaleSettings
import com.everyonesniche.titantools.shizuku.Shizuku
import java.util.concurrent.Executors
import kotlin.math.min
import kotlin.math.roundToInt
import org.json.JSONArray
import org.json.JSONObject

/**
 * Ink's screens keep the same size in phone mode and tablet mode (Scale Toggle changes the display density), as TitanKeys'
 * do: a fixed density for the screen's width, and font size 1.
 */
internal fun appBaseContext(base: Context): Context {
    val metrics = base.resources.displayMetrics
    if (metrics.widthPixels <= 0) return base
    val shorter = if (metrics.heightPixels > 0) min(metrics.widthPixels, metrics.heightPixels) else metrics.widthPixels
    val configuration = Configuration().apply {
        fontScale = 1f
        densityDpi = (shorter / 688.6f * DisplayMetrics.DENSITY_DEFAULT).roundToInt()
    }
    return base.createConfigurationContext(configuration)
}

internal fun appUserScale(@Suppress("UNUSED_PARAMETER") context: Context): Float = 1f
internal fun appAccent(@Suppress("UNUSED_PARAMETER") context: Context): Int = 0
internal fun appPressHaptic(@Suppress("UNUSED_PARAMETER") view: android.view.View): Boolean = false
internal fun appBackAtRoot(@Suppress("UNUSED_PARAMETER") activity: MainActivity): Boolean = false

internal fun createAppNativeAdapters(activity: MainActivity): Map<String, NativeAdapter> = mapOf("titantools" to TitanToolsAdapter(activity))

/** Everything the screens ask of the phone: the tools' state and switches, and the pages setup opens. */
private class TitanToolsAdapter(private val activity: MainActivity) : NativeAdapter, android.app.Application.ActivityLifecycleCallbacks {
    private val main = Handler(Looper.getMainLooper())
    private val work = Executors.newSingleThreadExecutor { r -> Thread(r, "titantools-state").apply { isDaemon = true } }
    private val stops = mutableListOf<() -> Unit>()
    private val observer = object : ContentObserver(main) {
        override fun onChange(selfChange: Boolean) = changed()
    }
    private val focus = ViewTreeObserver.OnWindowFocusChangeListener { hasFocus ->
        if (hasFocus) {
            // Back from Shizuku, Settings or an uninstall: look at everything again.
            Installed.forget()
            LightRecovery.checkSoon(activity)
            Rotation.restoreSoon(activity)
            NightMode.restoreSoon(activity)
            changed()
        } else {
            // Step 2 of Hold a key stops taking keys the moment TitanTools isn't in front; the page starts it again on return.
            KeyCapture.stop()
        }
    }

    init {
        Shizuku.init(activity)
        stops += Shizuku.listen {
            LightRecovery.checkSoon(activity)
            Rotation.restoreSoon(activity)
            changed()
        }
        stops += Status.listen { changed() }
        for (setting in listOf(Settings.Secure.DEFAULT_INPUT_METHOD, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES))
            activity.contentResolver.registerContentObserver(Settings.Secure.getUriFor(setting), false, observer)
        activity.window.decorView.viewTreeObserver.addOnWindowFocusChangeListener(focus)
        activity.application.registerActivityLifecycleCallbacks(this)
        LightService.sync(activity)
        ScaleActivity.sync(activity)
        Shortcuts.sync(activity)
        Torch.ready(activity)
        LightRecovery.checkSoon(activity)
        Rotation.restoreSoon(activity)
        com.everyonesniche.titantools.core.Updates.checkSoon(activity, fromApp = true) {
            changed()
            main.post { offerUpdate() }
        }
        askForNotifications()
        main.postDelayed({ offerUpdate() }, 1_500)
    }

    private var updateOffered = false

    /** Once per app open, while a newer release exists: a dialog, so the update is seen even with notifications off. */
    private fun offerUpdate() {
        if (updateOffered || activity.isFinishing || activity.isDestroyed) return
        val release = com.everyonesniche.titantools.core.Updates.available(activity) ?: return
        updateOffered = true
        android.app.AlertDialog.Builder(activity)
            .setTitle("TitanTools ${release.version} is out")
            .setMessage("TitanTools doesn't update itself. Get it opens the release page, where you download the new one.")
            .setPositiveButton("Get it") { _, _ ->
                try { activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(release.url))) } catch (ignored: Exception) {}
            }
            .setNegativeButton("Later", null)
            .show()
    }

    /** The update notice needs notifications (Android asks once or twice, then stops showing the question by itself). */
    private fun askForNotifications() {
        if (!com.everyonesniche.titantools.core.Updates.on(activity)) return
        if (activity.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) == android.content.pm.PackageManager.PERMISSION_GRANTED) return
        activity.requestPermissions(arrayOf(android.Manifest.permission.POST_NOTIFICATIONS), 21)
    }

    override fun onActivityDestroyed(target: android.app.Activity) {
        if (target !== activity) return
        KeyCapture.stop()
        stops.forEach { it() }
        activity.contentResolver.unregisterContentObserver(observer)
        activity.application.unregisterActivityLifecycleCallbacks(this)
    }

    override fun onActivityCreated(target: android.app.Activity, state: android.os.Bundle?) = Unit
    override fun onActivityStarted(target: android.app.Activity) = Unit
    override fun onActivityResumed(target: android.app.Activity) = Unit
    override fun onActivityPaused(target: android.app.Activity) = Unit
    override fun onActivityStopped(target: android.app.Activity) = Unit
    override fun onActivitySaveInstanceState(target: android.app.Activity, state: android.os.Bundle) = Unit

    private fun changed() = activity.emit(JSONObject().put("type", "titantools-state").toString())

    /** Rechecks of the light's "Starting…" so far, and whether one waits. */
    @Volatile private var startingRechecks = 0
    @Volatile private var startingRecheck = false

    /**
     * A backstop for Home staying on "Starting…": while the light's service is still starting, the screens read the state again
     * a second later, up to [STARTING_RECHECKS] times in a row, in case the service's own change came while a read was running.
     */
    private fun recheckStarting() {
        if (startingRecheck || startingRechecks >= STARTING_RECHECKS) return
        startingRecheck = true
        startingRechecks++
        main.postDelayed({
            startingRecheck = false
            changed()
        }, 1_000)
    }

    override fun execute(requestId: Long, operation: String, payload: String, complete: NativeResultHandler) {
        val data = try { JSONObject(payload) } catch (error: Exception) { JSONObject() }
        when (operation) {
            // State reads talk to Shizuku, so they run off the main thread.
            "state" -> work.execute {
                try {
                    complete(NativeResult.Success(state().toString()))
                } catch (error: Exception) {
                    complete(NativeResult.Failure(NativeErrorKind.UNEXPECTED, error.message ?: "Couldn't load your settings", true))
                }
            }
            // Step 2 of Hold a key: take key presses, or renew the capture while the page stays open (KeyCapture). "on",
            // "off" when the Accessibility service isn't running, or "waiting" while TitanTools isn't in front.
            "captureStart" -> {
                val result = when {
                    !activity.hasWindowFocus() -> "waiting"
                    KeyCapture.start { code -> pressed(code) } -> "on"
                    else -> "off"
                }
                complete(NativeResult.Success(JSONObject.quote(result)))
            }
            else -> try {
                run(operation, data)
                complete(NativeResult.Success("null"))
            } catch (error: Exception) {
                complete(NativeResult.Failure(NativeErrorKind.UNEXPECTED, error.message ?: "Something went wrong. Try again.", false))
            }
        }
    }

    private fun run(operation: String, data: JSONObject) {
        when (operation) {
            "set" -> set(data.getString("key"), data.get("value"))
            "lightPreview" -> LightService.instance?.preview(data.getInt("level"))
            "lightSlider" -> activity.startActivity(Intent(activity, com.everyonesniche.titantools.light.SliderActivity::class.java)
                .putExtra(com.everyonesniche.titantools.light.SliderActivity.EXTRA_KIND, data.getString("kind")))
            "captureStop" -> KeyCapture.stop()
            "pickApp" -> activity.startActivity(Intent(activity, com.everyonesniche.titantools.quick.AppPickerActivity::class.java)
                .putExtra(com.everyonesniche.titantools.quick.AppPickerActivity.EXTRA_CHANGE, data.optBoolean("change")))
            "appPickedSeen" -> Prefs.of(activity).edit().remove(Prefs.APP_PICKED).commit()
            "remapSet" -> {
                com.everyonesniche.titantools.hold.KeyRemap.set(activity, data.getInt("key"), data.getString("action"))
            }
            "seenWhatsNew" -> {
                com.everyonesniche.titantools.core.Updates.seenWhatsNew(activity)
                changed()
            }
            "openUpdate" -> com.everyonesniche.titantools.core.Updates.available(activity)?.let {
                activity.startActivity(Intent(Intent.ACTION_VIEW, android.net.Uri.parse(it.url)))
            }
            "requestShizuku" -> if (Shizuku.running() && !Shizuku.deniedForGood()) Shizuku.requestPermission() else open("shizukuApp")
            "open" -> open(data.getString("target"))
            "uninstall" -> uninstall(data.getString("packageName"))
            "installHelper" -> HelperApps.install(activity, data.getString("packageName"))
            // An action page's "Android shortcut" (#13): the launcher asks where to put it.
            "pinShortcut" -> com.everyonesniche.titantools.quick.CreateShortcutActivity.pin(activity, data.getString("action"),
                data.optString("entry").ifEmpty { null }, data.getString("label"))
            // The new widget button's page was opened (#11): don't open it again.
            "widgetAddedSeen" -> Prefs.of(activity).edit().remove(Prefs.WIDGET_ADDED).commit()
            "widgetSlot" -> {
                WidgetButton.save(activity, WidgetList.assignSlot(WidgetButton.all(activity), data.getString("id"), data.getInt("slot")))
                changed()
            }
            "widgetName" -> {
                val list = WidgetButton.all(activity)
                val name = data.getString("name").trim().take(60)
                list.firstOrNull { it.id == data.getString("id") }?.let {
                    if (name.isNotEmpty()) WidgetButton.save(activity, WidgetList.upsert(list, it.copy(name = name)))
                }
                changed()
            }
            "widgetRemove" -> {
                WidgetButton.remove(activity, data.getString("id"))
                changed()
            }
            "widgetPick" -> activity.startActivity(Intent(activity, WidgetSetupActivity::class.java)
                .putExtra(WidgetSetupActivity.EXTRA_ENTRY, data.optString("id").ifEmpty { null }))
            "widgetTest" -> activity.startActivity(Intent(activity, WidgetButtonActivity::class.java)
                .putExtra(WidgetButtonActivity.EXTRA_ENTRY, data.getString("id")).putExtra(WidgetButtonActivity.EXTRA_DRY, data.optBoolean("dry", true)))
            else -> throw IllegalArgumentException("Unknown operation: $operation")
        }
    }

    /** The key step 2 caught: its saved code, whether it can hold an action, and its name. */
    private fun pressed(code: Int) {
        val saved = RemapRule.canonical(code)
        val (kind, name) = when (RemapRule.pressed(code)) {
            RemapRule.Pressed.Usable -> "usable" to RemapRule.cap(saved)
            RemapRule.Pressed.SideButton -> "side" to "The side button"
            RemapRule.Pressed.Other -> "other" to RemapRule.otherName(code)
        }
        activity.emit(JSONObject().put("type", "titantools-key").put("code", saved).put("kind", kind).put("name", name).toString())
    }

    private fun set(key: String, value: Any) {
        val editor = Prefs.of(activity).edit()
        when (key) {
            Prefs.LIGHT_ON, Prefs.SCALE_ON, Prefs.HOLD_ON, Prefs.ROTATION_ON, Prefs.FLASH_ON, Prefs.NIGHT_ON, Prefs.PLAY_ON, Prefs.WIDGET_ON, Prefs.KILL_ON,
            Prefs.HOLD_VIBRATE, Prefs.HOLD_PASSWORDS, Prefs.UPDATES_ON, Prefs.NIGHT_EXTRA_DIM, Prefs.NIGHT_DARK_THEME, Prefs.LIGHT_NIGHT_TYPING,
            Prefs.ROTATE_UPSIDE_DOWN, Prefs.ROTATE_LOCK -> editor.putBoolean(key, value as Boolean)
            Prefs.ROTATE_LANDSCAPE -> editor.putInt(key, if ((value as Number).toInt() == com.everyonesniche.titantools.rotate.RotationRule.RIGHT)
                com.everyonesniche.titantools.rotate.RotationRule.RIGHT else com.everyonesniche.titantools.rotate.RotationRule.LEFT)
            // Editing a list makes the light's rule Custom.
            Prefs.LIGHT_DARK_ROOM, Prefs.LIGHT_NIGHT_HOURS, Prefs.LIGHT_DARK_THEME, Prefs.LIGHT_ANY_TIME ->
                editor.putBoolean(key, value as Boolean).putString(Prefs.LIGHT_PRESET, LightRule.Preset.Custom.id)
            Prefs.LIGHT_ACTIVITY -> editor.putString(key, LightRule.Activity.of(value as String).id)
                .putString(Prefs.LIGHT_PRESET, LightRule.Preset.Custom.id)
            Prefs.LIGHT_PRESET -> {
                val preset = LightRule.Preset.of(value as String)
                editor.putString(key, preset.id)
                LightRule.presetLists(preset)?.let { (d, a) ->
                    editor.putBoolean(Prefs.LIGHT_DARK_ROOM, d.darkRoom).putBoolean(Prefs.LIGHT_NIGHT_HOURS, d.nightHours)
                        .putBoolean(Prefs.LIGHT_DARK_THEME, d.darkTheme).putBoolean(Prefs.LIGHT_ANY_TIME, d.anyTime)
                        .putString(Prefs.LIGHT_ACTIVITY, a.id)
                }
            }
            Prefs.LIGHT_NIGHT_FROM, Prefs.LIGHT_NIGHT_TO -> editor.putInt(key, ((value as Number).toInt() / 30 * 30).coerceIn(0, 1410))
            Prefs.NIGHT_DIM_LEVEL -> editor.putInt(key, (value as Number).toInt().coerceIn(0, 100))
            Prefs.LIGHT_LEVEL -> editor.putInt(Prefs.LIGHT_LEVEL_VALUE, (value as Number).toInt().takeIf(LightLevels::valid) ?: LightLevels.DEFAULT)
                .remove(Prefs.LIGHT_LEVEL).remove(Prefs.LIGHT_LEVEL_NAME)
            Prefs.LIGHT_WHEN -> editor.putString(key, if (value == "typing") "typing" else "screen")
            Prefs.LIGHT_STAY_SECONDS -> editor.putInt(key, (value as Number).toInt().takeIf { it in Prefs.STAY_SECONDS } ?: Prefs.DEFAULT_STAY_SECONDS)
            Prefs.LIGHT_DARK_LUX -> editor.putFloat(key, (value as Number).toFloat().takeIf { it in Prefs.DARK_LUX_RANGE } ?: Prefs.DEFAULT_DARK_LUX)
            com.everyonesniche.titantools.hold.KeyRemap.ON -> editor.putBoolean(key, value as Boolean)
            com.everyonesniche.titantools.hold.KeyRemap.HOLD -> editor.putInt(key, (value as Number).toInt()
                .takeIf { it in com.everyonesniche.titantools.hold.KeyRemap.HOLD_TIMES } ?: com.everyonesniche.titantools.hold.KeyRemap.DEFAULT_HOLD)
            Prefs.HOLD_MILLIS -> editor.putInt(key, (value as Number).toInt().takeIf { it in Prefs.HOLD_TIMES } ?: Prefs.DEFAULT_HOLD_MILLIS)
            Prefs.PHONE_DPI, Prefs.TABLET_DPI -> {
                val dpi = (value as Number).toInt()
                val prefs = Prefs.of(activity)
                val phone = if (key == Prefs.PHONE_DPI) dpi else prefs.getInt(Prefs.PHONE_DPI, 0)
                val tablet = if (key == Prefs.TABLET_DPI) dpi else prefs.getInt(Prefs.TABLET_DPI, 0)
                ScaleSettings.problem(phone, tablet)?.let { throw IllegalArgumentException(it) }
                editor.putInt(key, dpi)
            }
            else -> throw IllegalArgumentException("Unknown setting: $key")
        }
        check(editor.commit()) { "Couldn't save that" }
        when (key) {
            Prefs.LIGHT_ON, Prefs.LIGHT_LEVEL, Prefs.LIGHT_DARK_LUX, Prefs.LIGHT_WHEN, Prefs.LIGHT_STAY_SECONDS, Prefs.LIGHT_PRESET,
            Prefs.LIGHT_DARK_ROOM, Prefs.LIGHT_NIGHT_HOURS, Prefs.LIGHT_DARK_THEME, Prefs.LIGHT_ANY_TIME, Prefs.LIGHT_ACTIVITY,
            Prefs.LIGHT_NIGHT_FROM, Prefs.LIGHT_NIGHT_TO, Prefs.LIGHT_NIGHT_TYPING -> LightService.sync(activity)
            Prefs.SCALE_ON -> ScaleActivity.sync(activity)
            Prefs.UPDATES_ON -> {
                com.everyonesniche.titantools.core.Updates.checkSoon(activity, fromApp = false) { changed() }
                if (value == true) askForNotifications()
            }
            Prefs.ROTATION_ON -> Rotation.switched(activity, value as Boolean)
            Prefs.FLASH_ON, Prefs.PLAY_ON -> Shortcuts.sync(activity)
            Prefs.WIDGET_ON -> Shortcuts.sync(activity)
            Prefs.NIGHT_ON -> {
                Shortcuts.sync(activity)
                if (value == false) NightMode.restoreSoon(activity)
            }
        }
        changed()
    }

    private fun open(target: String) {
        val intent = when (target) {
            "shizukuStore" -> Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=${Shizuku.PACKAGE}"))
            "shizukuDownload" -> Intent(Intent.ACTION_VIEW, Uri.parse("https://github.com/RikkaApps/Shizuku/releases/latest"))
            "shizukuApp" -> activity.packageManager.getLaunchIntentForPackage(Shizuku.PACKAGE)
                ?: Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=${Shizuku.PACKAGE}"))
            "developerOptions" -> Intent(Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS)
            "aboutPhone" -> Intent(Settings.ACTION_DEVICE_INFO_SETTINGS)
            "accessibility" -> Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)
            "appInfo" -> Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${activity.packageName}"))
            // Permissions (#13): Do Not Disturb access and Modify system settings, for the phone actions.
            "dndAccess" -> Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS)
            "writeSettings" -> Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS, Uri.parse("package:${activity.packageName}"))
            "shortcutKeys" -> shortcutKeys()
            "widgetSetup" -> Intent(activity, WidgetSetupActivity::class.java)
            "titanKeysPage" -> Intent(Intent.ACTION_VIEW, Uri.parse("https://everyones-niche.com/titankeys/"))
            "titanKeysApp" -> activity.packageManager.getLaunchIntentForPackage(Installed.TITANKEYS)
                ?: Intent(Intent.ACTION_VIEW, Uri.parse("https://everyones-niche.com/titankeys/"))
            else -> throw IllegalArgumentException("Unknown page: $target")
        }
        try {
            activity.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (error: ActivityNotFoundException) {
            when (target) {
                "shizukuStore", "shizukuApp" -> open("shizukuDownload")
                "developerOptions" -> open("aboutPhone")
                else -> activity.startActivity(Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            }
        }
    }

    /** The phone's Shortcut keys page, where the side button's long press is set (as TitanKeys finds it). */
    private fun shortcutKeys(): Intent {
        val packages = activity.packageManager
        packages.getLaunchIntentForPackage(SHORTCUT_KEYS)?.let { return it }
        val entry = Intent(Intent.ACTION_MAIN).setClassName(SHORTCUT_KEYS, "$SHORTCUT_KEYS.ui.EntryAppActivity")
        if (packages.resolveActivity(entry, 0)?.activityInfo?.exported == true) return entry
        packages.queryIntentActivities(Intent("com.android.settings.action.EXTRA_SETTINGS").setPackage(SHORTCUT_KEYS), 0)
            .firstOrNull { it.activityInfo.exported }?.activityInfo?.let { return Intent(Intent.ACTION_MAIN).setClassName(it.packageName, it.name) }
        return Intent(Settings.ACTION_SETTINGS)
    }

    /** Android's own uninstall prompt for one of the old apps. NightKeys' old timeout is put back first, if it can be. */
    private fun uninstall(packageName: String) {
        val app = OldApps.all.firstOrNull { it.packageName == packageName } ?: throw IllegalArgumentException("Not an old app")
        if (app.tool == OldApps.Tool.Light) LightRecovery.checkSoon(activity)
        activity.startActivity(Intent(Intent.ACTION_DELETE, Uri.parse("package:$packageName")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    private fun holdServiceOn(): Boolean {
        val mine = ComponentName(activity, HoldService::class.java)
        val list = Settings.Secure.getString(activity.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: return false
        return list.split(':').any { ComponentName.unflattenFromString(it) == mine }
    }

    private fun state(): JSONObject {
        val prefs = Prefs.of(activity)
        val installed = Shizuku.installed(activity)
        val running = Shizuku.running()
        val allowed = running && Shizuku.allowed()
        val ready = allowed
        val shizukuPause = when {
            !installed -> "Paused: Shizuku isn't installed"
            !running -> "Paused: start Shizuku"
            !allowed -> "Paused: allow TitanTools in Shizuku"
            else -> null
        }
        val defaultIme = Settings.Secure.getString(activity.contentResolver, Settings.Secure.DEFAULT_INPUT_METHOD)

        val lightOn = prefs.getBoolean(Prefs.LIGHT_ON, false)
        val lightStatus = when {
            !lightOn -> "Off"
            LightService.instance == null -> shizukuPause ?: "Starting…"
            else -> Status.lightText
        }
        if (lightStatus == "Starting…") recheckStarting() else startingRechecks = 0

        val scaleOn = prefs.getBoolean(Prefs.SCALE_ON, false)

        val holdOn = prefs.getBoolean(Prefs.HOLD_ON, false)
        val accessibility = holdServiceOn()
        val holdStatus = when {
            !holdOn -> "Off"
            HoldPause.pausedFor(defaultIme) -> "Paused: TitanKeys does holds itself"
            Installed.oldRunning(activity, OldApps.of(OldApps.Tool.Hold)) -> "Paused: the old Hold Symbols app is still on"
            shizukuPause != null -> shizukuPause
            !accessibility -> "Paused: turn it on in Accessibility"
            else -> HoldService.live?.pauseReason() ?: "On: hold a letter for its symbol"
        }

        val level = Prefs.level(activity)
        val link = Link.current(activity)
        val now = System.currentTimeMillis()
        val darkness = Prefs.darkness(activity)
        val lightActivity = Prefs.activity(activity)
        val titanKeysKeyboard = HoldPause.pausedFor(defaultIme)
        val source = LightRule.source(lightActivity, titanKeysKeyboard, LightRule.alive(link, now))
        val old = JSONArray()
        for (app in Installed.oldApps(activity)) {
            old.put(JSONObject().put("packageName", app.packageName).put("name", app.name).put("tool", app.tool.id)
                .put("running", ready && Installed.oldRunning(activity, app)))
        }
        return JSONObject()
            .put("version", activity.packageManager.getPackageInfo(activity.packageName, 0).versionName)
            .put("shizuku", JSONObject().put("installed", installed).put("running", running).put("allowed", allowed)
                .put("everAllowed", Shizuku.everAllowed(activity)))
            .put("light", JSONObject().put("on", lightOn).put("status", lightStatus).put("follows", lightOn && Status.lightFollows)
                .put("level", level).put("levelChoice", LightLevels.nearest(level)).put("darkLux", Prefs.darkLux(activity).toDouble())
                .put("preset", Prefs.preset(activity).id).put("activity", lightActivity.id)
                .put("darkRoom", darkness.darkRoom).put("nightHours", darkness.nightHours).put("darkTheme", darkness.darkTheme)
                .put("anyTime", darkness.anyTime).put("nightFrom", Prefs.nightFrom(activity)).put("nightTo", Prefs.nightTo(activity))
                .put("staySeconds", Prefs.staySeconds(activity)).put("nightTyping", prefs.getBoolean(Prefs.LIGHT_NIGHT_TYPING, false))
                .put("keyPresses", source == LightRule.Source.FirmwareKeys)
                .put("roomLux", LightService.instance?.roomLux?.takeIf { it.isFinite() }?.toDouble() ?: JSONObject.NULL))
            .put("updates", com.everyonesniche.titantools.core.Updates.let { updates ->
                val release = updates.available(activity)
                JSONObject().put("on", updates.on(activity)).put("whatsNew", updates.whatsNew(activity))
                    .put("available", release?.version ?: JSONObject.NULL)
            })
            .put("scale", JSONObject().put("on", scaleOn)
                .put("phoneDpi", prefs.getInt(Prefs.PHONE_DPI, 0)).put("tabletDpi", prefs.getInt(Prefs.TABLET_DPI, 0)))
            .put("hold", JSONObject().put("on", holdOn).put("status", holdStatus).put("accessibility", accessibility)
                .put("millis", Prefs.holdMillis(activity)).put("vibrate", prefs.getBoolean(Prefs.HOLD_VIBRATE, true))
                .put("passwords", prefs.getBoolean(Prefs.HOLD_PASSWORDS, false)))
            .put("rotation", JSONObject().put("on", prefs.getBoolean(Prefs.ROTATION_ON, false))
                .put("landscape", prefs.getInt(Prefs.ROTATE_LANDSCAPE, com.everyonesniche.titantools.rotate.RotationRule.LEFT))
                .put("upsideDown", prefs.getBoolean(Prefs.ROTATE_UPSIDE_DOWN, false)).put("lock", prefs.getBoolean(Prefs.ROTATE_LOCK, true)))
            .put("flash", JSONObject().put("on", prefs.getBoolean(Prefs.FLASH_ON, false)))
            .put("play", JSONObject().put("on", prefs.getBoolean(Prefs.PLAY_ON, false)))
            .put("kill", JSONObject().put("on", prefs.getBoolean(Prefs.KILL_ON, false)))
            .put("widgets", JSONArray().apply {
                for (e in WidgetButton.all(activity)) put(JSONObject().put("id", e.id).put("name", e.name).put("app", e.app)
                    .put("button", e.button).put("slot", e.slot).put("ok", WidgetButton.info(activity, e) != null))
            })
            .put("widgetAdded", prefs.getString(Prefs.WIDGET_ADDED, null) ?: JSONObject.NULL)
            .put("appPicked", prefs.getString(Prefs.APP_PICKED, null) ?: JSONObject.NULL)
            .put("helpers", JSONArray().apply {
                for (h in HelperApps.all) put(JSONObject().put("packageName", h.packageName).put("label", h.label)
                    .put("tool", h.tool).put("slot", h.slot).put("installed", HelperApps.installed(activity, h)))
            })
            .put("night", JSONObject().put("on", prefs.getBoolean(Prefs.NIGHT_ON, false))
                .put("extraDim", prefs.getBoolean(Prefs.NIGHT_EXTRA_DIM, true)).put("dimLevel", NightMode.dimLevel(activity))
                .put("darkTheme", prefs.getBoolean(Prefs.NIGHT_DARK_THEME, false)))
            .put("oldApps", old)
            .put("remap", com.everyonesniche.titantools.hold.KeyRemap.let { remap ->
                val holds = remap.map(activity)
                val keys = JSONArray()
                remap.KEYS.forEach { code ->
                    keys.put(JSONObject().put("code", code).put("name", remap.name(code)).put("cap", RemapRule.cap(code))
                        .put("hold", holds[code]?.let { JSONObject().put("id", it).put("label", remap.label(activity, it)) } ?: JSONObject.NULL))
                }
                JSONObject().put("on", remap.on(activity)).put("holdMillis", remap.holdMillis(activity)).put("keys", keys)
                    .put("service", accessibility).put("shizuku", ready)
            })
            // Permissions (#13): the two the phone actions ask for the first time they run.
            .put("permissions", JSONObject()
                .put("dnd", activity.getSystemService(android.app.NotificationManager::class.java).isNotificationPolicyAccessGranted)
                .put("writeSettings", Settings.System.canWrite(activity)))
            .put("titanKeys", JSONObject().put("installed", Installed.has(activity, Installed.TITANKEYS))
                .put("selected", HoldPause.pausedFor(defaultIme)))
    }

    override fun cancel(requestId: Long) = Unit

    companion object {
        private const val SHORTCUT_KEYS = "com.agui.shortcutsettings"
        private const val STARTING_RECHECKS = 10
    }
}
