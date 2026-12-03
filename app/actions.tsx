import { useEffect } from "react";
import { Field, Screen, Section, SettingsChoices, Toggle, navigate, useSnapshot } from "ink";
import { pickWidget, set, state, widgetAddedSeen, type State } from "../lib/titantools";
import { Needs, actionStatus, actions } from "../lib/actions";
import { Note } from "../lib/note";

const holdTimes = [400, 500, 700, 1000];

/** The key that holds [hold] (an action id such as "do:rotate" or "widget:2"), by name, or null for none. */
const keyFor = (s: State, hold: string) => s.remap.keys.find(k => k.hold?.id === hold)?.name ?? null;

/**
 * Actions (#13, Actions and Keys for actions merged, owner 2026-12-03): the hold-a-key switch and hold time on top, then each
 * action and widget button with its status and the key that starts it (set on its own page, "Start it with"), then every
 * key, for the phone actions and apps that have no page of their own. Stored keys and actions are as they were: only the
 * screens moved.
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
  const { remap } = s;
  const slotName = (slot: number) => slot ? `Widget ${slot}` : "No slot";
  /** An action's row: its status, and its key while holding keys is on. */
  const withKey = (status: string, hold: string | null) => {
    const key = remap.on && hold ? keyFor(s, hold) : null;
    return key ? `${status} · ${key}` : status;
  };
  return <Screen title="Actions"
    subtitle="Turn one on, then start it by holding a key, with its little app or with a shortcut.">
    <Section title="Hold a key">
      <Toggle label="Keys run their actions" value={remap.on} onChange={on => void set("remap_on", on)} />
      {remap.on && !remap.service && <Needs what="Accessibility" />}
      <Note>Hold a key to open an app or run an action. Only while you're not typing, and a quick press stays a quick press.</Note>
      <Note>Accessibility lets TitanTools see which key you hold. It sees key presses only, never what's on the screen, and keeps nothing. In a text box, or while TitanKeys is open (exact typing too), keys are left alone.</Note>
      <Note>{remap.shizuku
        ? "With Shizuku, a key with an action waits until you let go, so a quick press still types as usual."
        : "Shizuku is optional here. Without it, a held key's first press still goes through before its action runs. With it, a quick press stays just a quick press."}</Note>
    </Section>
    {remap.on && <Section title="Hold for">
      <SettingsChoices value={String(remap.holdMillis)} options={holdTimes.map(t => ({ value: String(t), label: `${t / 1000} seconds` }))}
        onChange={value => void set("remap_hold_millis", Number(value))} />
      <Note>How long to hold a key before its action runs.</Note>
    </Section>}
    <Section title="Actions">
      {actions.map(a => <Field key={a.id} label={a.name} href={`/action/${a.id}`}>{withKey(actionStatus(s, a), `do:${a.id}`)}</Field>)}
    </Section>
    <Section title="Widget buttons">
      {s.widgets.map(w => <Field key={w.id} label={w.name} href={`/widget/${w.id}`}>
        {w.ok ? withKey(slotName(w.slot), w.slot ? `widget:${w.slot}` : null) : "Pick again"}</Field>)}
      <Field label="Add a widget button" onPress={() => void pickWidget()}>{""}</Field>
      <Note>A widget button presses one button on any app's widget, like a door opener or a smart plug.</Note>
    </Section>
    {remap.on && <Section title="Every key">
      <Note>Do Not Disturb, ringer, brightness, volume, panels, apps and more need no switch: pick one for a key here.</Note>
      {remap.keys.map(k => <Field key={k.code} label={k.name} href={`/remap/${k.code}`}>{k.hold?.label ?? "Nothing"}</Field>)}
    </Section>}
  </Screen>;
}
