import { useEffect } from "react";
import { Field, Screen, Section, Toggle, navigate, useSnapshot } from "ink";
import { helperToolOn, installHelper, open, pickWidget, set, state, widgetAddedSeen } from "../lib/titantools";
import { Note } from "../lib/note";

/**
 * One-press actions. Hold a key for any of them (Keys for actions), or use a tiny helper app per action (#2: they stay), for
 * apps that launch apps: the phone's Shortcut keys, Key Mapper and the like. Each helper app shows up once its tool is on.
 * TitanTools also offers Android shortcuts for the places that take them.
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
  const s = result.data;
  const { scale, rotation, flash, night, play, kill, widgets } = s;
  const helpers = s.helpers.filter(h => helperToolOn(s, h));
  const slotName = (slot: number) => slot ? `Widget ${slot}` : "No slot";
  return <Screen title="Shortcuts" subtitle="Turn one on, then hold a key for it in Keys for actions, or use its little app.">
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
      <Note>Presses one button on any app's widget. Put it in a slot, then hold a key for that slot in Keys for actions, or use that slot's little app.</Note>
    </Section>
    <Section title="Little apps for other key apps">
      {helpers.length === 0
        ? <Note>Turn on an action above, and its little app shows up here.</Note>
        : helpers.map(h => <Field key={h.packageName} label={h.label}
          onPress={h.installed ? undefined : () => void installHelper(h.packageName)}>{h.installed ? "Installed" : "Install"}</Field>)}
      <Note>Each action has a tiny app of its own, for apps that open apps: the phone's Shortcut keys, Key Mapper and the like. Android asks once per app.</Note>
      <Note>Where Shortcut keys takes a shortcut instead, pick TitanTools there, then the action.</Note>
      <Field label="Open Shortcut keys" onPress={() => void open("shortcutKeys")}>{""}</Field>
    </Section>
  </Screen>;
}
