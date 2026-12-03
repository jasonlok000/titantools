import { Button, Field, Row, Screen, Section, useSnapshot } from "ink";
import { close } from "ink/icons";
import { set, state } from "../lib/titantools";
import { Needs, removeShortcut, thing } from "../lib/actions";
import { keyCap } from "../lib/keycaps";
import { Note } from "../lib/note";

/**
 * Hold a key (owner's mockup C, 2026-12-03): one line per shortcut, the key, what it does in plain words, and × to remove it.
 * No current state ("Portrait", "Light off") and no master switch here: adding the first shortcut turns holding on, and the
 * off switch, the hold time and Shizuku are under More options.
 */
export default function HoldAKey() {
  const result = useSnapshot(state);
  if (result.status !== "ready") return <Screen title="Hold a key" />;
  const s = result.data;
  const shortcuts = s.remap.keys.filter(k => k.hold);
  return <Screen title="Hold a key" subtitle="Hold a key for a second to do something, any time you're not typing.">
    {s.remap.on && !s.remap.service && <Section title="One more step">
      <Note>Turn on TitanTools in Accessibility, so it can see the key you hold.</Note>
      <Needs what="Accessibility" />
    </Section>}
    {!s.remap.on && shortcuts.length > 0 &&
      <Field label="Turn your shortcuts back on" onPress={() => void set("remap_on", true)}>{""}</Field>}
    {shortcuts.length === 0 && <Note>No shortcuts yet. Add one, then hold its key to try it.</Note>}
    {shortcuts.map(k => {
      const t = thing(s, k.hold!.id);
      return <Row key={k.code} image={keyCap(k.code)} title={t.name} subtitle={t.does} wrapSubtitle
        href={{ path: "/key/[code]", params: { code: String(k.code) } }}
        endAction={{ icon: close, onPress: () => void removeShortcut(s, k.code) }} />;
    })}
    <Button href="/add">+ Add a shortcut</Button>
    <Field label="More options" href="/key-options">{""}</Field>
    <Note>How long to hold, Shizuku, and turning it all off.</Note>
  </Screen>;
}
