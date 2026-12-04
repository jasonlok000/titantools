/**
 * What's new, shown once on the home screen after updating to a build. Keyed by version code; a build with no entry of its
 * own shows the newest entry at or below it. Add one for every build handed out.
 */
const notes: Record<number, string[]> = {
  50: [
    "Hold a key no longer types into the home screen's search while Shizuku is off. Until you start Shizuku again, a quick tap of a key with an action does nothing outside text boxes.",
  ],
  49: [
    "Hold a key is simpler: add a shortcut, then press the key you want.",
    "Hold Space, Enter, Backspace, Shift, Alt, Sym, fn, Back or Square too, not just letters.",
    "New things a key can do: key light off and on, Do Not Disturb, ringer, brightness, auto-rotate, next and previous track, volume, and panels for Wi-Fi, Bluetooth and more.",
    "Rotate the screen can turn landscape either way, go upside down too, and leave auto-rotate on.",
    "Holds stay TitanKeys' while its window is open, so exact typing in terminals works as it should.",
    "Control keyboard backlight: steadier when the room is in between, and it no longer stays off saying the screen is off while it's on.",
    "A simpler layout. Permissions says which tools need what, so you can skip what you don't use.",
    "A tool's options stay hidden until you turn it on. Phone's own is gone, since the toggle already does that.",
  ],
  42: [
    "Clearer words all through TitanTools.",
    "Keys for actions also leave number, phone and date boxes alone.",
    "Control keyboard backlight: a room right at your dark setting now counts as dark.",
  ],
  41: [
    "Hold a letter for an action, on the home screen or in apps. With Shizuku, the letter doesn't type.",
    "Every action tells you what it did, like Flashlight on or Portrait, and on and off buzz differently.",
    "Scale Toggle: pick a preset size or type your own.",
  ],
  29: [
    "Keys for actions: hold a letter to open an app or run an action.",
    "Control keyboard backlight: two new choices, In the dark while a text box is open, and While typing (or swiping). Typing now means pressing or swiping, not just a text box opening.",
    "A new version now also shows up when you open TitanTools.",
  ],
  23: [
    "Update notices: TitanTools now checks for new versions and tells you, with a link to the release page.",
    "Control keyboard backlight: brightness and dark room are in percent now. Tap one to slide it, and brightness lights the keys as you go.",
    "Control keyboard backlight: shows how bright your room is right now, and every choice says when the keys light.",
  ],
};

export function whatsNew(code: number): string[] {
  const at = Object.keys(notes).map(Number).filter(c => c <= code).sort((a, b) => b - a)[0];
  return at === undefined ? [] : notes[at];
}
