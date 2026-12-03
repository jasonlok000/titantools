import { Field, Screen, Section, SettingsChoices, back, navigate, useRouteParams, useSnapshot } from "ink";
import { removeWidget, setWidgetSlot, state } from "../../lib/titantools";
import { WidgetOptions } from "../../lib/widgetOptions";
import { Note } from "../../lib/note";
import { Primary } from "../../lib/primary";
import { roomyTitle } from "../../lib/actions";

const slots = [0, 1, 2, 3, 4, 5].map(n => ({ value: String(n), label: n ? `Slot ${n}` : "None" }));

/**
 * Hold a key, step 1 for a widget button: its name, the button it presses, its slot (a key and the little TT app go by slot),
 * then the key. Remove deletes the widget button itself.
 */
export default function WidgetPage() {
  const { id } = useRouteParams("/widget/[id]");
  const result = useSnapshot(state);
  const widget = result.status === "ready" ? result.data.widgets.find(w => w.id === id) : undefined;
  if (!widget) return <Screen title="Widget button" />;
  // A name left as it came ("1VALET: Door") already says what it presses: the subtitle doesn't say it again.
  const presses = `${widget.app}: ${widget.button}`;
  return <Screen title={roomyTitle(widget.name)} subtitle={widget.name === presses ? "Step 1 of 2" : `Step 1 of 2. It presses ${presses}.`}>
    <WidgetOptions widget={widget} />
    <Section title="Slot">
      <SettingsChoices value={String(widget.slot)} options={slots} onChange={value => void setWidgetSlot(widget.id, Number(value))} />
      <Note>A key and the little TT app go by slot: "TT - Widget button 1" presses whichever button sits in slot 1. One button per slot.</Note>
      <Field label="Remove this widget button" onPress={() => { void removeWidget(widget.id); back(); }}>{""}</Field>
    </Section>
    {widget.slot
      ? <Primary onPress={() => navigate({ path: "/press/[action]/[from]", params: { action: `widget:${widget.slot}`, from: "0" } })}>Next: pick a key</Primary>
      : <Note>Put it in a slot first, then pick a key for it.</Note>}
  </Screen>;
}
