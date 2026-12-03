import { Row, Screen, navigate } from "ink";
import { widgets } from "ink/icons";
import { more } from "../lib/actions";

/** Hold a key, step 1 of 2: everything that isn't a tile, as one plain list, each with one literal line. */
export default function MoreThings() {
  return <Screen title="More things" subtitle="Step 1 of 2">
    {more.slice(0, 2).map(t => <Row key={t.id} titleIcon={t.icon} title={t.name} subtitle={t.does} wrapSubtitle
      onPress={() => navigate({ path: "/press/[action]/[from]", params: { action: t.id, from: "0" } })} />)}
    <Row titleIcon={widgets} title="Widget button" subtitle="Presses a button on a widget, like a door opener or a smart plug" wrapSubtitle href="/widgets" />
    {more.slice(2).map(t => <Row key={t.id} titleIcon={t.icon} title={t.name} subtitle={t.does} wrapSubtitle
      onPress={() => navigate({ path: "/press/[action]/[from]", params: { action: t.id, from: "0" } })} />)}
  </Screen>;
}
