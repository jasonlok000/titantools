package com.everyonesniche.titantools.quick

import android.content.Context
import android.content.Intent
import android.net.Uri

/**
 * The retired helper apps (#2): one tiny app per action (and five widget slots), made so the phone's Shortcut keys had an app
 * to pick. Holding a key now runs each of those actions, so TitanTools no longer builds or ships them. Ones still installed
 * keep working (they open [TriggerActivity]), and the Shortcuts screen offers to remove them.
 */
object HelperApps {
    data class Helper(val packageName: String, val label: String)

    val all: List<Helper> = listOf(
        Helper("com.everyonesniche.titantools.layout", "TT - Switch layout"),
        Helper("com.everyonesniche.titantools.rotate", "TT - Rotate"),
        Helper("com.everyonesniche.titantools.flashlight", "TT - Flashlight"),
        Helper("com.everyonesniche.titantools.night", "TT - Night mode"),
        Helper("com.everyonesniche.titantools.playpause", "TT - Play/Pause"),
        Helper("com.everyonesniche.titantools.kill", "TT - Kill app"),
    ) + (1..WidgetList.SLOTS).map { Helper("com.everyonesniche.titantools.widget$it", "TT - Widget $it") }

    fun installed(context: Context, helper: Helper): Boolean = try {
        context.packageManager.getPackageInfo(helper.packageName, 0)
        true
    } catch (error: Exception) {
        false
    }

    /** Android's own uninstall question for a helper app. */
    fun remove(context: Context, packageName: String) {
        if (all.none { it.packageName == packageName }) throw IllegalArgumentException("Not a helper app")
        context.startActivity(Intent(Intent.ACTION_DELETE, Uri.parse("package:$packageName")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
}
