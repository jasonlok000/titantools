import { useEffect } from "react";
import { Row, Screen, navigate, useSnapshot } from "ink";
import { apps, moreHoriz } from "ink/icons";
import { appPickedSeen, pickApp, state } from "../lib/titantools";
import { tiles } from "../lib/actions";

/** "Step 2 of 2: press the key" for [action], new (from 0). */
const toKey = (action: string) => navigate({ path: "/press/[action]/[from]", params: { action, from: "0" } });

/**
 * Hold a key, step 1 of 2: what should it do? Big tiles, each with one literal line. Actions with settings open them first;
 * Flashlight and Play or pause go straight to the key. Open an app shows your apps; More things has everything else.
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
    <Row titleIcon={moreHoriz} title="More things" subtitle="Key light, close the app, widget buttons, Wi-Fi, volume, screenshot and more"
      wrapSubtitle href="/more-things" />
  </Screen>;
}
