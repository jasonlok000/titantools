import { useEffect } from "react";
import { Row, Screen, navigate, useSnapshot } from "ink";
import { apps, widgets } from "ink/icons";
import { appPickedSeen, pickApp, state } from "../lib/titantools";
import { more, tiles } from "../lib/actions";

/** "Step 2 of 2: press a key" for [action], new (from 0). */
const toKey = (action: string) => navigate({ path: "/press/[action]/[from]", params: { action, from: "0" } });

/**
 * Hold a key, step 1 of 2: what should it do? One list of everything, each with its icon and one literal line: the main
 * actions, Open an app, then the rest (no More things page). Actions with settings open them first; the rest go straight to
 * the key. Open an app shows your apps; Widget button shows your widget buttons.
 */
export default function Add() {
  const result = useSnapshot(state);
  const picked = result.status === "ready" ? result.data.appPicked : null;
  // An app picked in the app list: on to its key.
  useEffect(() => {
    if (!picked) return;
    void appPickedSeen();
    toKey(picked);
  }, [picked]);
  return <Screen title="What should it do?" subtitle="Step 1 of 2">
    {tiles.map(t => <Row key={t.id} titleIcon={t.icon} title={t.name} subtitle={t.tile} wrapSubtitle
      onPress={() => t.settings ? navigate({ path: "/setup/[action]", params: { action: t.id } }) : toKey(t.id)} />)}
    <Row titleIcon={apps} title="Open an app" subtitle="Pick any app on your phone" wrapSubtitle onPress={() => void pickApp()} />
    {more.slice(0, 2).map(t => <Row key={t.id} titleIcon={t.icon} title={t.name} subtitle={t.does} wrapSubtitle onPress={() => toKey(t.id)} />)}
    <Row titleIcon={widgets} title="Widget button" subtitle="Presses a button on a widget, like a door opener or a smart plug" wrapSubtitle href="/widgets" />
    {more.slice(2).map(t => <Row key={t.id} titleIcon={t.icon} title={t.name} subtitle={t.does} wrapSubtitle onPress={() => toKey(t.id)} />)}
  </Screen>;
}
