import { Field, Screen, Section, SettingsChoices, Toggle, useSnapshot } from "ink";
import { open, set, state } from "../lib/titantools";
import { Note } from "../lib/note";

const holdTimes = [400, 500, 700, 1000];

/**
 * Keys for actions (docs/key-remap-plan.md): the switch, the hold time, and a row per key with what it does: Space, Enter,
 * Backspace, Shift, Alt, Sym, fn, Back, the square button and the letters (#9). Never Home, numbers or punctuation.
 * What each permission does is said here (#13): Accessibility is needed, Shizuku only makes quick presses cleaner.
 */
export default function Remap() {
  const result = useSnapshot(state);
  if (result.status !== "ready") return <Screen title="Keys for actions" />;
  const { remap } = result.data;
  const summary = (k: typeof remap.keys[number]) => k.hold?.label ?? "Nothing";
  return <Screen title="Keys for actions"
    subtitle="Hold a key to open an app or run an action. Only while you're not typing, and a quick press stays a quick press.">
    <Section title="Keys for actions">
      <Toggle label="Keys run their actions" value={remap.on} onChange={on => void set("remap_on", on)} />
      {!remap.service && <Field label="Turn on TitanTools in Accessibility" onPress={() => void open("accessibility")}>To do</Field>}
      <Note>Accessibility lets TitanTools see which key you hold. It sees key presses only, never what's on the screen, and keeps nothing. In a text box, or while TitanKeys is open (exact typing too), keys are left alone.</Note>
      <Note>{remap.shizuku
        ? "With Shizuku, a key with an action waits until you let go, so a quick press still types as usual."
        : "Shizuku is optional here. Without it, a held key's first press still goes through before its action runs. With it, a quick press stays just a quick press."}</Note>
    </Section>
    {remap.on && <Section title="Hold for">
      <SettingsChoices value={String(remap.holdMillis)} options={holdTimes.map(t => ({ value: String(t), label: `${t / 1000} seconds` }))}
        onChange={value => void set("remap_hold_millis", Number(value))} />
      <Note>How long to hold a key before its action runs.</Note>
    </Section>}
    {remap.on && <Section title="Keys">
      {remap.keys.map(k => <Field key={k.code} label={k.name} href={`/remap/${k.code}`}>{summary(k)}</Field>)}
    </Section>}
  </Screen>;
}
