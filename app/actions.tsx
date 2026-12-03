import { useEffect } from "react";
import { Field, Screen, Section, navigate, useSnapshot } from "ink";
import { pickWidget, state, widgetAddedSeen } from "../lib/titantools";
import { actionStatus, actions } from "../lib/actions";
import { Note } from "../lib/note";

/**
 * Actions (#13, was Shortcuts): one list, one page each. Every page has the action's switch, its options, and the ways to
 * start it: a key to hold, its little TT app (#2) and a home screen shortcut. Widget buttons are actions too.
 */
export default function Actions() {
  const result = useSnapshot(state);
  const added = result.status === "ready" ? result.data.widgetAdded : null;
  // A widget button just added: its page opens, so its name and slot are right there (#11).
  useEffect(() => {
    if (!added) return;
    void widgetAddedSeen();
    navigate({ path: "/widget/[id]", params: { id: added } });
  }, [added]);
  if (result.status !== "ready") return <Screen title="Actions" />;
  const s = result.data;
  const slotName = (slot: number) => slot ? `Widget ${slot}` : "No slot";
  return <Screen title="Actions" subtitle="Turn one on, then start it with a key, its little app or a shortcut.">
    <Section title="Actions">
      {actions.map(a => <Field key={a.id} label={a.name} href={`/action/${a.id}`}>{actionStatus(s, a)}</Field>)}
    </Section>
    <Section title="Widget buttons">
      {s.widgets.map(w => <Field key={w.id} label={w.name} href={`/widget/${w.id}`}>{w.ok ? slotName(w.slot) : "Pick again"}</Field>)}
      <Field label="Add a widget button" onPress={() => void pickWidget()}>{""}</Field>
      <Note>A widget button presses one button on any app's widget, like a door opener or a smart plug.</Note>
    </Section>
    <Section title="Phone actions">
      <Note>Do Not Disturb, ringer, brightness, volume, panels and more need no switch: pick one for a key in Keys for actions.</Note>
      <Field label="Keys for actions" href="/remap">{""}</Field>
    </Section>
  </Screen>;
}
