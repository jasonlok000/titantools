package com.everyonesniche.titantools.quick

import java.text.Normalizer

/** The app list's A to Z: which letter header an app sits under, and the order. Pure, so the checks can run it. */
object AppLetters {
    /** The letter header an app sits under: its first letter (É under E), or # for a number, a symbol, or any other script. */
    fun letterOf(label: String): String = Normalizer.normalize(label.trim().take(1), Normalizer.Form.NFD)
        .firstOrNull()?.uppercaseChar()?.takeIf { it in 'A'..'Z' }?.toString() ?: "#"

    /**
     * [items] A to Z by [label], with every # app (1VALET, 淘宝, …) together at the end under one header, so # shows once.
     * Plain sorting would put digits before A and other scripts after Z: two # groups.
     */
    fun <T> sorted(items: List<T>, label: (T) -> String): List<T> =
        items.sortedWith(compareBy<T> { letterOf(label(it)) == "#" }.thenBy { label(it).lowercase() })
}
