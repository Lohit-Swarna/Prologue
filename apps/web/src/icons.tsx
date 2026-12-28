const paths = {
  search: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM20 20l-4-4',
  jobs: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  saved: 'M7 4h10v16l-5-4-5 4z',
  profile: 'M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM5 20c.5-3.500 3.500-5 7-5s6.500 1.500 7 5',
  practice: 'M5 5h14v11h-7l-4 4v-4H5zM9 9h6M9 12h4',
  microphone: 'M12 4a2.500 2.500 0 0 1 2.500 2.500v5a2.500 2.500 0 0 1-5 0v-5A2.500 2.500 0 0 1 12 4zM6 11a6 6 0 0 0 12 0M12 17v3',
  stop: 'M7 7h10v10H7z',
  settings: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 6v4M9 14v4',
  mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
  assistant: 'M12 4l1.900 5.100L19 11l-5.100 1.900L12 18l-1.900-5.100L5 11l5.100-1.900zM19 16v4M17 18h4',
  connections: 'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4',
  privacy: 'M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z',
  refresh: 'M19 12a7 7 0 1 1-2-5l2 2M19 4v5h-5',
  close: 'M6 6l12 12M18 6L6 18',
  back: 'M19 12H5M11 6l-6 6 6 6',
  out: 'M8 16l8-8M9 8h7v7',
  hide: 'M4 4l16 16M9 6c1-.4 2-.5 3-.5 5 0 8 4.500 9 6.500-.4 1-1.300 2.300-2.500 3.500M6 8c-1.500 1.200-2.500 2.800-3 4 1 2 4 6.500 9 6.500 1.300 0 2.500-.3 3.500-.8',
  code: 'M9 7l-5 5 5 5M15 7l5 5-5 5',
}
export type IconName = keyof typeof paths

export function Icon({ name, filled = false }: { name: IconName; filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" className="shrink-0" fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
  )
}

/** Dogear, the mascot: a page with a folded corner. Always presented as an AI, never as a person. */
export function Mascot({ size = 48, mood = 'idle' }: { size?: number; mood?: 'idle' | 'listening' | 'thinking' | 'speaking' }) {
  return (
    <svg className={`mascot ${mood} shrink-0`} viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <defs><linearGradient id="dawn" x1="0" y1="0" x2="0.300" y2="1"><stop offset="0" stopColor="#ff7a59" /><stop offset="1" stopColor="#ffc969" /></linearGradient></defs>
      <path d="M15 3h15.500L45 17.500V33a12 12 0 0 1-12 12H15A12 12 0 0 1 3 33V15A12 12 0 0 1 15 3z" fill="url(#dawn)" />
      <path d="M30.500 3v8.500a6 6 0 0 0 6 6H45z" fill="#fff3df" />
      <g className="eyes" fill="#2b1206"><rect x="15.500" y="20" width="4.500" height="10" rx="2.250" /><rect x="26" y="20" width="4.500" height="10" rx="2.250" /></g>
    </svg>
  )
}
