/**
 * A refresh that never drops a change. Ink's resource.refresh() hands back the load already running, so a change that arrives
 * mid-load would only get that load, which read the state from before the change: Home could stay on "Starting…" for the light
 * until something else changed. This runs the loads one after another instead: a change during a load (or a load that was
 * already running when the change came, started by someone else) means one more load after it.
 *
 * [load] starts a load, or joins the one running; [loading] says whether one is running now. Pure, for tests/logic/refresh.test.ts.
 */
export function refreshLoop(load: () => Promise<void>, loading: () => boolean): () => Promise<void> {
  let running: Promise<void> | null = null;
  let again = false;
  return () => {
    again = true;
    if (running) return running;
    running = (async () => {
      try {
        while (again) {
          // A load running now started before this change, so it may have missed it: one more after it.
          const joined = loading();
          again = false;
          await load();
          if (joined) again = true;
        }
      } finally {
        running = null;
      }
    })();
    return running;
  };
}
