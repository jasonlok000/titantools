import { resource } from "ink";
import { callNative, onNativeMessage } from "ink/native";

export type LightActivity = "screen" | "field" | "typing";
export type LightPreset = "night_typing" | "dark_field" | "typing" | "always_dark" | "phone" | "custom";

export type State = {
  version: string;
  shizuku: { installed: boolean; running: boolean; allowed: boolean; everAllowed: boolean };
  light: {
    on: boolean; status: string; follows: boolean;
    /** The exact level, 1 to 255, and the choice nearest to it. They differ for a level adopted from the phone's own settings. */
    level: number; levelChoice: number; darkLux: number;
    /** "Light the keys when [darkness] and [activity]": the preset, the darkness choices (any of), the activity. */
    preset: LightPreset; activity: LightActivity;
    darkRoom: boolean; nightHours: boolean; darkTheme: boolean; anyTime: boolean;
    /** Night hours, in minutes from midnight. */
    nightFrom: number; nightTo: number;
    staySeconds: number;
    /** Only while typing in Night mode. */
    nightTyping: boolean;
    /** TitanKeys is the keyboard; Typing falls back to the firmware's key presses (no 0-second stay then). */
    titanKeysKeyboard: boolean; keyPresses: boolean;
    /** TitanKeys has sent a typing message, and sent one in the last 10 minutes. */
    linkSeen: boolean; linkAlive: boolean;
    /** The light sensor's reading now, while the light runs and the screen is on; else null. */
    roomLux: number | null;
  };
  scale: { on: boolean; status: string; phoneDpi: number; tabletDpi: number };
  hold: { on: boolean; status: string; accessibility: boolean; millis: number; vibrate: boolean; passwords: boolean };
  rotation: { on: boolean; status: string };
  flash: { on: boolean; lit: boolean };
  play: { on: boolean };
  kill: { on: boolean };
  /** Widget buttons: each a name, the widget's app, the picked button, its helper app slot (0 for none), and whether its widget is still there. */
  widgets: WidgetButton[];
  /** A widget button just added, whose page opens next (#11), or null. */
  widgetAdded: string | null;
  /** The helper apps, for apps that launch apps (Shortcut keys, Key Mapper): each with its tool, and installed or not. */
  helpers: Helper[];
  night: { on: boolean; active: boolean; extraDim: boolean; dimLevel: number; darkTheme: boolean };
  oldApps: { packageName: string; name: string; tool: "light" | "scale" | "hold"; running: boolean }[];
  titanKeys: { installed: boolean; selected: boolean };
  /** Update checks: on or off, a newer version found (or null), and the version code to show what's new for once (0 for none). */
  updates: { on: boolean; available: string | null; whatsNew: number };
  /** Keys for actions: on or off, the hold time, every key with its hold and double press actions, Accessibility and Shizuku. */
  remap: { on: boolean; holdMillis: number; keys: RemapKey[]; service: boolean; shizuku: boolean };
  /** Do Not Disturb access and Modify system settings, which some phone actions ask for (#13). */
  permissions: { dnd: boolean; writeSettings: boolean };
};

/** The settings the screens can change, by their native names (Prefs.kt). */
export type Setting =
  | "light_on" | "scale_on" | "hold_on" | "rotation_on" | "flash_on" | "night_on" | "play_on" | "kill_on" | "hold_vibrate" | "hold_passwords"
  | "light_level" | "light_dark_lux" | "light_stay_seconds" | "light_preset" | "light_activity"
  | "light_dark_room" | "light_night_hours" | "light_dark_theme" | "light_any_time" | "light_night_from" | "light_night_to" | "light_night_typing"
  | "night_extra_dim" | "night_dim_level" | "night_dark_theme"
  | "hold_millis" | "phone_dpi" | "tablet_dpi" | "updates_on" | "remap_on" | "remap_hold_millis";

