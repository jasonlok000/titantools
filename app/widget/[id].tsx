import { useEffect, useState } from "react";
import { Field, Screen, Section, SettingsChoices, TextInput, back, useRouteParams, useSnapshot } from "ink";
import { pickWidget, removeWidget, renameWidget, setWidgetSlot, state, testWidget } from "../../lib/titantools";
import { Note } from "../../lib/note";
import { StartWith } from "../../lib/actions";

const slots = [0, 1, 2, 3, 4, 5].map(n => ({ value: String(n), label: n ? `Widget ${n}` : "None" }));

/**
 * One widget button, an action like the others (#13): its name, its slot, how to start it (a key, the slot's little TT app,
 * a home screen shortcut), the picked button, a test, and remove.
 */
export default function WidgetPage() {
  const { id } = useRouteParams("/widget/[id]");
  const result = useSnapshot(state);
  const widget = result.status === "ready" ? result.data.widgets.find(w => w.id === id) : undefined;
  const [name, setName] = useState("");
  useEffect(() => { if (widget) setName(widget.name); }, [widget?.name]);
  if (!widget) return <Screen title="Widget button" />;
  return <Screen title={widget.name} subtitle={`${widget.app}: ${widget.button}`}>
    <Section title="Name">
      <TextInput label="Name" value={name} onChange={setName} placeholder="Door" />
      {name.trim() !== widget.name && name.trim() !== "" && <Field label="Save the name" onPress={() => void renameWidget(widget.id, name)}>{""}</Field>}
    </Section>
    <Section title="Slot">
      <SettingsChoices value={String(widget.slot)} options={slots} onChange={value => void setWidgetSlot(widget.id, Number(value))} />
      <Note>A key and the little TT app go by slot: Widget 1 presses whichever button sits in slot 1. One button per slot.</Note>
    </Section>
    {result.status === "ready" && <StartWith s={result.data} hold={widget.slot ? `widget:${widget.slot}` : null} on={widget.slot > 0}
      helper={widget.slot ? result.data.helpers.find(h => h.tool === "widget" && h.slot === widget.slot) : undefined}
      shortcut={{ action: "widget", label: widget.name, entry: widget.id }} />}
    <Section title="Button">
      {!widget.ok && <Note>The widget is gone. Pick it again.</Note>}
      <Field label="Pick another button" onPress={() => void pickWidget(widget.id)}>{""}</Field>
      <Field label="Find it, don't press" onPress={() => void testWidget(widget.id, true)}>{""}</Field>
      <Field label="Press it now" onPress={() => void testWidget(widget.id, false)}>{""}</Field>
      <Field label="Remove" onPress={() => { void removeWidget(widget.id); back(); }}>{""}</Field>
    </Section>
  </Screen>;
}
