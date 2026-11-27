import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** Time zones the UI can show dates in; 'local' is the browser's own zone. */
export const TIME_ZONES = ['local', 'America/New_York', 'Europe/Chisinau', 'UTC'] as const
export type TimeZoneChoice = (typeof TIME_ZONES)[number]

type TimeZoneState = {
  zone: TimeZoneChoice
  setZone: (zone: TimeZoneChoice) => void
}

export const useTimeZone = create<TimeZoneState>()(
  persist(
    (set) => ({
      zone: 'local',
      setZone: (zone) => set({ zone }),
    }),
    { name: 'palm-time-zone' }
  )
)

/** IANA zone for Intl, or undefined for the browser's zone. */
export const currentTimeZone = (): string | undefined => {
  const z = useTimeZone.getState().zone
  return z === 'local' ? undefined : z
}
