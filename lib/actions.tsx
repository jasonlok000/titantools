import { Field, Section, SettingsChoices } from "ink";
import { helperToolOn, installHelper, pinShortcut, ready, setRemap, type Helper, type Setting, type State } from "./titantools";
import { Note } from "./note";

/** One action of the Actions screen (#13): its id (as TriggerActivity and the helper apps name it), name, switch and tool. */
export type Action = {
  id: "layout" | "rotate" | "flashlight" | "night" | "playpause" | "kill";
  name: string;
  setting: Setting;
  tool: "scale" | "rotation" | "flash" | "night" | "play" | "kill";
  /** It works through Shizuku. */
  shizuku: boolean;
};

export const actions: Action[] = [
  { id: "layout", name: "Switch layout", setting: "scale_on", tool: "scale", shizuku: true },
  { id: "rotate", name: "Rotate", setting: "rotation_on", tool: "rotation", shizuku: true },
  { id: "flashlight", name: "Flashlight", setting: "flash_on", tool: "flash", shizuku: false },
  { id: "night", name: "Night mode", setting: "night_on", tool: "night", shizuku: true },
  { id: "playpause", name: "Play/Pause", setting: "play_on", tool: "play", shizuku: false },
  { id: "kill", name: "Kill app", setting: "kill_on", tool: "kill", shizuku: true },
];

/** What an action's row says: Off, Needs Shizuku, or its own status. */
export function actionStatus(s: State, a: Action): string {
  if (!s[a.tool].on) return "Off";
  if (a.shizuku && !ready(s)) return "Needs Shizuku";
  switch (a.id) {
    case "layout": return "On";
    case "rotate": return s.rotation.status;
    case "flashlight": return s.flash.lit ? "Light on" : "Light off";
    case "night": return s.night.active ? "On now" : "Ready";
    case "playpause": return "Ready";
    case "kill": return "Ready";
  }
}

/** The "Needs Shizuku" or "Needs Accessibility" row: a tool that can't run yet, linking to Permissions. */
export function Needs({ what }: { what: "Shizuku" | "Accessibility" }) {
  return <Field label={`Needs ${what}`} href="/permissions">Set up</Field>;
}

/**
 * "Start it with" (#13): the key to hold for it, picked right here (Actions' Hold a key), its little TT app for apps that open
 * apps, and an Android shortcut on the home screen.
 */
export function StartWith({ s, hold, helper, shortcut, on }: {
  s: State;
  /** The key action id, such as "do:rotate" or "widget:2"; null while it can't have one yet. */
  hold: string | null;
  helper: Helper | undefined;
  shortcut: { action: string; label: string; entry?: string };
  /** The action is on: its little app shows only then (#2). */
  on: boolean;
}) {
  const holding = hold ? s.remap.keys.filter(k => k.hold?.id === hold) : [];
  const current = holding[0]?.code ?? 0;
  const pick = async (value: string) => {
    const code = Number(value);
    for (const k of holding) if (k.code !== code) await setRemap(k.code, "");
    if (code && hold) await setRemap(code, hold);
  };
  const options = [{ value: "0", label: "No key" }, ...s.remap.keys.map(k => ({
    value: String(k.code),
    label: k.hold && k.hold.id !== hold ? `${k.name} (now: ${k.hold.label})` : k.name,
  }))];
  return <>
    <Section title="Start it with a key">
      {hold === null
        ? <Note>Put it in a slot first, then pick a key to hold for it.</Note>
        : <>
          <SettingsChoices value={String(current)} options={options} onChange={value => void pick(value)} />
          <Note>Hold this key while you're not typing. A key that did something else does this instead.</Note>
          {!s.remap.on && <Field label="Holding keys is off" href="/actions">Turn on</Field>}
          {s.remap.on && !s.remap.service && <Needs what="Accessibility" />}
        </>}
    </Section>
    <Section title="Start it from another app">
      {helper && (on && helperToolOn(s, helper)
        ? <Field label={helper.label} onPress={helper.installed ? undefined : () => void installHelper(helper.packageName)}>
          {helper.installed ? "Installed" : "Install"}</Field>
        : <Note>Turn it on, and its little TT app shows up here.</Note>)}
      {helper && <Note>The little app is for apps that open apps: the phone's Shortcut keys, Key Mapper and the like. Android asks once.</Note>}
      <Field label="Add a shortcut to the home screen" onPress={() => void pinShortcut(shortcut.action, shortcut.label, shortcut.entry)}>{""}</Field>
    </Section>
  </>;
}
