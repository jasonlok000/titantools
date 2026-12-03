import { useEffect, useState } from "react";
import { Field, Section, TextInput } from "ink";
import { pickWidget, renameWidget, testWidget, type WidgetButton } from "./titantools";
import { Note } from "./note";

/** A widget button's own settings: its name, and the button it presses, with a test. */
export function WidgetOptions({ widget }: { widget: WidgetButton }) {
  const [name, setName] = useState(widget.name);
  useEffect(() => setName(widget.name), [widget.name]);
  return <>
    <Section title="Name">
      <TextInput label="Name" value={name} onChange={setName} placeholder="Door" />
      {name.trim() !== widget.name && name.trim() !== "" && <Field label="Save the name" onPress={() => void renameWidget(widget.id, name)}>{""}</Field>}
    </Section>
    <Section title="Button">
      {!widget.ok && <Note>The widget is gone. Pick it again.</Note>}
      <Field label="Pick another button" onPress={() => void pickWidget(widget.id)}>{""}</Field>
      <Field label="Find it, don't press" onPress={() => void testWidget(widget.id, true)}>{""}</Field>
      <Field label="Press it now" onPress={() => void testWidget(widget.id, false)}>{""}</Field>
    </Section>
  </>;
}
