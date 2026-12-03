import { Field, Section } from "ink";
import type { IconAsset } from "ink/assets";
import {
  arrowBack, batterySaver, bedtime, bluetooth, brightnessAuto, brightnessHigh, brightnessLow, cancelPresentation, darkMode, devices,
  doNotDisturbOn, filterNone, flashlightOn, flight, globe, home, keyboard, locationOn, lock, nfc, notifications, playPause, screenLockRotation,
  screenRotation, screenshot, skipNext, skipPrevious, toggleOn, vibration, volumeDown, volumeUp, wifi, wifiTethering,
} from "ink/icons";
import { helperToolOn, installHelper, pinShortcut, set, setRemap, type Helper, type Setting, type State } from "./titantools";
import { Note } from "./note";

/** A TitanTools tool behind an action: on while a key (or its little app) uses it. */
type Tool = { key: "scale" | "rotation" | "flash" | "night" | "play" | "kill"; setting: Setting; shizuku: boolean };

const tools = {
  scale: { key: "scale", setting: "scale_on", shizuku: true },
  rotation: { key: "rotation", setting: "rotation_on", shizuku: true },
  flash: { key: "flash", setting: "flash_on", shizuku: false },
  night: { key: "night", setting: "night_on", shizuku: true },
  play: { key: "play", setting: "play_on", shizuku: false },
  kill: { key: "kill", setting: "kill_on", shizuku: true },
} satisfies Record<string, Tool>;

/**
 * Something a held key can do: the action id saved for the key (KeyRemap), its plain name and one literal line. [already]
 * says it after a key, "B already turns the flashlight on or off", where [does] alone wouldn't read right.
 */
export type Thing = { id: string; name: string; does: string; already?: string; tool?: Tool };

/** "B already ...": what a key does now, as the rest of a sentence. */
export const already = (t: Thing) => t.already ?? t.does.charAt(0).toLowerCase() + t.does.slice(1);

/** Step 1's main actions, first in its list (Open an app and the rest follow them). Each one's [tile] line is how step 1 says it. */
export const tiles: (Thing & { icon: IconAsset; tile: string; settings: boolean })[] = [
  { id: "do:flashlight", name: "Flashlight", tile: "Turn the flashlight on or off", does: "Turns the flashlight on or off",
    icon: flashlightOn, settings: false, tool: tools.flash },
  { id: "do:rotate", name: "Rotate the screen", tile: "Switch between portrait and landscape", does: "Switches between portrait and landscape",
    icon: screenRotation, settings: true, tool: tools.rotation },
  { id: "do:night", name: "Night mode", tile: "Warmer, dimmer screen for the dark", does: "Warmer, dimmer screen for the dark",
    already: "turns on Night mode", icon: bedtime, settings: true, tool: tools.night },
  { id: "do:layout", name: "Phone or tablet layout", tile: "Make everything smaller or bigger", does: "Makes everything smaller or bigger",
    icon: devices, settings: true, tool: tools.scale },
  { id: "do:playpause", name: "Play or pause", tile: "Music, podcasts and videos", does: "Plays or pauses music, podcasts and videos",
    icon: playPause, settings: false, tool: tools.play },
];

