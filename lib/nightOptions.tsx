import { Field, Section, Toggle } from "ink";
import { openSlider, set, type State } from "./titantools";
import { Note } from "./note";

/** Night mode's options (#13: inside its action page): one press turns on Night Light, and these with it. */
export function NightOptions({ s }: { s: State }) {
  const { night, light } = s;
  return <>
    <Section title="Along with Night Light">
      <Note>One press turns on Night Light and whatever you pick here. The next press puts it all back.</Note>
      <Toggle label="Extra dim" value={night.extraDim} onChange={on => void set("night_extra_dim", on)} />
      <Toggle label="Dark theme" value={night.darkTheme} onChange={on => void set("night_dark_theme", on)} />
    </Section>
    {night.extraDim && <Section title="Extra dim strength">
      <Field label="Extra dim strength" onPress={() => void openSlider("dim")}>{`${night.dimLevel}%`}</Field>
      <Note>How much Extra dim darkens the screen. Tap to slide it; while Night mode is on, it changes as you go.</Note>
    </Section>}
    {light.on && light.preset !== "phone" && <Section title="Keyboard light">
      <Toggle label="Only while typing" value={light.nightTyping} onChange={on => void set("light_night_typing", on)} />
      <Note>While Night mode is on, the keys light only as you type, whatever Keyboard light says.</Note>
    </Section>}
  </>;
}
