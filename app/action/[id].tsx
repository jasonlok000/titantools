import { Screen, Section, Toggle, useRouteParams, useSnapshot } from "ink";
import { ready, set, state } from "../../lib/titantools";
import { Needs, StartWith, actionStatus, actions } from "../../lib/actions";
import { LayoutOptions } from "../../lib/layout";
import { NightOptions } from "../../lib/nightOptions";
import { Note } from "../../lib/note";

/** What each action does, in one line. */
const about: Record<string, string> = {
  layout: "Flips between phone layout and tablet layout.",
  rotate: "Turns the screen between portrait and landscape, and keeps it there.",
  flashlight: "Turns the flashlight on or off.",
  night: "Turns on Night Light, and more if you like. The next press puts it all back.",
  playpause: "Plays or pauses what last played.",
  kill: "Fully closes the app you're in.",
};

/** One action (#13): its switch, its own options, and every way to start it. */
export default function ActionPage() {
  const { id } = useRouteParams("/action/[id]");
  const result = useSnapshot(state);
  const a = actions.find(x => x.id === id);
  if (result.status !== "ready" || !a) return <Screen title={a?.name ?? "Action"} />;
  const s = result.data;
  const on = s[a.tool].on;
  return <Screen title={a.name} subtitle={about[a.id]}>
    <Section title={a.name}>
      <Toggle label="On" subtitle={actionStatus(s, a)} value={on} onChange={value => void set(a.setting, value)} />
      {on && a.shizuku && !ready(s) && <Needs what="Shizuku" />}
    </Section>
    {a.id === "layout" && <LayoutOptions scale={s.scale} />}
    {a.id === "night" && <NightOptions s={s} />}
    {!on && <Note>Turn it on, then start it any of these ways.</Note>}
    <StartWith s={s} hold={`do:${a.id}`} on={on} helper={s.helpers.find(h => h.tool === a.tool)}
      shortcut={{ action: a.id, label: a.name }} />
  </Screen>;
}
