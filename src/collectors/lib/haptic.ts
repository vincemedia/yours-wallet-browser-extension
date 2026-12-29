let enabled = () => true;
export function setHapticPreference(preference: () => boolean) {
  enabled = preference;
}
export function haptic(ms = 8) {
  if (enabled()) navigator.vibrate?.(ms);
}
