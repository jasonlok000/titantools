import { useEffect, useState } from "react";
import { Screen, Section, SettingsChoices, back, useRouteParams, useSnapshot } from "ink";
import { listApps, setRemap, state } from "../../lib/titantools";
import { Note } from "../../lib/note";

/** TitanTools' own actions, by the ids KeyRemap.kt runs. */
const tools = [
  { value: "", label: "Nothing" },
  { value: "do:flashlight", label: "Flashlight" },
  { value: "do:playpause", label: "Play/Pause" },
  { value: "do:night", label: "Night mode" },
  { value: "do:rotate", label: "Rotate" },
  { value: "do:layout", label: "Switch layout" },
  { value: "do:kill", label: "Kill app" },
  { value: "set:keylight", label: "Keyboard light off/on" },
];

/** On/off and quick actions (quick/Toggles.kt). Labels match Toggles.LABELS. */
const toggles = [
  { value: "set:dnd", label: "Do Not Disturb on/off" },
  { value: "set:ringer", label: "Ringer or vibrate" },
  { value: "set:brightness_auto", label: "Auto-brightness on/off" },
  { value: "set:brightness_up", label: "Brighter" },
  { value: "set:brightness_down", label: "Dimmer" },
  { value: "set:autorotate", label: "Auto-rotate on/off" },
  { value: "set:next", label: "Next track" },
  { value: "set:previous", label: "Previous track" },
  { value: "set:volume_up", label: "Volume up" },
  { value: "set:volume_down", label: "Volume down" },
];

/** What Android lets apps only open, not switch. */
const panels = [
  { value: "set:wifi", label: "Wi-Fi panel" },
  { value: "set:internet", label: "Internet panel (Wi-Fi, mobile data, airplane mode)" },
  { value: "set:bluetooth", label: "Bluetooth settings" },
  { value: "set:hotspot", label: "Hotspot settings" },
  { value: "set:nfc", label: "NFC panel" },
  { value: "set:location", label: "Location settings" },
  { value: "set:airplane", label: "Airplane mode settings" },
  { value: "set:battery_saver", label: "Battery saver settings" },
  { value: "set:dark_theme", label: "Dark theme settings" },
];

/** The system's own, through Accessibility. */
const system = [
  { value: "global:home", label: "Home" },
  { value: "global:back", label: "Back" },
  { value: "global:recents", label: "Recent apps" },
  { value: "global:notifications", label: "Notifications" },
  { value: "global:quick", label: "Quick settings" },
  { value: "global:lock", label: "Lock screen" },
  { value: "global:screenshot", label: "Screenshot" },
];

/** Shift, Alt, Sym and fn (RemapRule.MODIFIERS): their presses always go through, so they work as usual. */
const modifiers = [60, 57, 63, 119];

/** One key's hold action: an action, or an app to open. */
export default function RemapKey() {
  const { key } = useRouteParams("/remap/[key]");
  const code = Number(key);
  const result = useSnapshot(state);
  const [apps, setApps] = useState<{ id: string; label: string }[]>([]);
  useEffect(() => void listApps().then(setApps), []);
  const k = result.status === "ready" ? result.data.remap.keys.find(x => x.code === code) : undefined;
  if (result.status !== "ready" || !k) return <Screen title="Key" />;
  const current = k.hold?.id ?? "";
  // Widget slots show their app: "Widget 1 – 1Valet".
  const widgets = [1, 2, 3, 4, 5].map(n => {
    const app = result.data.widgets.find(w => w.slot === n)?.app;
    return { value: `widget:${n}`, label: app ? `Widget ${n} – ${app}` : `Widget ${n}` };
  });
  const pick = (action: string) => void setRemap(code, action).then(() => back());
  return <Screen title={`Hold ${k.name}`} subtitle={k.hold?.label ?? "Nothing yet"}>
    {k.code === 4 && <Section title="Back">
      <Note>A quick press of Back always goes back as usual. Only holding it runs the action, and then that hold doesn't go back.</Note>
    </Section>}
    {modifiers.includes(k.code) && <Section title={k.name}>
      <Note>{`${k.name} works as usual, alone or with another key. Hold it by itself and the action runs as well.`}</Note>
    </Section>}
    {k.code === 187 && <Section title="Square">
      <Note>A quick press still opens your recent apps. Only holding it runs the action.</Note>
    </Section>}
    <Section title="TitanTools">
      <SettingsChoices value={current} options={[...tools, ...widgets]} onChange={pick} />
      <Note>Keyboard light off/on keeps the keys dark until you hold it again or the screen goes off.</Note>
    </Section>
    <Section title="Phone">
      <SettingsChoices value={current} options={toggles} onChange={pick} />
      <Note>The first time, Do Not Disturb asks for Do Not Disturb access, and brightness and auto-rotate ask to modify system settings.</Note>
    </Section>
    <Section title="Open a panel">
      <SettingsChoices value={current} options={panels} onChange={pick} />
      <Note>Android doesn't let apps switch these directly, so the action opens the panel or settings page.</Note>
    </Section>
    <Section title="System">
      <SettingsChoices value={current} options={system} onChange={pick} />
    </Section>
    <Section title="Open an app">
      {apps.length === 0 ? <Note>Loading the apps…</Note>
        : <SettingsChoices value={current} options={apps.map(a => ({ value: a.id, label: a.label }))} onChange={pick} />}
    </Section>
  </Screen>;
}
