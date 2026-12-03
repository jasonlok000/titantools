import { Section, SettingsChoices, Toggle } from "ink";
import { set, type State } from "./titantools";
import { LayoutOptions } from "./layout";
import { NightOptions } from "./nightOptions";

/** What each hold does, for the top of an action's settings: only the actions that have settings. */
export const explain: Record<string, string> = {
  "do:rotate": "Each hold switches between portrait and landscape, and the screen stays that way until you hold again.",
  "do:night": "Each hold turns on Night Light, and more if you like. The next hold puts it all back.",
  "do:layout": "Each hold switches between phone layout and tablet layout.",
};

/** Rotate the screen's options: which way landscape turns, upside-down portrait, and auto-rotate. */
function RotateOptions({ rotation }: { rotation: State["rotation"] }) {
  return <>
    <Section title="Landscape turns">
      <SettingsChoices value={String(rotation.landscape)} options={[
        { value: "1", label: "To the left (keys on the right)" },
        { value: "3", label: "To the right (for left hands)" },
      ]} onChange={value => void set("rotate_landscape", Number(value))} />
    </Section>
    <Section title="Also">
      <Toggle label="Upside-down portrait too" subtitle="Holds go portrait, landscape, upside down" value={rotation.upsideDown}
        onChange={on => void set("rotate_upside_down", on)} />
      <Toggle label="Turn off auto-rotate" subtitle="So tilting the phone doesn't undo it" value={rotation.lock}
        onChange={on => void set("rotate_lock", on)} />
    </Section>
  </>;
}

/** An action's own settings, if it has any (step 1's settings page, and the shortcut's page). */
export function ActionOptions({ s, id }: { s: State; id: string }) {
  switch (id) {
    case "do:rotate": return <RotateOptions rotation={s.rotation} />;
    case "do:night": return <NightOptions s={s} />;
    case "do:layout": return <LayoutOptions scale={s.scale} />;
    default: return null;
  }
}
