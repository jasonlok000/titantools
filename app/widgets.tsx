import { useEffect } from "react";
import { Field, Row, Screen, navigate, useSnapshot } from "ink";
import { pickWidget, state, widgetAddedSeen } from "../lib/titantools";
import { Note } from "../lib/note";

/** Hold a key, step 1 of 2, for a widget button: one you made before, or a new one (Android's widget picker, then the button). */
export default function Widgets() {
  const result = useSnapshot(state);
  const added = result.status === "ready" ? result.data.widgetAdded : null;
  // A widget button just added: its page opens, so its name and slot are right there (#11).
  useEffect(() => {
    if (!added) return;
    void widgetAddedSeen();
    navigate({ path: "/widget/[id]", params: { id: added } });
  }, [added]);
  if (result.status !== "ready") return <Screen title="Which widget button?" />;
  return <Screen title="Which widget button?" subtitle="Step 1 of 2">
    {result.data.widgets.map(w => {
      // A name left as it came ("1VALET: Door") already says what it presses: no second line saying it again.
      const presses = `${w.app}: ${w.button}`;
      const line = !w.ok ? "The widget is gone. Pick it again." : w.name !== presses ? `Presses ${presses}` : undefined;
      return <Row key={w.id} title={w.name} subtitle={line} wrapSubtitle href={{ path: "/widget/[id]", params: { id: w.id } }} />;
    })}
    <Field label="Add a widget button" onPress={() => void pickWidget()}>{""}</Field>
    <Note>A widget button presses one button on any app's widget, like a door opener or a smart plug.</Note>
  </Screen>;
}
