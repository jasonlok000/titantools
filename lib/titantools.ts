import { resource, setRouteParents } from "ink";
import { callNative, onNativeMessage } from "ink/native";
import { refreshLoop } from "./refresh";

export type LightActivity = "screen" | "field" | "typing";
export type LightPreset = "night_typing" | "dark_field" | "typing" | "always_dark" | "custom";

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
    /** Typing goes by the firmware's key presses (no TitanKeys link), so there's no 0-second stay. */
    keyPresses: boolean;
    /** The light sensor's reading now, while the light runs and the screen is on; else null. */
    roomLux: number | null;
  };
  scale: { on: boolean; phoneDpi: number; tabletDpi: number };
  hold: { on: boolean; status: string; accessibility: boolean; millis: number; vibrate: boolean; passwords: boolean };
  /** Rotate's options: which way landscape turns (1 left, 3 right), upside-down portrait too, turn off auto-rotate. */
  rotation: { on: boolean; landscape: 1 | 3; upsideDown: boolean; lock: boolean };
  flash: { on: boolean };
  play: { on: boolean };
  kill: { on: boolean };
  /** Widget buttons: each a name, the widget's app, the picked button, its helper app slot (0 for none), and whether its widget is still there. */
  widgets: WidgetButton[];
  /** A widget button just added, whose page opens next (#11), or null. */
  widgetAdded: string | null;
  /** Hold a key's "Open an app": the app just picked ("app:<package>"), for step 2, or null. */
  appPicked: string | null;
  /** The helper apps, for apps that launch apps (Shortcut keys, Key Mapper): each with its tool, and installed or not. */
  helpers: Helper[];
  night: { on: boolean; extraDim: boolean; dimLevel: number; darkTheme: boolean };
  oldApps: { packageName: string; name: string; tool: "light" | "scale" | "hold"; running: boolean }[];
  titanKeys: { installed: boolean; selected: boolean };
  /** Update checks: on or off, a newer version found (or null), and the version code to show what's new for once (0 for none). */
  updates: { on: boolean; available: string | null; whatsNew: number };
  /** Hold a key: on or off, the hold time, every key with its action, Accessibility and Shizuku. */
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
  | "hold_millis" | "phone_dpi" | "tablet_dpi" | "updates_on" | "remap_on" | "remap_hold_millis"
  | "rotate_landscape" | "rotate_upside_down" | "rotate_lock";

/** The pages setup and the cards open. */
export type Page =
  | "shizukuStore" | "shizukuApp" | "developerOptions" | "aboutPhone" | "accessibility" | "appInfo" | "shortcutKeys"
  | "titanKeysPage" | "titanKeysApp" | "dndAccess" | "writeSettings";

const native = (operation: string, payload: object = {}) => callNative("titantools", operation, payload);

export const state = resource({
  key: () => ["titantools"],
  load: async (): Promise<State> => JSON.parse(await native("state")),
})();

// Hold a key's list sits right under Home: saving a key from step 2 goes back to it, with the steps closed behind it.
setRouteParents(path => path === "/keys" ? "/" : undefined);

/** Reads the state again, and once more after a load that was already running, so no change is lost (lib/refresh.ts). */
export const refreshState = refreshLoop(() => state.refresh(), () => {
  const now = state.getSnapshot();
  return now.status === "loading" || (now.status === "ready" && now.refreshing);
});

// Shizuku coming or going, a tool's status changing, the window coming back: read it all again.
onNativeMessage("titantools-state", () => void refreshState());

export async function set(key: Setting, value: boolean | number | string) {
  await native("set", { key, value });
  await refreshState();
}

export const open = (target: Page) => native("open", { target });
/** Asks the home screen to add a shortcut for an action ("rotate", "set:dnd", or "widget" with a widget button's [entry]). */
export const pinShortcut = (action: string, label: string, entry?: string) => native("pinShortcut", { action, label, entry: entry ?? "" });
/** The native pop-up with a slider: brightness, or the dark room level. */
export const openSlider = (kind: "level" | "dark" | "dim") => native("lightSlider", { kind });
/** Sets key [code]'s hold action, or clears it with "". */
export const setRemap = (code: number, action: string) => then(native("remapSet", { key: code, action }));
/** Opens the app list (step 1's "Open an app", or a shortcut's "Change app" with [change]); the pick comes back as State.appPicked. */
export const pickApp = (change = false) => native("pickApp", { change });
/** The picked app was taken to step 2. */
export const appPickedSeen = () => then(native("appPickedSeen"));

/** Step 2's key capture: "on", "off" (Accessibility isn't running) or "waiting" (TitanTools isn't in front). */
export type Capture = "on" | "off" | "waiting";
/** Starts or renews step 2's capture of the next key press. It runs out by itself 30 seconds after the last call. */
export const captureStart = async (): Promise<Capture> => JSON.parse(await native("captureStart"));
export const captureStop = () => native("captureStop");
/** The key step 2 caught: its saved code, usable or not ("side" for the side button), and its name. */
export type Pressed = { code: number; kind: "usable" | "side" | "other"; name: string };
/** Listens for step 2's key; one listener at a time. Returns the way to stop listening. */
export const onKeyPressed = (listener: (key: Pressed) => void) =>
  onNativeMessage("titantools-key", message => listener(message as unknown as Pressed));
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
  always_dark: "In the dark", custom: "Custom",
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

/**
 * How many permissions a tool that is on still waits for (#13): Accessibility for Hold Symbols (unless TitanKeys does holds)
 * or Hold a key, and Shizuku for any Shizuku tool. Do Not Disturb and system settings are asked for when used.
 */
export function permissionsToDo(s: State): number {
  const holds = s.hold.on && !s.titanKeys.selected;
  const accessibility = (holds || s.remap.on) && !s.hold.accessibility;
  const shizuku = (s.light.on || holds || s.scale.on || s.rotation.on || s.night.on || s.kill.on) && !ready(s);
  return Number(accessibility) + Number(shizuku);
}

export type RemapAction = { id: string; label: string } | null;
/** A key that can hold an action: its code, its full name, its name on the key cap ("fn", "Square"), and its action. */
export type RemapKey = { code: number; name: string; cap: string; hold: RemapAction };

export type WidgetButton = { id: string; name: string; app: string; button: string; slot: number; ok: boolean };

async function then<T>(work: Promise<T>) {
  await work;
  await refreshState();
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
