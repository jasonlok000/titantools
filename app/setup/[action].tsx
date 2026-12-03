import { Screen, navigate, useRouteParams, useSnapshot } from "ink";
import { ready, state } from "../../lib/titantools";
import { Needs, roomyTitle, thing } from "../../lib/actions";
import { ActionOptions, explain } from "../../lib/options";
import { Note } from "../../lib/note";
import { Primary } from "../../lib/primary";

/** Hold a key, step 1 of 2, for an action with settings (Rotate the screen, Night mode, Phone or tablet layout): its settings, then the key. */
export default function Setup() {
  const { action } = useRouteParams("/setup/[action]");
  const result = useSnapshot(state);
  if (result.status !== "ready") return <Screen title="Step 1 of 2" />;
  const s = result.data;
  const t = thing(s, action);
  return <Screen title={roomyTitle(t.name)} subtitle={explain[action]}>
    <Note>Step 1 of 2</Note>
    {t.tool?.shizuku && !ready(s) && <Needs what="Shizuku" />}
    <ActionOptions s={s} id={action} />
    <Primary onPress={() => navigate({ path: "/press/[action]/[from]", params: { action, from: "0" } })}>Next: pick a key</Primary>
  </Screen>;
}
