import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Field, Icon, Screen, Section, Stack, Text, navigate, useRouteParams, useSnapshot } from "ink";
import { keyboard } from "ink/icons";
import { captureStart, captureStop, installHelper, onKeyPressed, open, state, type Capture, type Pressed, type State } from "../../../lib/titantools";
import { Needs, already, helperFor, saveShortcut, thing, toolOn } from "../../../lib/actions";
import { Note } from "../../../lib/note";

/** What step 2 says back: a key already used, a key that can't hold anything, or the side button. */
type Card =
  | { kind: "used"; code: number; cap: string; now: string }
  | { kind: "other"; name: string }
  | { kind: "side" };

/** A card that says what happened, with its buttons. */
function Answer({ heading, children }: { heading: string; children?: ReactNode }) {
  return <Stack gap={24}>
    <Text tone="accent">{heading}</Text>
    {children}
  </Stack>;
}

/** The capture runs out 30 seconds after it was last renewed (KeyCapture): the page renews it while it's open and in front. */
const RENEW_MILLIS = 5_000;

/**
 * Hold a key, step 2 of 2: press the key you want. While this page is in front, TitanTools' Accessibility service takes the
 * next key press (Back and Square too) and says which it was. It stops on the press, when the page closes or is covered, when
 * TitanTools isn't in front, and by itself 30 seconds after the page last renewed it. [from] is the key a "Change key" moves
 * from, or 0 for a new shortcut.
 */
export default function PressKey() {
  const { action, from: fromParam } = useRouteParams("/press/[action]/[from]");
  const from = Number(fromParam);
  const result = useSnapshot(state);
  const s = result.status === "ready" ? result.data : undefined;
  const latest = useRef<State | undefined>(s);
  latest.current = s;
  const [capture, setCapture] = useState<Capture | null>(null);
  const [card, setCard] = useState<Card | null>(null);
  const [helperWanted, setHelperWanted] = useState(false);

  const save = async (code: number) => {
    const now = latest.current;
    if (!now) return;
    await saveShortcut(now, code, action, from);
    navigate("/keys");
  };

  const pressed = (key: Pressed) => {
    const now = latest.current;
    if (!now) return;
    if (key.kind === "side") return setCard({ kind: "side" });
    if (key.kind === "other") return setCard({ kind: "other", name: key.name });
    const hold = now.remap.keys.find(k => k.code === key.code)?.hold;
    if (hold && hold.id !== action && key.code !== from) {
      return setCard({ kind: "used", code: key.code, cap: key.name, now: already(thing(now, hold.id)) });
    }
    void save(key.code);
  };

  // Take the next key while no card shows. React hides a covered page's effects, so this also stops while another page is on top.
  useEffect(() => {
    if (card) return;
    let done = false;
    const stopListening = onKeyPressed(key => { if (!done) pressed(key); });
    const renew = () => void captureStart().then(c => { if (!done) setCapture(c); }).catch(() => undefined);
    renew();
    const timer = setInterval(renew, RENEW_MILLIS);
    return () => {
      done = true;
      clearInterval(timer);
      stopListening();
      void captureStop();
    };
  }, [card]);

  // "Add it, then open Shortcut keys": once its little app is installed, open Shortcut keys.
  const helper = s ? helperFor(s, action) : undefined;
  useEffect(() => {
    if (!helperWanted || !helper?.installed) return;
    setHelperWanted(false);
    void open("shortcutKeys");
  }, [helperWanted, helper?.installed]);

  if (!s) return <Screen title="Now press the key you want" />;
  const t = thing(s, action);
  const another = () => setCard(null);
  const listHref = { path: "/keylist/[action]/[from]", params: { action, from: fromParam } } as const;

  return <Screen title="Now press the key you want" subtitle="Just press it once now. You'll hold it later.">
    <Note>Step 2 of 2</Note>
    {card?.kind === "used" && <Answer heading={`${card.cap} already ${card.now}`}>
      <Note>{`Use ${card.cap} for ${t.name} instead?`}</Note>
      <Button onPress={() => void save(card.code)}>{`Use ${card.cap}`}</Button>
      <Button onPress={another}>Press another key</Button>
    </Answer>}
    {card?.kind === "other" && <Answer heading={`${card.name} can't do this`}>
      <Note>Android keeps volume, Home and power for itself. Try a letter, Space or Back.</Note>
      <Button onPress={another}>Press another key</Button>
    </Answer>}
    {card?.kind === "side" && <Answer heading="The side button">
      {helper
        ? <Note>{`Your phone sets the side button itself, in Settings › Shortcut keys. TitanTools adds a little "${helper.label}" app you can pick there.`}</Note>
        : action.startsWith("app:")
          ? <Note>{`Your phone sets the side button itself, in Settings › Shortcut keys. Pick the app there.`}</Note>
          : <Note>Your phone sets the side button itself, in Settings › Shortcut keys. TitanTools can't put this one there, so pick another key for it.</Note>}
      {helper && <Button onPress={() => void toolOn(s, action).then(() => {
        if (helper.installed) return open("shortcutKeys");
        setHelperWanted(true);
        return installHelper(helper.packageName);
      })}>Add it, then open Shortcut keys</Button>}
      {!helper && action.startsWith("app:") && <Button onPress={() => void open("shortcutKeys")}>Open Shortcut keys</Button>}
      <Button onPress={another}>Press another key</Button>
    </Answer>}
    {!card && <Stack align="center" gap={20}>
      <Icon name={keyboard} size={110} tone="muted" />
      {capture === "off" && <Text align="center">Turn on TitanTools in Accessibility first, so it can catch the key, or pick it from a list.</Text>}
    </Stack>}
    {!card && capture === "off" && <Needs what="Accessibility" />}
    <Section title="Keys you can use">
      <Note>Any letter, Space, Enter, Backspace, Shift, Alt, Sym, fn, Back and Square.</Note>
    </Section>
    <Section title="Not these">
      <Note>Home, volume, power, and the side button. Numbers and symbols are the letter keys, so pick the letter.</Note>
    </Section>
    <Field label="The side button" onPress={() => setCard({ kind: "side" })}>{""}</Field>
    <Button href={listHref}>Pick it from a list instead</Button>
  </Screen>;
}
