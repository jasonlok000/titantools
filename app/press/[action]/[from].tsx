import { useEffect, useRef, useState } from "react";
import { Field, Image, Screen, Section, Stack, Text, navigate, useRouteParams, useSnapshot } from "ink";
import listen from "../../../assets/listen.png";
import { captureStart, captureStop, installHelper, onKeyPressed, open, state, type Capture, type Pressed, type State } from "../../../lib/titantools";
import { Needs, already, helperFor, saveShortcut, thing, toolOn } from "../../../lib/actions";
import { keyCap } from "../../../lib/keycaps";
import { NOTE_SIZE, Note } from "../../../lib/note";
import { Confirm } from "../../../lib/primary";
import { step2Text as words } from "../../../lib/step2-text";

/** What the last press said: a key to confirm, a key Android keeps for itself, or the side button. */
type Picked =
  | { kind: "key"; code: number; cap: string }
  | { kind: "other"; name: string }
  | { kind: "side" };

/** The capture runs out 30 seconds after it was last renewed (KeyCapture): the page renews it while it's open and in front. */
const RENEW_MILLIS = 5_000;
/** The listening picture's size (assets/listen.png), and where the pressed key's cap sits on it: its bottom right, on the ring. */
const PICTURE = 240;
const CAP = { x: 0.6, y: 0.6, width: 0.4, height: 0.4 };
/** Key caps per line in the list, and their size. */
const PER_LINE = 6;
const LIST_CAP = 90;

/**
 * Hold a key, step 2 of 2 (owner's mockup D), one screen. While it's open and in front, TitanTools' Accessibility service takes
 * every key press (Back and Square too) and says which it was: the key shows on the picture and waits for Confirm, and another
 * press replaces it. Nothing is saved until Confirm. The capture ends when the page closes or is covered, when TitanTools isn't
 * in front, and by itself 30 seconds after the page last renewed it. "Or pick from a list" opens the keys in place, and "Trigger
 * it with other apps" adds the action's little TT app in place. [from] is the key a "Change key" moves from, or 0 for a new one.
 */
export default function PressKey() {
  const { action, from: fromParam } = useRouteParams("/press/[action]/[from]");
  const from = Number(fromParam);
  const result = useSnapshot(state);
  const s = result.status === "ready" ? result.data : undefined;
  const latest = useRef<State | undefined>(s);
  latest.current = s;
  const [capture, setCapture] = useState<Capture | null>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const renewNow = useRef<(() => void) | null>(null);

  // Listen the whole time the page is open and in front: a press is shown, not saved, and the capture keeps running for the
  // next one. React hides a covered page's effects, so this also stops while another page is on top.
  useEffect(() => {
    let done = false;
    const stopListening = onKeyPressed((key: Pressed) => {
      if (done) return;
      if (key.kind === "side") setPicked({ kind: "side" });
      else if (key.kind === "other") setPicked({ kind: "other", name: key.name });
      else setPicked({ kind: "key", code: key.code, cap: key.name });
    });
    const renew = () => void captureStart().then(c => { if (!done) setCapture(c); }).catch(() => undefined);
    renew();
    renewNow.current = renew;
    const timer = setInterval(renew, RENEW_MILLIS);
    return () => {
      done = true;
      renewNow.current = null;
      clearInterval(timer);
      stopListening();
      void captureStop();
    };
  }, []);
  // Back from Android's install prompt or Shortcut keys, TitanTools reads its state again: listen again at once, not up to
  // five seconds later, so the first key pressed isn't missed (or Back taken as leaving).
  useEffect(() => renewNow.current?.(), [s]);

  if (!s) return <Screen title={words.title} />;
  const t = thing(s, action);
  const helper = helperFor(s, action);
  const key = picked?.kind === "key" ? picked : undefined;
  const holder = key && key.code !== from ? s.remap.keys.find(k => k.code === key.code)?.hold : undefined;
  const taken = holder && holder.id !== action ? already(thing(s, holder.id)) : undefined;
  const cap = key ? keyCap(key.code) : undefined;

  const confirm = async () => {
    const now = latest.current;
    if (!now || !key || saving) return;
    setSaving(true);
    try {
      await saveShortcut(now, key.code, action, from);
      navigate("/keys");
    } finally {
      setSaving(false);
    }
  };

  const lines: (typeof s.remap.keys)[] = [];
  for (let i = 0; i < s.remap.keys.length; i += PER_LINE) lines.push(s.remap.keys.slice(i, i + PER_LINE));

  return <Screen title={words.title} subtitle={words.subtitle(t.name)}>
    <Stack align="center" gap={16}>
      <Image src={listen} width={PICTURE} height={PICTURE} overlay={cap ? { src: cap, ...CAP } : undefined} />
      {capture === "off"
        ? <Text align="center" tone="muted">{words.accessibilityOff}</Text>
        : <Text align="center" tone="accent" size={NOTE_SIZE}>{key ? words.pressAnother : words.listening}</Text>}
      {key && <Text align="center">{words.result(key.cap, t.name)}</Text>}
      {taken && key && <Text align="center" size={NOTE_SIZE}>{words.taken(key.cap, taken, t.name)}</Text>}
      {picked?.kind === "other" && <Text align="center" tone="muted" size={NOTE_SIZE}>{words.cantUse(picked.name)}</Text>}
      {picked?.kind === "side" &&
        <Text align="center" tone="muted" size={NOTE_SIZE}>{helper ? words.sideButton : words.sideButtonNoHelper}</Text>}
    </Stack>
    {capture === "off" && <Needs what="Accessibility" />}
    <Text align="center" tone="accent" onPress={() => setListOpen(!listOpen)}>{listOpen ? words.hideList : words.showList}</Text>
    {listOpen && <Stack gap={12}>
      {lines.map(line => <Stack key={line[0].code} axis="horizontal" gap={12}>
        {line.map(k => {
          const image = keyCap(k.code);
          return image && <Stack key={k.code} onPress={() => setPicked({ kind: "key", code: k.code, cap: k.cap })} haptic
            accessibilityLabel={k.name} accessibilitySelected={key?.code === k.code}>
            <Image src={image} width={LIST_CAP} height={LIST_CAP} />
          </Stack>;
        })}
      </Stack>)}
    </Stack>}
    <Confirm disabled={!key || saving} onPress={() => void confirm()}>{words.confirm}</Confirm>
    {helper && <Section title={words.otherApps}>
      <Field label={helper.label} onPress={helper.installed ? undefined
        : () => void toolOn(s, action).then(() => installHelper(helper.packageName))}>{helper.installed ? words.added : words.addIt}</Field>
      <Note>{helper.installed ? words.afterAdding(helper.label) : words.beforeAdding(helper.label)}</Note>
      {helper.installed && <Field label={words.setSideButton}
        onPress={() => void toolOn(s, action).then(() => open("shortcutKeys"))}>{""}</Field>}
    </Section>}
    <Note>{words.keys}</Note>
  </Screen>;
}
