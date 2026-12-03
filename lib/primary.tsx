import { Text } from "ink";

/**
 * The step's way forward ("Next: pick a key"), in orange like the mockup's button, so it doesn't read as one more plain row.
 * Ink has no filled button, so it's the accent colour at row size.
 */
export function Primary({ children, onPress }: { children: string; onPress: () => void }) {
  // The press goes on the Text: a pressable Stack draws its text as a plain row, dropping the tone (phone, 2026-12-03).
  return <Text tone="accent" onPress={onPress}>{children}</Text>;
}

/**
 * Step 2's Confirm (owner's mockup D): centred, orange while there's a key to save, and muted, doing nothing, until then, so
 * it visibly can't be pressed yet. Ink has no filled button, so it's text at row size, like [Primary].
 */
export function Confirm({ children, disabled, onPress }: { children: string; disabled: boolean; onPress: () => void }) {
  // On the Text, like step 2's list link: a pressable Stack lost the orange and the centring (phone, 2026-12-03).
  return <Text align="center" tone={disabled ? "muted" : "accent"} onPress={disabled ? undefined : onPress}>
    {children}
  </Text>;
}
