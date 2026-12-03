import { Stack, Text } from "ink";

/**
 * The step's way forward ("Next: pick a key"), in orange like the mockup's button, so it doesn't read as one more plain row.
 * Ink has no filled button, so it's the accent colour at row size.
 */
export function Primary({ children, onPress }: { children: string; onPress: () => void }) {
  return <Stack onPress={onPress} haptic accessibilityLabel={children}>
    <Text tone="accent">{children}</Text>
  </Stack>;
}

/**
 * Step 2's Confirm (owner's mockup D): centred, orange while there's a key to save, and muted, doing nothing, until then, so
 * it visibly can't be pressed yet. Ink has no filled button, so it's text at row size, like [Primary].
 */
export function Confirm({ children, disabled, onPress }: { children: string; disabled: boolean; onPress: () => void }) {
  return <Stack align="center" onPress={disabled ? undefined : onPress} haptic={!disabled} disabled={disabled} accessibilityLabel={children}>
    <Text tone={disabled ? "muted" : "accent"}>{children}</Text>
  </Stack>;
}
