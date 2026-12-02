package com.everyonesniche.titantools.hold

import com.everyonesniche.titantools.light.LightRule

/**
 * Keys for actions' pure rules, so the checks can run them: which keys can hold an action, their names, and when a hold
 * belongs to the keyboard instead. Key codes are Android's KeyEvent codes, written out so this needs no phone.
 */
object RemapRule {
    const val BACK = 4
    const val SPACE = 62
    const val ENTER = 66
    const val BACKSPACE = 67

    val LETTERS = (29..54).toList()
    val NUMBERS = (7..16).toList()
    /** Punctuation keys, by code: , . ` - = [ ] \ ; ' / @ * # + */
    val PUNCTUATION = linkedMapOf(55 to ",", 56 to ".", 68 to "`", 69 to "-", 70 to "=", 71 to "[", 72 to "]", 73 to "\\",
        74 to ";", 75 to "'", 76 to "/", 77 to "@", 17 to "*", 18 to "#", 81 to "+")

    /**
     * Every key that can hold an action (#9): keys that type something or edit text, and Back. Never Shift, Alt, Sym, fn, Ctrl,
     * Meta, Caps lock or the programmable key: they change what other keys do, so a hold on them can't be taken.
     */
    val KEYS: List<Int> = LETTERS + NUMBERS + listOf(SPACE, ENTER, BACKSPACE) + PUNCTUATION.keys + BACK

    /** The keys every Titan 2 Elite has; numbers and punctuation show only where the keyboard has them (KeyRemap.available). */
    val ALWAYS: Set<Int> = (LETTERS + listOf(SPACE, ENTER, BACKSPACE, BACK)).toSet()

    /** Function and modifier keys, for the checks: Alt, Shift, Sym, Ctrl, Meta, Caps lock, fn, Num lock. */
    val NEVER = setOf(57, 58, 59, 60, 63, 113, 114, 117, 118, 115, 119, 143)

    fun name(code: Int): String = when (code) {
        BACK -> "Back"
        SPACE -> "Space"
        ENTER -> "Enter"
        BACKSPACE -> "Backspace"
        in LETTERS -> ('A' + (code - LETTERS.first())).toString()
        in NUMBERS -> ('0' + (code - NUMBERS.first())).toString()
        else -> PUNCTUATION[code] ?: "Key $code"
    }

    /** What kind of key, for the log, which never says which letter or number. */
    fun kind(code: Int): String = when (code) {
        BACK, SPACE, ENTER, BACKSPACE -> name(code)
        in LETTERS -> "letter"
        else -> "character"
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
