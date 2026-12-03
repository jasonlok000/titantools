# TitanTools

Small tools for the Unihertz Titan 2 Elite, in one app. Turn on the ones you want.

- **Control keyboard backlight**: lights the keys when it's dark, or only while you type. With TitanKeys as your keyboard, it knows when you're typing or swiping.
- **Hold Symbols**: hold a letter to type the symbol printed on it. It steps aside while TitanKeys is your keyboard, which does holds itself.
- **Actions**: Switch layout (phone layout at 300 DPI or tablet layout, also from a long press of the side button), Rotate, Flashlight, Night mode, Play/Pause, Kill app and widget buttons. Each action's page says how to start it: a key to hold, its little TT app for apps that open apps (the phone's Shortcut keys, Key Mapper and the like), or a home screen shortcut. Each little app shows up once you turn its action on.
- **Hold a key**, on the Actions screen: hold a key (a letter, Space, Enter, Backspace, Shift, Alt, Sym, fn, Back or the square button) while you're not typing, to open an app or run an action: TitanTools' actions, the keyboard light off and on, Do Not Disturb, ringer, brightness, auto-rotate, media and volume, or a panel for Wi-Fi, Bluetooth and the rest. Each action shows the key that starts it. With Shizuku, a quick press still types as usual. Without Shizuku, a held key's first press still goes through before its action runs.

It takes the place of NightKeys, Scale Toggle and Titan Hold Symbols. If you have those, TitanTools offers to remove them.

Control keyboard backlight, Hold Symbols, Switch layout, Rotate, Night mode and Kill app work through [Shizuku](https://shizuku.rikka.app/), and the app's Permissions screen walks you through it in three steps. Flashlight, Play/Pause, widget buttons and holding keys work without it. Hold Symbols and holding keys also need TitanTools turned on in Accessibility, to see the keys.

## Download

Get the latest APK from [releases](https://github.com/jasonlok000/titantools/releases/latest). TitanTools tells you when a new version is out.

## How the keyboard light works

While it's on, TitanTools runs the phone's own key light settings (`keyboard_led_brightness` = its level or 0, `keyboard_brightness_timeout` = -1), so key presses keep that level, and it writes the light directly at each change (`service call agui_functional_service 7 s16 <level>`). The phone's own values are saved first and go back when you turn it off.

## The link with TitanKeys

TitanKeys sends an explicit broadcast to `com.everyonesniche.titantools`: action `com.everyonesniche.titantools.action.TYPING`, boolean extra `typing`, long extra `at` (System.currentTimeMillis()), and string extra `kind`, with `sendBroadcast(intent, LINK)`. `kind` says what the message is about: `field` (a text box opened), `typing` (a key, a swipe or a touchpad touch) or `home` (the home launcher's own empty search box, which doesn't count as typing). Older TitanKeys sends no `kind`. Both apps declare and use the signature permission `com.everyonesniche.titantools.permission.LINK`. A message in the last 10 minutes means the link is alive. The light then follows Keyboard light's settings (the keys stay lit 5 seconds after you stop typing, unless you change Stay lit after), and hold-a-key actions don't fire while you type, or while TitanKeys' window is open (exact typing in terminals included).

## Build

In WSL (atlas-build, as dev): `bash /mnt/x/TitanTools/tools/build.sh [check|release]`. It builds in `~/build/titantools` with TitanKeys' patched Ink and the NightKeys signing key. `bash tests/logic/run.sh` runs the logic checks on the JVM.
