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
