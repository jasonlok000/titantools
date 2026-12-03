import { Screen, Section, SettingsChoices, Toggle, useSnapshot } from "ink";
import { ready, set, state } from "../lib/titantools";
import { Needs } from "../lib/actions";
import { Note } from "../lib/note";

/** Hold times in seconds, like Actions' hold time (#13). */
const times = [300, 400, 500, 700].map(t => ({ value: String(t), label: `${t / 1000} seconds` }));

export default function Hold() {
  const result = useSnapshot(state);
  if (result.status !== "ready") return <Screen title="Hold Symbols" />;
  const s = result.data;
  const { hold, titanKeys } = s;
  return <Screen title="Hold Symbols" subtitle="Hold a letter to type the symbol printed on it. Tap it for the letter.">
    {titanKeys.selected && <Note>TitanKeys is your keyboard, and it does holds itself, so this waits. It comes back when you switch keyboards.</Note>}
    <Section title="Hold Symbols">
      <Toggle label="On" subtitle={hold.status} value={hold.on} onChange={on => void set("hold_on", on)} />
      <Note>It needs Accessibility, to see the letter you hold, and Shizuku, to type the symbol.</Note>
      {!hold.accessibility && <Needs what="Accessibility" />}
      {!ready(s) && <Needs what="Shizuku" />}
    </Section>
    <Section title="Hold for">
      <SettingsChoices value={String(hold.millis)} options={times} onChange={value => void set("hold_millis", Number(value))} />
      <Note>How long to hold a letter before its symbol goes in.</Note>
    </Section>
    <Section title="More">
      <Toggle label="Buzz when a symbol goes in" value={hold.vibrate} onChange={on => void set("hold_vibrate", on)} />
      <Toggle label="Also in password fields" subtitle="Off to start, since you can't see mistakes there." value={hold.passwords}
        onChange={on => void set("hold_passwords", on)} />
    </Section>
  </Screen>;
}