/** The rest of step 1's list, after Open an app (Widget button has a row of its own, after the first two). */
export const more: (Thing & { icon: IconAsset })[] = [
  { id: "set:keylight", name: "Key light on or off", does: "Turns the keyboard's light off, or back on", icon: keyboard },
  { id: "do:kill", name: "Close the app you're in", does: "Fully closes the app in front of you", tool: tools.kill, icon: cancelPresentation },
  { id: "set:dnd", name: "Do Not Disturb on or off", does: "Silences calls and alerts, or lets them through again", icon: doNotDisturbOn },
  { id: "set:ringer", name: "Ringer or vibrate", does: "Switches the ringer between sound and vibrate", icon: vibration },
  { id: "set:brightness_auto", name: "Auto-brightness on or off", does: "Lets the phone set the screen's brightness, or not", icon: brightnessAuto },
  { id: "set:brightness_up", name: "Brighter screen", does: "Makes the screen a little brighter", icon: brightnessHigh },
  { id: "set:brightness_down", name: "Dimmer screen", does: "Makes the screen a little dimmer", icon: brightnessLow },
  { id: "set:autorotate", name: "Auto-rotate on or off", does: "Lets the screen turn when you turn the phone, or not", icon: screenLockRotation },
  { id: "set:next", name: "Next track", does: "Skips to the next song or video", icon: skipNext },
  { id: "set:previous", name: "Previous track", does: "Goes back to the last song or video", icon: skipPrevious },
  { id: "set:volume_up", name: "Volume up", does: "Turns the sound up a step", icon: volumeUp },
  { id: "set:volume_down", name: "Volume down", does: "Turns the sound down a step", icon: volumeDown },
  { id: "set:wifi", name: "Wi-Fi", does: "Opens the Wi-Fi panel", icon: wifi },
  { id: "set:internet", name: "Internet", does: "Opens Wi-Fi, mobile data and airplane mode", icon: globe },
  { id: "set:bluetooth", name: "Bluetooth", does: "Opens Bluetooth settings", icon: bluetooth },
  { id: "set:hotspot", name: "Hotspot", does: "Opens hotspot settings", icon: wifiTethering },
  { id: "set:nfc", name: "NFC", does: "Opens the NFC panel", icon: nfc },
  { id: "set:location", name: "Location", does: "Opens location settings", icon: locationOn },
  { id: "set:airplane", name: "Airplane mode", does: "Opens airplane mode settings", icon: flight },
  { id: "set:battery_saver", name: "Battery saver", does: "Opens battery saver settings", icon: batterySaver },
  { id: "set:dark_theme", name: "Dark theme", does: "Opens dark theme settings", icon: darkMode },
  { id: "global:home", name: "Home screen", does: "Goes to the home screen", icon: home },
  { id: "global:back", name: "Go back", does: "Goes back, like the Back key", icon: arrowBack },
  { id: "global:recents", name: "Recent apps", does: "Shows the apps you used last", icon: filterNone },
  { id: "global:notifications", name: "Notifications", does: "Pulls down your notifications", icon: notifications },
  { id: "global:quick", name: "Quick settings", does: "Pulls down the quick settings", icon: toggleOn },
  { id: "global:lock", name: "Lock the phone", does: "Turns the screen off and locks the phone", icon: lock },
  { id: "global:screenshot", name: "Screenshot", does: "Takes a picture of the screen", icon: screenshot },
];

/** What any saved action is, in plain words: one of step 1's actions, an app or a widget button. */
export function thing(s: State, id: string): Thing {
  const known = [...tiles, ...more].find(t => t.id === id);
  if (known) return known;
  if (id.startsWith("app:")) {
    const label = s.remap.keys.find(k => k.hold?.id === id)?.hold?.label ?? "Open an app";
    return { id, name: label, does: "Opens an app you chose", already: label.replace(/^Open /, "opens ") };
  }
  if (id.startsWith("widget:")) {
    const widget = s.widgets.find(w => `widget:${w.slot}` === id);
    return { id, name: widget?.name ?? `Widget button ${id.slice(7)}`, does: "Presses a button on a widget" };
  }
  return { id, name: id, does: "" };
}

/** Longest title line that stays clear of the header's ← (about 16 characters at the title size; 20 reach the arrow). */
const TITLE_LINE = 16;

