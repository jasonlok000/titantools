package com.everyonesniche.titantools.hold

import com.everyonesniche.titantools.light.LightRule

/**
 * Keys for actions' pure rules, so the checks can run them: which keys can hold an action, their names, and when a hold
 * belongs to the keyboard instead. Key codes are Android's KeyEvent codes, written out so this needs no phone.
 */
object RemapRule {
    const val HOME = 3
    const val BACK = 4
    const val ALT = 57
    const val SHIFT = 60
    const val SPACE = 62
    const val SYM = 63
    const val ENTER = 66
    const val BACKSPACE = 67
    /** The fn key. Set to Ctrl in the phone's Shortcut keys, it sends Ctrl instead ([canonical]). */
    const val FN = 119
    /** The square button. */
    const val RECENTS = 187

    val LETTERS = (29..54).toList()

    /**
     * Shift, Alt, Sym and fn (#9, owner 2026-12-02). Every press of these goes through untouched, so they work with other keys
     * exactly as before; held alone for the hold time, the action runs as well.
     */
    val MODIFIERS = listOf(SHIFT, ALT, SYM, FN)

    /**
     * Every key that can hold an action (#9, owner 2026-12-02): Space, Enter, Backspace, the modifiers, Back, the square
     * button, and the letters. No numbers or punctuation. Never Home: Android acts on it before an Accessibility service can
     * see it (the system's own key rules run first), so a hold on it could never run.
     */
    val KEYS: List<Int> = listOf(SPACE, ENTER, BACKSPACE) + MODIFIERS + listOf(BACK, RECENTS) + LETTERS

    /** Keys that never hold an action, for the checks: Home, Meta, Caps lock, Num lock, the numbers and the punctuation. */
    val NEVER: Set<Int> = setOf(HOME, 117, 118, 115, 143, 81) + (7..18) + (55..56) + (68..77)

    /** The code a key is saved under: the left Shift, the right Alt and Ctrl are the same keys as Shift, Alt and fn. */
    fun canonical(code: Int): Int = when (code) {
        59 -> SHIFT
        58 -> ALT
        113, 114 -> FN
        else -> code
    }

    fun name(code: Int): String = when (code) {
        BACK -> "Back"
        SPACE -> "Space"
        ENTER -> "Enter"
        BACKSPACE -> "Backspace"
        SHIFT -> "Shift"
        ALT -> "Alt"
        SYM -> "Sym"
        FN -> "fn (Ctrl)"
        RECENTS -> "Square (recent apps)"
        in LETTERS -> ('A' + (code - LETTERS.first())).toString()
        else -> "Key $code"
    }

    /** The key's name on its key cap, on screen: fn and Square without the extra words. */
    fun cap(code: Int): String = when (code) {
        FN -> "fn"
        RECENTS -> "Square"
        else -> name(code)
    }

    /**
     * The side button's key codes, when Android passes its press on at all. None known yet: step 2 of Hold a key logs the
     * number of every key it can't use, so the side button's code shows up there and goes in here.
     */
    val SIDE_BUTTON: Set<Int> = emptySet()

    /** What step 2 of Hold a key makes of a pressed key. */
    enum class Pressed { Usable, SideButton, Other }

    fun pressed(code: Int): Pressed = when (canonical(code)) {
        in KEYS -> Pressed.Usable
        in SIDE_BUTTON -> Pressed.SideButton
        else -> Pressed.Other
    }

    /** A key that can't hold an action, by name, for "<name> can't do this". */
    fun otherName(code: Int): String = when (code) {
        24, 25, 164 -> "Volume"
        HOME -> "Home"
        26 -> "Power"
        in 7..16 -> "A number"
        else -> "That key"
    }

    /** What kind of key, for the log, which never says which letter. */
    fun kind(code: Int): String = if (code in LETTERS) "letter" else name(code)

    // KeyEvent's meta state flags, after normalizeMetaState.
    private const val META_SHIFT = 0x1
    private const val META_ALT = 0x2
    private const val META_SYM = 0x4
    private const val META_FUNCTION = 0x8
    private const val META_CTRL = 0x1000
    private const val META_META = 0x10000
    private const val META_CAPS_LOCK = 0x100000
    private const val META_ANY = META_SHIFT or META_ALT or META_SYM or META_FUNCTION or META_CTRL or META_META or META_CAPS_LOCK

    /**
     * Another modifier is down (or Caps lock is on) as [code] goes down, from its normalized meta state: it's a combination,
     * so the hold stays out of it. A modifier's own flag doesn't count, since its own press carries it.
     */
    fun combined(code: Int, meta: Int): Boolean {
        val own = when (code) {
            59, SHIFT -> META_SHIFT
            ALT, 58 -> META_ALT
            SYM -> META_SYM
            FN -> META_FUNCTION
            113, 114 -> META_CTRL or META_FUNCTION
            else -> 0
        }
        return (meta and META_ANY and own.inv()) != 0
    }

    /**
     * You're typing, so a hold stays the keyboard's: a field is connected, or (#8, option A) TitanKeys is the keyboard and its
     * link says its window is open, which covers exact typing in terminals and remote desktops (they report no text field).
     * The launcher's own empty search box (TitanKeys' kind "home") isn't typing, until something is typed in it.
     * Older TitanKeys without the link: only the field counts, as before.
     */
    fun typing(fieldConnected: Boolean, titanKeysSelected: Boolean, link: LightRule.Link): Boolean =
        !link.onHome && (fieldConnected || (titanKeysSelected && link.typing))
}
