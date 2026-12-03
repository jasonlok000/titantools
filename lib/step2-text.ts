/**
 * Every word step 2 of Hold a key shows ("Press a key", app/press/[action]/[from].tsx), in one place so the wording can be
 * swapped without touching the screen. [action] is what step 1 picked, [key] the key's name on its cap, [taken] what that key
 * does now ("opens Camera"), and [helper] the action's little TT app ("TT - Flashlight").
 */
export const step2Text = {
  title: "Press a key",
  subtitle: (action: string) => `Step 2 of 2 · ${action}`,

  /** Under the keyboard picture. */
  listening: "Waiting for a key…",
  pressAnother: "Press another key to change it",
  result: (key: string, action: string) => `Hold ${key} for ${action}`,
  taken: (key: string, taken: string, action: string) => `${key} ${taken} now. Confirm swaps it to ${action}.`,
  /** A key Android keeps for itself (volume, Home, power), or the side button. Not F's wording yet. */
  cantUse: (name: string) => `${name} can't hold a shortcut. Try a letter, Space or Back.`,
  sideButton: "The side button is set in your phone's Shortcut keys. To start this from it, use Trigger it with other apps below.",
  sideButtonNoHelper: "The side button is set in your phone's Shortcut keys, not here. Pick another key for this.",
  /** Accessibility is off, so no key can be caught. Not F's wording yet. */
  accessibilityOff: "Turn on TitanTools in Accessibility first, so it can catch the key, or pick it from the list.",

  showList: "Or pick from a list ›",
  hideList: "Hide the list ˄",

  confirm: "Confirm",

  /** The usable keys, one line at the bottom. */
  keys: "Any letter works, plus Space, Enter, Backspace, Shift, Alt, Sym, fn, Back and Square. Home, volume and power don't.",

  /** Trigger it with other apps: the action's little TT app, added in place. */
  otherApps: "Trigger it with other apps",
  addIt: "Add it",
  added: "Added",
  beforeAdding: (helper: string) =>
    `Add a small app called ${helper}. Then your phone's side button, your home screen or apps like Key Mapper can start it.`,
  afterAdding: (helper: string) =>
    `${helper} is ready. Set it on the side button, put it on your home screen, or use it in Key Mapper.`,
  /** Opens Settings › Shortcut keys (Field adds the ›). */
  setSideButton: "Set the side button",
} as const;
