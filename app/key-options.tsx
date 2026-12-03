import { Screen, Section, SettingsChoices, Toggle, useSnapshot } from "ink";
import { set, state } from "../lib/titantools";
import { Needs } from "../lib/actions";
import { Note } from "../lib/note";

const holdTimes = [400, 500, 700, 1000].map(t => ({ value: String(t), label: `${t / 1000} ${t === 1000 ? "second" : "seconds"}` }));

/** Hold a key's More options: how long to hold, Shizuku, Accessibility, and the off switch. */
export default function KeyOptions() {
  const result = useSnapshot(state);
  if (result.status !== "ready") return <Screen title="More options" />;
  const { remap } = result.data;
  return <Screen title="More options" subtitle="For Hold a key.">
    <Section title="Hold for">
      <SettingsChoices value={String(remap.holdMillis)} options={holdTimes} onChange={value => void set("remap_hold_millis", Number(value))} />
      <Note>How long to hold a key before it does its thing.</Note>
    </Section>
    <Section title="Shizuku">
      <Note>{remap.shizuku
        ? "With Shizuku, a key with a shortcut waits until you let go, so a quick press still types as usual."
        : "Shizuku is optional here. Without it, a held key's first press still goes through before its shortcut runs. With it, a quick press stays just a quick press."}</Note>
      {!remap.shizuku && <Needs what="Shizuku" />}
    </Section>
    <Section title="Accessibility">
      <Note>Accessibility lets TitanTools see which key you hold. It sees key presses only, never what's on the screen, and keeps nothing. Keys in a text box are left alone.</Note>
      {!remap.service && <Needs what="Accessibility" />}
    </Section>
    <Section title="Turn it off">
      <Toggle label="Held keys run their shortcuts" value={remap.on} onChange={on => void set("remap_on", on)} />
      <Note>Switched off, held keys do nothing extra. Your shortcuts stay here for when you switch it back on.</Note>
    </Section>
  </Screen>;
}
