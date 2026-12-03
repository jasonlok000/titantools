// lib/refresh.ts: a change that arrives while the state loads is never lost (the light's "Starting…" that stayed on Home).
import { expect, test } from "bun:test";
import { refreshLoop } from "../../lib/refresh";

/** A stand-in for Ink's resource: refresh() joins the load running, like resource.ts does. Each load reads [source]. */
function fakeResource() {
  const world = { source: 0, shown: -1, loads: 0 };
  let pending: Promise<void> | null = null;
  let finish: (() => void) | null = null;
  const release = () => { const f = finish; finish = null; f?.(); };
  const refresh = () => {
    if (pending) return pending;
    world.loads++;
    const read = world.source;
    pending = new Promise<void>(resolve => { finish = resolve; }).then(() => { world.shown = read; pending = null; });
    return pending;
  };
  return { world, refresh, release, loading: () => pending !== null };
}

const tick = () => new Promise(resolve => setTimeout(resolve, 0));

/** Lets every load finish, one after another, until none is left. */
async function settle(r: ReturnType<typeof fakeResource>) {
  for (let i = 0; i < 20; i++) { r.release(); await tick(); }
}

test("a change during a load gets a load of its own", async () => {
  const r = fakeResource();
  const refreshState = refreshLoop(r.refresh, r.loading);
  void refreshState();
  r.world.source = 1; // the light starts while the first load runs
  void refreshState();
  await settle(r);
  expect(r.world.shown).toBe(1);
  expect(r.world.loads).toBe(2);
});

test("a load someone else started is followed by one more", async () => {
  const r = fakeResource();
  const refreshState = refreshLoop(r.refresh, r.loading);
  void r.refresh(); // Home opening starts a load
  r.world.source = 1;
  void refreshState(); // the change comes in during it
  await settle(r);
  expect(r.world.shown).toBe(1);
});

test("many changes during one load: just one more load", async () => {
  const r = fakeResource();
  const refreshState = refreshLoop(r.refresh, r.loading);
  void refreshState();
  for (let i = 1; i <= 5; i++) { r.world.source = i; void refreshState(); }
  await settle(r);
  expect(r.world.shown).toBe(5);
  expect(r.world.loads).toBe(2);
});

test("a quiet refresh loads once", async () => {
  const r = fakeResource();
  const refreshState = refreshLoop(r.refresh, r.loading);
  const done = refreshState();
  await settle(r);
  await done;
  expect(r.world.loads).toBe(1);
});