/** The pages setup and the cards open. */
export type Page =
  | "shizukuStore" | "shizukuApp" | "developerOptions" | "aboutPhone" | "accessibility" | "appInfo" | "shortcutKeys"
  | "titanKeysPage" | "titanKeysApp" | "scaleNow" | "dndAccess" | "writeSettings";

const native = (operation: string, payload: object = {}) => callNative("titantools", operation, payload);

export const state = resource({
  key: () => ["titantools"],
  load: async (): Promise<State> => JSON.parse(await native("state")),
})();

// Shizuku coming or going, a tool's status changing, the window coming back: read it all again.
onNativeMessage("titantools-state", () => void state.refresh());

export async function set(key: Setting, value: boolean | number | string) {
  await native("set", { key, value });
  await state.refresh();
}

export const open = (target: Page) => native("open", { target });
/** Asks the home screen to add a shortcut for an action ("rotate", "set:dnd", or "widget" with a widget button's [entry]). */
export const pinShortcut = (action: string, label: string, entry?: string) => native("pinShortcut", { action, label, entry: entry ?? "" });
/** The native pop-up with a slider: brightness, or the dark room level. */
export const openSlider = (kind: "level" | "dark" | "dim") => native("lightSlider", { kind });
/** Sets key [code]'s hold action, or clears it with "". */
export const setRemap = (code: number, action: string) => then(native("remapSet", { key: code, action }));
/** Every launchable app, for a hold to open. */
export const listApps = async (): Promise<{ id: string; label: string }[]> => JSON.parse(await native("apps"));
/** Opens the newer release's page. */
export const openUpdate = () => native("openUpdate");
/** What's new was read: it isn't shown again until the next update. */
export const seenWhatsNew = () => then(native("seenWhatsNew"));
export const requestShizuku = () => native("requestShizuku");
export const uninstall = (packageName: string) => native("uninstall", { packageName });

/** Every step of setup is done: Shizuku installed, running, and TitanTools allowed in it. */
export const ready = (s: State) => s.shizuku.installed && s.shizuku.running && s.shizuku.allowed;

/** After a restart Shizuku stops: it was allowed before and is installed, but isn't running now. */
export const shizukuStopped = (s: State) => s.shizuku.installed && s.shizuku.everAllowed && !s.shizuku.running;

const presetNames: Record<LightPreset, string> = {
  night_typing: "In the dark, while typing (or swiping)", dark_field: "In the dark, while a text box is open", typing: "While typing (or swiping)",
  always_dark: "In the dark", phone: "Phone's own", custom: "Custom",
};
export const presetName = (preset: LightPreset) => presetNames[preset];

/** Brightness in percent of the firmware's 255; the keys stay dark below level 11 (4%). */
export const levelPercent = (level: number) => Math.round(level / 2.55);

/** The dark-room threshold in percent of a log scale from 0.5 to 200 lux, so the dim end has room. */
const LUX_MIN = 0.5;
const LUX_SPAN = Math.log(200 / LUX_MIN);
export const luxPercent = (lux: number) => Math.min(100, Math.max(0, Math.round(Math.log(Math.max(lux, LUX_MIN) / LUX_MIN) / LUX_SPAN * 100)));

/** A time of day from minutes after midnight, as 20:00. */
export const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** The light's activity after its preset: what the keys light for. Null for the phone's own settings. */
const presetActivity: Record<LightPreset, LightActivity | null> = {
  night_typing: "typing", typing: "typing", dark_field: "field", always_dark: "screen", phone: null, custom: null,
};

/** A connected feature: working ("ok"), its first reason why not ("why"), or not out yet ("soon"). */
export type CheckItem = { label: string; ok: boolean; why: string };

/**
 * The TitanKeys card (#14, owner's correction 2026-12-02): the features TitanTools and TitanKeys do together, not setup
 * steps. Each is ✓ when working on this phone, or shows its first reason why not, in this order: TitanKeys not installed,
 * not the keyboard, the tool's own setting, no link from TitanKeys yet. The last row is a feature still to come.
 */
