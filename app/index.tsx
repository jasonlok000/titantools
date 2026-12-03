import { useEffect } from "react";
import { Field, Screen, Section, Toggle, useSnapshot } from "ink";
import { open, openUpdate, permissionsToDo, presetName, ready, seenWhatsNew, set, shortcutsOn, shizukuStopped, state, titanKeysChecklist, uninstall, type State } from "../lib/titantools";
import { Needs } from "../lib/actions";
import { whatsNew } from "../lib/whatsnew";
import { Note } from "../lib/note";

/** "3 keys set": how many keys hold an action, for the Actions row. */
const keysSet = (s: State) => {
  const n = s.remap.keys.filter(k => k.hold).length;
  return `${n} ${n === 1 ? "key" : "keys"} set`;
};

/**
 * Home (#13): Keyboard (Control keyboard backlight, Hold Symbols), Actions (holding keys merged in, owner 2026-12-03),
 * Permissions, the TitanKeys checklist (#14), and About (updates, old apps). A tool that is on but blocked says "Needs
 * Shizuku" or "Needs Accessibility" and links to Permissions; its options show only while it's on.
 */
export default function Home() {
  const result = useSnapshot(state);
  useEffect(() => void state.refresh(), []);
  if (result.status !== "ready") return <Screen title="TitanTools" />;
  const s = result.data;
  const stopped = shizukuStopped(s);
  const todo = permissionsToDo(s);
  const shortcuts = shortcutsOn(s);
  const news = s.updates.whatsNew ? whatsNew(s.updates.whatsNew) : [];
  return <Screen title="TitanTools" subtitle="Small tools for the Titan 2 Elite. Turn on what you want.">
    {s.updates.available && <Section title="Update available">
      <Field label={`TitanTools ${s.updates.available} is out`} onPress={() => void openUpdate()}>Get it</Field>
      <Note>TitanTools doesn't update itself. Get it opens the release page, where you download the new one.</Note>
    </Section>}
    {news.length > 0 && <Section title={`New in TitanTools ${s.version}`}>
      {news.map(line => <Note key={line}>{line}</Note>)}
      <Field label="Got it" onPress={() => void seenWhatsNew()}>{""}</Field>
    </Section>}
    {stopped && <Section title="Shizuku stopped">
      <Note>Shizuku stops whenever the phone restarts. Start it again and your tools pick up where they were.</Note>
      <Field label="Start Shizuku again" onPress={() => void open("shizukuApp")}>{""}</Field>
    </Section>}

    <Section title="Keyboard">
      <Toggle label="Control keyboard backlight" subtitle={s.light.status} value={s.light.on} onChange={on => void set("light_on", on)} />
      {s.light.on && !ready(s) && !stopped && <Needs what="Shizuku" />}
      {/* A tool's options show only while it's on (owner, 2026-12-03): hidden, not greyed out. */}
      {s.light.on && <Field label="When the keys light" href="/light">{presetName(s.light.preset)}</Field>}
      <Toggle label="Hold Symbols" subtitle={s.hold.status} value={s.hold.on} onChange={on => void set("hold_on", on)} />
      {s.hold.on && !s.titanKeys.selected && !s.hold.accessibility && <Needs what="Accessibility" />}
      {s.hold.on && !s.titanKeys.selected && s.hold.accessibility && !ready(s) && !stopped && <Needs what="Shizuku" />}
      {s.hold.on && <Field label="Hold Symbols options" href="/hold">{""}</Field>}
    </Section>

    <Section title="Actions">
      <Field label={`Switch layout, Rotate, Flashlight, Night mode, widget buttons and more${shortcuts ? ` (${shortcuts} on)` : ""}`}
        href="/actions">{s.remap.on ? keysSet(s) : "Off"}</Field>
      {s.remap.on && !s.remap.service && <Needs what="Accessibility" />}
    </Section>

    <Section title="Permissions">
      <Field label="Accessibility, Shizuku and more" href="/permissions">{todo ? `${todo} to do` : "All set"}</Field>
      <Note>Not every tool needs every permission. Each one says which tools use it.</Note>
    </Section>

    <Section title="TitanKeys">
      <Note>TitanKeys is a keyboard made for the Titan 2 Elite. With it, these TitanTools features work together with your typing.</Note>
      {titanKeysChecklist(s).map(item => <Field key={item.label} label={item.label}>{item.ok ? "✓" : item.why}</Field>)}
      {s.titanKeys.installed
        ? <Field label="Open TitanKeys" onPress={() => void open("titanKeysApp")}>{""}</Field>
        : <Field label="Get it on Google Play" onPress={() => void open("titanKeysPage")}>{""}</Field>}
    </Section>

    <Section title="About">
      <Toggle label="Check for updates" subtitle="Every 3 hours, and whenever you open TitanTools. While a new version is out, you get one notification a day."
        value={s.updates.on} onChange={on => void set("updates_on", on)} />
      {s.oldApps.length > 0 && <>
        <Note>TitanTools does what these old apps did, so you can remove them. Two of the same tool fight each other. Your phone's key light setting is put back first.</Note>
        {s.oldApps.map(app => <Field key={app.packageName} label={`Remove ${app.name}`}
          onPress={() => void uninstall(app.packageName)}>{app.running ? "Running" : ""}</Field>)}
      </>}
    </Section>
    <Note align="center">{`TitanTools ${s.version}`}</Note>
  </Screen>;
}
