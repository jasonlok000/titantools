package com.everyonesniche.titantools.hold

import android.os.SystemClock
import android.view.KeyCharacterMap
import android.view.KeyEvent

/**
 * Step 2 of Hold a key, "Press a key": while that page is open, HoldService takes every key press, down and up, so Back
 * doesn't close the page and Square doesn't open recent apps, and hands each one's code to the page. A press doesn't end the
 * capture: the page shows the key and keeps listening, and a new press replaces it until Confirm.
 *
 * It can never get stuck taking keys: a capture is a lease of [LEASE_MILLIS] that the page renews while it's open and in front,
 * so it runs out by itself if the page goes away without saying so. It also ends when the page closes or the app loses focus
 * ([stop]), and when the Accessibility service is interrupted, unbound or destroyed.
 */
object KeyCapture {
    const val LEASE_MILLIS = 30_000L

    @Volatile private var until = 0L
    @Volatile private var listener: ((Int) -> Unit)? = null
    /** The key whose press was taken, until its release (also taken). -1 for none. */
    @Volatile private var down = -1

    /** Starts or renews the capture. False when the Accessibility service isn't running, so no key could be caught. */
    fun start(onKey: (Int) -> Unit): Boolean {
        if (HoldService.live == null) return false
        listener = onKey
        until = SystemClock.uptimeMillis() + LEASE_MILLIS
        return true
    }

    fun stop() {
        until = 0L
        listener = null
        down = -1
    }

    private fun active(): Boolean = listener != null && SystemClock.uptimeMillis() < until

    /**
     * An event from HoldService, before anything else looks at it. Returns whether to take it, or null to leave it to the
     * service's other work. Keys typed by software (virtual) are never taken.
     */
    fun take(e: KeyEvent): Boolean? {
        if (e.deviceId == KeyCharacterMap.VIRTUAL_KEYBOARD) return null
        val code = e.keyCode
        when (e.action) {
            KeyEvent.ACTION_DOWN -> {
                if (down != -1) return true.takeIf { active() || code == down }
                if (!active() || e.repeatCount != 0) return null
                down = code
                return true
            }
            KeyEvent.ACTION_UP -> {
                if (code != down) return null
                down = -1
                // The capture goes on (owner's mockup D): the next press replaces this one, until Confirm or the page closes.
                val report = listener.takeIf { active() }
                if (RemapRule.pressed(code) != RemapRule.Pressed.Usable) {
                    // The number only, so the side button's code can be learned; never a usable key, never typed text.
                    com.everyonesniche.titantools.light.LightLog.write("hold a key: a key it can't use", "code=$code")
                }
                report?.invoke(code)
                return true
            }
            else -> return null
        }
    }
}
