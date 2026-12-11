import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'

export async function tapHaptic() {
  try {
    await Haptics.impact({ style: ImpactStyle.Light })
  } catch {
    // Ignore on web browsers
  }
}

export async function successHaptic() {
  try {
    await Haptics.notification({ type: NotificationType.Success })
  } catch {
    // Ignore on web browsers
  }
}