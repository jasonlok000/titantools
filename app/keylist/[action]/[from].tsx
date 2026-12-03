import { Screen, SettingsChoices, navigate, useRouteParams, useSnapshot } from "ink";
import { state } from "../../../lib/titantools";
import { saveShortcut, thing } from "../../../lib/actions";
import { Note } from "../../../lib/note";

/** Step 2's "Pick it from a list instead": every key that can hold an action, for when Accessibility is off or a key won't catch. */
export default function KeyList() {
  const { action, from } = useRouteParams("/keylist/[action]/[from]");
  const result = useSnapshot(state);
  if (result.status !== "ready") return <Screen title="Pick a key" />;
  const s = result.data;
  const options = s.remap.keys.map(k => ({
    value: String(k.code),
    label: k.hold && k.hold.id !== action ? `${k.name} (now: ${thing(s, k.hold.id).name})` : k.name,
  }));
  const current = s.remap.keys.find(k => k.code === Number(from))?.code ?? 0;
  return <Screen title="Pick a key" subtitle={`For ${thing(s, action).name}.`}>
    <Note>Step 2 of 2. A key that does something else does this instead.</Note>
    <SettingsChoices value={String(current)} options={options}
      onChange={value => void saveShortcut(s, Number(value), action, Number(from)).then(() => navigate("/keys"))} />
  </Screen>;
}
