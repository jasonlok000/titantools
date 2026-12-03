import { Button, Field, Screen, Section, SettingsChoices, back, navigate, useRouteParams, useSnapshot } from "ink";
import { removeWidget, setWidgetSlot, state } from "../../lib/titantools";
import { WidgetOptions } from "../../lib/widgetOptions";
import { Note } from "../../lib/note";

const slots = [0, 1, 2, 3, 4, 5].map(n => ({ value: String(n), label: n ? `Widget ${n}` : "None" }));

/**
 * Hold a key, step 1 for a widget button: its name, the button it presses, its slot (a key and the little TT app go by slot),
 * then the key. Remove deletes the widget button itself.
 */
export default function WidgetPage() {
  const { id } = useRouteParams("/widget/[id]");
  const result = useSnapshot(state);
  const widget = result.status === "ready" ? result.data.widgets.find(w => w.id === id) : undefined;
  if (!widget) return <Screen title="Widget button" />;
  return <Screen title={widget.name} subtitle={`Step 1 of 2. It presses ${widget.app}: ${widget.button}.`}>
    <WidgetOptions widget={widget} />
    <Section title="Slot">
      <SettingsChoices value={String(widget.slot)} options={slots} onChange={value => void setWidgetSlot(widget.id, Number(value))} />
      <Note>A key and the little TT app go by slot: Widget 1 presses whichever button sits in slot 1. One button per slot.</Note>
      <Field label="Remove this widget button" onPress={() => { void removeWidget(widget.id); back(); }}>{""}</Field>
    </Section>
    {widget.slot
      ? <Button onPress={() => navigate({ path: "/press/[action]/[from]", params: { action: `widget:${widget.slot}`, from: "0" } })}>Next: pick a key</Button>
      : <Note>Put it in a slot first, then pick a key for it.</Note>}
  </Screen>;
}
