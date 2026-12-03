import { useEffect } from "react";
import { Field, Row, Screen, Section, Toggle, useSnapshot } from "ink";
import { open, openUpdate, permissionsToDo, presetName, ready, refreshState, seenWhatsNew, set, shizukuStopped, state, uninstall, type State } from "../lib/titantools";
import { Needs } from "../lib/actions";
import { whatsNew } from "../lib/whatsnew";
import { Note } from "../lib/note";

/**
 * Home (#13): Keyboard (Control keyboard backlight, Hold Symbols, Hold a key), Permissions, About (updates, old apps), and
 * one row for TitanKeys at the bottom (owner's mockup C, 2026-12-03). A tool that is on but blocked says "Needs
 * Shizuku" or "Needs Accessibility" and links to Permissions; its options show only while it's on.
 */
/** How many shortcuts Hold a key has, for its row. */
const shortcutCount = (s: State) => {
  const count = s.remap.keys.filter(k => k.hold).length;
  return count === 0 ? "None yet" : count === 1 ? "1 shortcut" : `${count} shortcuts`;
};

/** Hold a key's line under its switch: off, waiting for Accessibility, or on. */
const holdAKeyStatus = (s: State) =>
  !s.remap.on ? "Off" : !s.remap.service ? "Paused: turn it on in Accessibility" : "On: hold a key to run its shortcut";

export default function Home() {
  const result = useSnapshot(state);
  useEffect(() => void refreshState(), []);
  if (result.status !== "ready") return <Screen title="TitanTools" />;
  const s = result.data;
  const stopped = shizukuStopped(s);
  const todo = permissionsToDo(s);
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
      {/* Hold a key's switch, like Control keyboard backlight's (owner, 2026-12-03); its shortcuts, and their Settings, open below it. */}
      <Toggle label="Hold a key" subtitle={holdAKeyStatus(s)} value={s.remap.on} onChange={on => void set("remap_on", on)} />
      {s.remap.on && !s.remap.service && <Needs what="Accessibility" />}
      {s.remap.on && <Field label="Your shortcuts" href="/keys">{shortcutCount(s)}</Field>}
    </Section>

    <Section title="Permissions">
      <Field label="Accessibility, Shizuku and more" href="/permissions">{todo ? `${todo} to do` : "All set"}</Field>
      <Note>Not every tool needs every permission. Each one says which tools use it.</Note>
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
    <Row title="Works with TitanKeys" subtitle="Our keyboard for the Titan 2 Elite"
      onPress={() => void open(s.titanKeys.installed ? "titanKeysApp" : "titanKeysPage")} />
    <Note align="center">{`TitanTools ${s.version}`}</Note>
  </Screen>;
}
