import { useEffect, useState } from "react";
import { Field, Section, SettingsChoices, TextInput } from "ink";
import { set, type State } from "./titantools";
import { Note } from "./note";

/** The range TitanTools accepts for a custom size (ScaleSettings). 0 is the phone's own size. */
const MIN = 200;
const MAX = 480;

/** The sizes in words, smaller to bigger, each with the DPI it has always been (0: the phone's own, 300 and 286). */
const phone = [
  { value: "0", label: "Standard" },
  { value: "320", label: "Bigger" },
  { value: "344", label: "Biggest" },
];

const tablet = [
  { value: "250", label: "Smallest" },
  { value: "270", label: "Smaller" },
  { value: "0", label: "Standard" },
];

/** One layout's size: Smaller, Standard, Bigger and the like, with Custom (a number from 200 to 480) tucked under them. */
function Size({ title, setting, saved, presets, fallback }: {
  title: string; setting: "phone_dpi" | "tablet_dpi"; saved: number; presets: { value: string; label: string }[]; fallback: number;
}) {
  const isPreset = presets.some(p => p.value === String(saved));
  const [custom, setCustom] = useState(!isPreset);
  const [text, setText] = useState(isPreset ? "" : String(saved));
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => { if (!isPreset) { setCustom(true); setText(String(saved)); } }, [saved]);
  const save = (dpi: number) => {
    setProblem(null);
    set(setting, dpi).catch((error: unknown) => setProblem(error instanceof Error ? error.message : String(error)));
  };
  const typed = Number(text.trim());
  const valid = text.trim() !== "" && Number.isInteger(typed) && typed >= MIN && typed <= MAX;
  return <Section title={title}>
    <SettingsChoices value={custom ? "custom" : String(saved)} options={[...presets, { value: "custom", label: "Custom" }]}
      onChange={value => {
        if (value === "custom") { setCustom(true); return; }
        setCustom(false);
        save(Number(value));
      }} />
    {custom && <TextInput label="Size in DPI" value={text} onChange={value => { setText(value); setProblem(null); }} placeholder={String(fallback)} />}
    {custom && <Note>{`A number from ${MIN} to ${MAX}. Lower fits more on the screen.`}</Note>}
    {custom && valid && typed !== saved && <Field label={`Save ${typed}`} onPress={() => save(typed)}>{""}</Field>}
    {problem && <Note>{problem}</Note>}
  </Section>;
}

/** Phone or tablet layout's options: how big everything is in each layout. */
export function LayoutOptions({ scale }: { scale: State["scale"] }) {
  return <>
    <Size title="Phone layout" setting="phone_dpi" saved={scale.phoneDpi} presets={phone} fallback={300} />
    <Size title="Tablet layout" setting="tablet_dpi" saved={scale.tabletDpi} presets={tablet} fallback={286} />
    <Note>Tablet layout has to be smaller than phone layout. A new size shows on the next switch.</Note>
  </>;
}