/** [words] filled into lines of at most [width] characters (a longer word gets a line of its own). */
function fill(words: string[], width: number): string[] {
  const lines: string[] = [];
  for (const word of words) {
    const last = lines[lines.length - 1];
    if (last !== undefined && last.length + 1 + word.length <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/**
 * A long title broken into even lines, so it doesn't run up against the ← at the top right (Ink's large header wraps right
 * to the arrow's edge). A title that fits on one line stays as it is; a word longer than a line is left to Ink.
 */
export function roomyTitle(title: string): string {
  const words = title.split(" ").filter(Boolean);
  if (title.length <= TITLE_LINE + 2 || words.length < 2) return title;
  const count = fill(words, TITLE_LINE).length;
  for (let width = Math.max(...words.map(w => w.length)); width < TITLE_LINE; width++) {
    const lines = fill(words, width);
    if (lines.length <= count) return lines.join("\n");
  }
  return fill(words, TITLE_LINE).join("\n");
}

/** The little TT app that starts this action from apps that open apps (the side button's Shortcut keys), if it has one. Open an
 * app has none. */
export function helperFor(s: State, id: string): Helper | undefined {
  if (id.startsWith("widget:")) return s.helpers.find(h => h.tool === "widget" && `widget:${h.slot}` === id);
  const tool = thing(s, id).tool;
  return tool ? s.helpers.find(h => h.tool === tool.key) : undefined;
}

/** A home screen shortcut for this action, if it can have one: TitanTools' own actions, the phone's and widget buttons. */
function pinFor(s: State, id: string, name: string): (() => Promise<unknown>) | undefined {
  if (id.startsWith("do:")) return () => pinShortcut(id.slice(3), name);
  if (id.startsWith("set:")) return () => pinShortcut(id, name);
  const widget = id.startsWith("widget:") ? s.widgets.find(w => `widget:${w.slot}` === id) : undefined;
  return widget ? () => pinShortcut("widget", name, widget.id) : undefined;
}

/** Turns on the tool behind [id], if it has one and it's off, so its key or little app can run it. */
export async function toolOn(s: State, id: string) {
  const tool = thing(s, id).tool;
  if (tool && !s[tool.key].on) await set(tool.setting, true);
}

/**
 * Saves key [code] for [id] (step 2). [from] is the key it moves from ("Change key"), or 0. The action's tool comes on, and
 * the first shortcut turns Hold a key on. A key holds one action: whatever it did before is replaced.
 */
export async function saveShortcut(s: State, code: number, id: string, from: number) {
  await toolOn(s, id);
  if (from && from !== code) await setRemap(from, "");
  await setRemap(code, id);
  if (!s.remap.on) await set("remap_on", true);
}

/**
 * Removes key [code]'s shortcut. When no other key does that action and its little TT app isn't installed, its tool goes
 * off too, which puts the phone's own rotation, Night Light and the like back.
 */
export async function removeShortcut(s: State, code: number) {
  const id = s.remap.keys.find(k => k.code === code)?.hold?.id;
  await setRemap(code, "");
  if (!id) return;
  const tool = thing(s, id).tool;
  const stillUsed = s.remap.keys.some(k => k.code !== code && k.hold?.id === id) || helperFor(s, id)?.installed;
  if (tool && !stillUsed && s[tool.key].on) await set(tool.setting, false);
}

/** The "Needs Shizuku" or "Needs Accessibility" row: a tool that can't run yet, linking to Permissions. */
export function Needs({ what }: { what: "Shizuku" | "Accessibility" }) {
  return <Field label={`Needs ${what}`} href="/permissions">Set up</Field>;
}

/** A shortcut's page: its little TT app for the side button and apps that open apps, and a home screen shortcut. */
export function AlsoStart({ s, id, name }: { s: State; id: string; name: string }) {
  const helper = helperFor(s, id);
  const shown = helper && helperToolOn(s, helper) ? helper : undefined;
  const pin = pinFor(s, id, name);
  if (!shown && !pin) return null;
  return <Section title="Also start it from the side button or home screen">
    {shown && <Field label={`Add the app "${shown.label}"`} onPress={() => void installHelper(shown.packageName)}>{""}</Field>}
    {shown && <Note>A little app for apps that open apps: the phone's Shortcut keys (where the side button is set), Key Mapper and the like. Android asks first. Adding it again brings it up to date.</Note>}
    {pin && <Field label="Add a shortcut to the home screen" onPress={() => void pin()}>{""}</Field>}
  </Section>;
}