export function titanKeysChecklist(s: State): CheckItem[] {
  const { installed, selected } = s.titanKeys;
  const base = !installed ? "TitanKeys isn't installed" : !selected ? "TitanKeys isn't your keyboard" : null;
  const noLink = s.light.linkAlive ? null : s.light.linkSeen ? "Type something to link up again" : "Type something to link up";
  const lightFor = s.light.preset === "custom" ? s.light.activity : presetActivity[s.light.preset];
  const item = (label: string, why: string | null): CheckItem => ({ label, ok: why === null, why: why ?? "" });
  return [
    item("The key light follows your typing in TitanKeys", base
      ?? (!s.light.on ? "Keyboard light is off"
        : s.light.preset === "phone" ? "Set to Phone's own"
        : lightFor === "screen" ? "Set to light whenever the screen is on"
        : noLink)),
    item("Keys for actions stay out of your way while you type in TitanKeys, exact typing too", base
      ?? (!s.remap.on ? "Keys for actions is off" : !s.remap.service ? "Turn it on in Accessibility" : noLink)),
    item("Hold Symbols hands holds to TitanKeys", base ?? (!s.hold.on ? "Hold Symbols is off" : null)),
    { label: "Enter to send in stubborn apps like Reddit (TitanKeys 3.1)", ok: false, why: "Coming soon" },
  ];
}

/**
 * How many permissions a tool that is on still waits for (#13): Accessibility for Hold Symbols (unless TitanKeys does holds)
 * or Keys for actions, and Shizuku for any Shizuku tool. Do Not Disturb and system settings are asked for when used.
 */
export function permissionsToDo(s: State): number {
  const holds = s.hold.on && !s.titanKeys.selected;
  const accessibility = (holds || s.remap.on) && !s.hold.accessibility;
  const shizuku = (s.light.on || holds || s.scale.on || s.rotation.on || s.night.on || s.kill.on) && !ready(s);
  return Number(accessibility) + Number(shizuku);
}

/** How many of the Shortcuts are on, for the home card. */
export const shortcutsOn = (s: State) => [s.scale.on, s.rotation.on, s.flash.on, s.night.on, s.play.on, s.kill.on].filter(Boolean).length + s.widgets.length;

export type RemapAction = { id: string; label: string } | null;
export type RemapKey = { code: number; name: string; hold: RemapAction };

export type WidgetButton = { id: string; name: string; app: string; button: string; slot: number; ok: boolean };

async function then<T>(work: Promise<T>) {
  await work;
  await state.refresh();
}
/** A helper app: [tool] is the Shortcuts tool it runs, and [slot] the widget slot for "widget". */
export type Helper = {
  packageName: string; label: string; installed: boolean;
  tool: "scale" | "rotation" | "flash" | "night" | "play" | "kill" | "widget"; slot: number;
};

/** Whether a helper app's tool is on (a widget slot counts once a widget button sits in it). */
export const helperToolOn = (s: State, h: Helper) => h.tool === "widget" ? s.widgets.some(w => w.slot === h.slot) : s[h.tool].on;

/** Installs a helper app from TitanTools' own copy. Android asks first. */
export const installHelper = (packageName: string) => native("installHelper", { packageName });
/** The new widget button's page was opened: it isn't opened again. */
export const widgetAddedSeen = () => then(native("widgetAddedSeen"));
/** Opens the widget button setup: a new one without [id], else pick another button of that one. */
export const pickWidget = (id?: string) => native("widgetPick", { id: id ?? "" });
export const setWidgetSlot = (id: string, slot: number) => then(native("widgetSlot", { id, slot }));
export const renameWidget = (id: string, name: string) => then(native("widgetName", { id, name }));
export const removeWidget = (id: string) => then(native("widgetRemove", { id }));
/** Finds the button without pressing it ([dry]), or presses it. */
export const testWidget = (id: string, dry: boolean) => native("widgetTest", { id, dry });
