import { useEffect, useState } from "react";
import { Field, Image, Screen, Section, back, useRouteParams, useSnapshot } from "ink";
import { appPickedSeen, pickApp, ready, setRemap, state } from "../../lib/titantools";
import { AlsoStart, Needs, removeShortcut, roomyTitle, thing } from "../../lib/actions";
import { ActionOptions } from "../../lib/options";
import { WidgetOptions } from "../../lib/widgetOptions";
import { keyCap } from "../../lib/keycaps";

/** One shortcut: its key, its settings if it has any (an app shortcut's app), Change key, Remove, and the other ways to start it. */
export default function Shortcut() {
  const { code: param } = useRouteParams("/key/[code]");
  const code = Number(param);
  const result = useSnapshot(state);
  const s = result.status === "ready" ? result.data : undefined;
  const picked = s?.appPicked ?? null;
  // "Change app": the app list is open for this key, and its pick replaces the app (the key stays).
  const [changing, setChanging] = useState(false);
  useEffect(() => {
    if (!changing || !picked) return;
    setChanging(false);
    void appPickedSeen();
    void setRemap(code, picked);
  }, [changing, picked]);
  const key = s?.remap.keys.find(k => k.code === code);
  if (!s || !key?.hold) return <Screen title="Hold a key" />;
  const id = key.hold.id;
  const t = thing(s, id);
  const cap = keyCap(code);
  const widget = id.startsWith("widget:") ? s.widgets.find(w => `widget:${w.slot}` === id) : undefined;
  return <Screen title={roomyTitle(t.name)} subtitle={`Hold ${key.cap}: ${t.does.charAt(0).toLowerCase()}${t.does.slice(1)}.`}>
    {cap && <Image src={cap} width={120} height={120} />}
    {t.tool?.shizuku && !ready(s) && <Needs what="Shizuku" />}
    <ActionOptions s={s} id={id} />
    {widget && <WidgetOptions widget={widget} />}
    {id.startsWith("app:") && <Section title="App">
      <Field label="Change app" onPress={() => void appPickedSeen().then(() => { setChanging(true); return pickApp(true); })}>{""}</Field>
    </Section>}
    <Section title="Key">
      <Field label="Change key" href={{ path: "/press/[action]/[from]", params: { action: id, from: String(code) } }}>{key.cap}</Field>
      <Field label="Remove" onPress={() => void removeShortcut(s, code).then(() => back())}>{""}</Field>
    </Section>
    <AlsoStart s={s} id={id} name={t.name} />
  </Screen>;
}
