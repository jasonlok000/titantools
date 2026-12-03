# TitanTools

Small tools for the Unihertz Titan 2 Elite, in one app. Turn on the ones you want.

- **Control keyboard backlight**: lights the keys when it's dark, or only while you type. With TitanKeys as your keyboard, it knows when you're typing or swiping.
- **Hold Symbols**: hold a letter to type the symbol printed on it. It steps aside while TitanKeys is your keyboard, which does holds itself.
- **Hold a key**: hold a key (a letter, Space, Enter, Backspace, Shift, Alt, Sym, fn, Back or Square) for a second while you're not typing, to do something: the flashlight, rotate the screen, Night mode, phone or tablet layout, play or pause, open an app, the key light, close the app you're in, a widget button, Do Not Disturb, ringer, brightness, volume, a panel for Wi-Fi, Bluetooth and the rest, and more. Turn it on or off on the home screen. Add a shortcut in two steps: pick what it does, then press the key you want and confirm. Step 2 also offers its little TT app (for the side button, set in the phone's Shortcut keys, Key Mapper and the like), and each shortcut's page offers that and a home screen shortcut. With Shizuku, a quick press still types as usual. Without Shizuku, a held key's first press still goes through before its shortcut runs.

It takes the place of NightKeys, Scale Toggle and Titan Hold Symbols. If you have those, TitanTools offers to remove them.

Control keyboard backlight, Hold Symbols, Phone or tablet layout, Rotate the screen, Night mode and Close the app you're in work through [Shizuku](https://shizuku.rikka.app/), and the app's Permissions screen walks you through it in three steps. Flashlight, Play or pause, widget buttons and Hold a key work without it. Hold Symbols and Hold a key also need TitanTools turned on in Accessibility, to see the keys.

## Download

Get the latest APK from [releases](https://github.com/jasonlok000/titantools/releases/latest). TitanTools tells you when a new version is out.

## How the keyboard light works

While it's on, TitanTools runs the phone's own key light settings (`keyboard_led_brightness` = its level or 0, `keyboard_brightness_timeout` = -1), so key presses keep that level, and it writes the light directly at each change (`service call agui_functional_service 7 s16 <level>`). The phone's own values are saved first and go back when you turn it off.

## The link with TitanKeys

TitanKeys sends an explicit broadcast to `com.everyonesniche.titantools`: action `com.everyonesniche.titantools.action.TYPING`, boolean extra `typing`, long extra `at` (System.currentTimeMillis()), and string extra `kind`, with `sendBroadcast(intent, LINK)`. `kind` says what the message is about: `field` (a text box opened), `typing` (a key, a swipe or a touchpad touch) or `home` (the home launcher's own empty search box, which doesn't count as typing). Older TitanKeys sends no `kind`. Both apps declare and use the signature permission `com.everyonesniche.titantools.permission.LINK`. A message in the last 10 minutes means the link is alive. The light then follows Keyboard light's settings (the keys stay lit 5 seconds after you stop typing, unless you change Stay lit after), and Hold a key's shortcuts don't run while you type, or while TitanKeys' window is open (exact typing in terminals included).

## Build

In WSL (atlas-build, as dev): `bash /mnt/x/TitanTools/tools/build.sh [check|release]`. It builds in `~/build/titantools` with TitanKeys' patched Ink and the NightKeys signing key. `bash tests/logic/run.sh` runs the logic checks on the JVM.
