import { useEffect } from "react";
import { Field, Screen, Section, Toggle, navigate, useSnapshot } from "ink";
import { open, pickWidget, removeHelper, set, state, widgetAddedSeen } from "../lib/titantools";
import { Note } from "../lib/note";

/**
 * One-press actions. Hold a key for any of them (Keys for actions), or use TitanTools' Android shortcuts where a place takes
 * one. The old helper apps are retired (#2): any still installed can be removed here.
 */
export default function Shortcuts() {
  const result = useSnapshot(state);
  const added = result.status === "ready" ? result.data.widgetAdded : null;
  // A widget button just added: its page opens, so its name and slot are right there (#11).
  useEffect(() => {
    if (!added) return;
    void widgetAddedSeen();
    navigate({ path: "/widget/[id]", params: { id: added } });
  }, [added]);
  if (result.status !== "ready") return <Screen title="Shortcuts" />;
  const { scale, rotation, flash, night, play, kill, widgets, helpers } = result.data;
  const slotName = (slot: number) => slot ? `Widget ${slot}` : "No slot";
  return <Screen title="Shortcuts" subtitle="Turn one on, then hold a key for it in Keys for actions.">
    <Section title="Actions">
      <Toggle label="Switch layout" subtitle={scale.on ? "Phone and tablet layout" : "Off"}
        value={scale.on} onChange={on => void set("scale_on", on)} />
      {scale.on && <Field label="Layout sizes" href="/scale">{""}</Field>}
      <Toggle label="Rotate" subtitle={rotation.status} value={rotation.on} onChange={on => void set("rotation_on", on)} />
      <Toggle label="Flashlight" subtitle={!flash.on ? "Off" : flash.lit ? "Light on" : "Light off"} value={flash.on}
        onChange={on => void set("flash_on", on)} />
      <Toggle label="Night mode" subtitle={!night.on ? "Off" : night.active ? "On" : "Ready"} value={night.on}
        onChange={on => void set("night_on", on)} />
      {night.on && <Field label="Night mode options" href="/night">{""}</Field>}
      <Toggle label="Play/Pause" subtitle={play.on ? "Ready" : "Off"} value={play.on} onChange={on => void set("play_on", on)} />
      <Toggle label="Kill app" subtitle={kill.on ? "Fully closes the app you're in" : "Off"} value={kill.on}
        onChange={on => void set("kill_on", on)} />
      <Field label="Keys for actions" href="/remap">{""}</Field>
    </Section>
    <Section title="Widget buttons">
      {widgets.map(w => <Field key={w.id} label={w.name} href={`/widget/${w.id}`}>{w.ok ? slotName(w.slot) : "Pick again"}</Field>)}
      <Field label="Add a widget button" onPress={() => void pickWidget()}>{""}</Field>
      <Note>Presses one button on any app's widget. Put it in a slot, then hold a key for that slot in Keys for actions.</Note>
    </Section>
    <Section title="Side button">
      <Note>Where Shortcut keys takes a shortcut, pick TitanTools there, then the action.</Note>
      <Field label="Open Shortcut keys" onPress={() => void open("shortcutKeys")}>{""}</Field>
    </Section>
    {helpers.length > 0 && <Section title="Remove the old TT apps">
      <Note>Holding a key now does what these little apps did, so you can remove them. Until you do, they keep working.</Note>
      {helpers.map(h => <Field key={h.packageName} label={`Remove ${h.label}`} onPress={() => void removeHelper(h.packageName)}>{""}</Field>)}
    </Section>}
  </Screen>;
}
