import { useEffect } from "react";
import { Field, Screen, Section, useSnapshot } from "ink";
import { open, refreshState, requestShizuku, state } from "../lib/titantools";
import { Note } from "../lib/note";

const status = (done: boolean) => done ? "Done" : "To do";
const allowed = (yes: boolean) => yes ? "Allowed" : "Not yet";

/**
 * Permissions (#13): every permission in one place, each with its status and the tools that need it, so you can skip what
 * your tools don't use. Shizuku's three steps are here too (they were Set up).
 */
export default function Permissions() {
  const result = useSnapshot(state);
  useEffect(() => void refreshState(), []);
  if (result.status !== "ready") return <Screen title="Permissions" />;
  const s = result.data;
  const { installed, running, allowed: shizukuAllowed } = s.shizuku;
  return <Screen title="Permissions" subtitle="Not every tool needs every permission. Allow only what your tools use.">
    <Section title="Accessibility">
      <Field label="Turn on TitanTools in Accessibility" onPress={() => void open("accessibility")}>{s.hold.accessibility ? "On" : "Off"}</Field>
      <Note>For Hold Symbols and Hold a key: it lets TitanTools see the keys you press. It sees key presses only, never what's on the screen, and keeps nothing.</Note>
      {!s.hold.accessibility && <>
        <Note>Find TitanTools: Hold Symbols in the list and turn it on. Android says it's restricted? Open App info, tap ⋮, pick Allow restricted settings, then try again.</Note>
        <Field label="Open App info" onPress={() => void open("appInfo")}>{""}</Field>
      </>}
    </Section>
    <Section title="Shizuku">
      <Note>For Control keyboard backlight, Hold Symbols, Phone or tablet layout, Rotate the screen, Night mode and Close the app you're in: Shizuku is a free app that lets TitanTools change things Android keeps for itself. With it, Hold a key also keeps a quick press as a quick press. Flashlight, Play or pause, widget buttons and Hold a key work without it.</Note>
      <Field label="1. Install Shizuku" onPress={() => void open("shizukuStore")}>{status(installed)}</Field>
      <Field label="2. Start Shizuku" onPress={() => void open("shizukuApp")}>{status(running)}</Field>
      {installed && !running && <>
        <Note>In Shizuku, start it with Wireless debugging and follow its steps. You need Wi-Fi and Developer options.</Note>
        <Field label="Open Developer options" onPress={() => void open("developerOptions")}>{""}</Field>
        <Note>No Developer options? Open About phone and tap Build number seven times.</Note>
        <Field label="Open About phone" onPress={() => void open("aboutPhone")}>{""}</Field>
      </>}
      <Field label="3. Allow TitanTools" onPress={() => void requestShizuku()}>{status(shizukuAllowed)}</Field>
      {running && !shizukuAllowed && <Note>Tap it, then tap Allow in Shizuku's question.</Note>}
      {shizukuAllowed && <Note>All set. After a restart, start Shizuku again: TitanTools reminds you.</Note>}
    </Section>
    <Section title="Do Not Disturb access">
      <Field label="Allow Do Not Disturb access" onPress={() => void open("dndAccess")}>{allowed(s.permissions.dnd)}</Field>
      <Note>For Do Not Disturb on or off, on a key or shortcut. Find TitanTools in the list and allow it.</Note>
    </Section>
    <Section title="Modify system settings">
      <Field label="Allow modifying system settings" onPress={() => void open("writeSettings")}>{allowed(s.permissions.writeSettings)}</Field>
      <Note>For the brightness and auto-rotate actions on a key or shortcut.</Note>
    </Section>
  </Screen>;
}
