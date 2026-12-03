import { Field, Image, Screen, Section, back, useRouteParams, useSnapshot } from "ink";
import { ready, state } from "../../lib/titantools";
import { AlsoStart, Needs, removeShortcut, thing } from "../../lib/actions";
import { ActionOptions } from "../../lib/options";
import { WidgetOptions } from "../../lib/widgetOptions";
import { keyCap } from "../../lib/keycaps";

/** One shortcut: its key, its settings if it has any, Change key, Remove, and the other ways to start it. */
export default function Shortcut() {
  const { code: param } = useRouteParams("/key/[code]");
  const code = Number(param);
  const result = useSnapshot(state);
  const s = result.status === "ready" ? result.data : undefined;
  const key = s?.remap.keys.find(k => k.code === code);
  if (!s || !key?.hold) return <Screen title="Hold a key" />;
  const id = key.hold.id;
  const t = thing(s, id);
  const cap = keyCap(code);
  const widget = id.startsWith("widget:") ? s.widgets.find(w => `widget:${w.slot}` === id) : undefined;
  return <Screen title={t.name} subtitle={`Hold ${key.cap}: ${t.does.charAt(0).toLowerCase()}${t.does.slice(1)}.`}>
    {cap && <Image src={cap} width={120} height={120} />}
    {t.tool?.shizuku && !ready(s) && <Needs what="Shizuku" />}
    <ActionOptions s={s} id={id} />
    {widget && <WidgetOptions widget={widget} />}
    <Section title="Key">
      <Field label="Change key" href={{ path: "/press/[action]/[from]", params: { action: id, from: String(code) } }}>{key.cap}</Field>
      <Field label="Remove" onPress={() => void removeShortcut(s, code).then(() => back())}>{""}</Field>
    </Section>
    <AlsoStart s={s} id={id} name={t.name} />
  </Screen>;
}
