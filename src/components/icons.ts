export type IconName =
  | 'home'
  | 'cart'
  | 'tasks'
  | 'notes'
  | 'settings'
  | 'plus'
  | 'back'
  | 'chevron'
  | 'close'
  | 'trash'
  | 'edit'
  | 'share'
  | 'search'
  | 'calendar'
  | 'check'
  | 'undo'
  | 'download'
  | 'upload'
  | 'alert'
  | 'sparkles'
  | 'leaf'
  | 'clock'

export interface IconDef {
  paths: string[]
  circles?: Array<[number, number, number]>
}

export const ICONS: Record<IconName, IconDef> = {
  home: {
    paths: ['M3 10.8 12 3.5l9 7.3', 'M5.2 9.6V20.5h13.6V9.6', 'M9.6 20.5v-6h4.8v6'],
  },
  cart: {
    paths: ['M3 4h2.2l2.3 10.4a1 1 0 0 0 1 .8h8.7a1 1 0 0 0 1-.8L20 8H6.1'],
    circles: [
      [9.4, 19.6, 1.3],
      [17.2, 19.6, 1.3],
    ],
  },
  tasks: {
    paths: ['M8.4 12.2 11 14.8l4.8-5.4'],
  },
  notes: {
    paths: ['M6 3.5h8l4 4v13H6z', 'M14 3.5v4h4', 'M9 12.5h6', 'M9 16.5h4'],
  },
  settings: {
    paths: ['M4 7h8', 'M17 7h3', 'M4 12h3', 'M12 12h8', 'M4 17h8', 'M17 17h3'],
    circles: [
      [14.5, 7, 2.1],
      [9.5, 12, 2.1],
      [14.5, 17, 2.1],
    ],
  },
  plus: { paths: ['M12 5v14', 'M5 12h14'] },
  back: { paths: ['M19 12H5', 'm11 6-6 6 6 6'] },
  chevron: { paths: ['m9.5 6 6 6-6 6'] },
  close: { paths: ['M6 6l12 12', 'M18 6 6 18'] },
  trash: {
    paths: ['M4 7h16', 'M9.5 7V4.2h5V7', 'M6.5 7l.9 12.8h9.2L17.5 7', 'M10.2 11v5', 'M13.8 11v5'],
  },
  edit: { paths: ['M4 20h4.2L19.4 8.8l-4.2-4.2L4 15.8z', 'm13.6 6.2 4.2 4.2'] },
  share: {
    paths: ['m8.3 10.7 6.6-3.5', 'm8.3 13.3 6.6 3.5'],
    circles: [
      [6, 12, 2.4],
      [17, 6, 2.4],
      [17, 18, 2.4],
    ],
  },
  search: {
    paths: ['m20.2 20.2-3.7-3.7'],
    circles: [[11, 11, 6.8]],
  },
  calendar: {
    paths: ['M4 9.5h16', 'M8.2 3.5v3.4', 'M15.8 3.5v3.4'],
  },
  check: { paths: ['m5 12.6 4.5 4.5L19 7.2'] },
  undo: { paths: ['M9 14 4 9l5-5', 'M4 9h10.2a5.6 5.6 0 0 1 0 11.2H11'] },
  download: { paths: ['M12 4v11', 'm8 11 4 4 4-4', 'M5 20h14'] },
  upload: { paths: ['M12 16V5', 'm8 9 4-4 4 4', 'M5 20h14'] },
  alert: { paths: ['M12 3.8 2.9 19.6h18.2z', 'M12 10v4', 'M12 16.8h.01'] },
  sparkles: {
    paths: [
      'm11 3.5 1.7 4.5 4.5 1.7-4.5 1.7L11 15.9l-1.7-4.5-4.5-1.7 4.5-1.7z',
      'M18.5 14.5v4',
      'M16.5 16.5h4',
      'M18 4v2.4',
      'M16.8 5.2h2.4',
    ],
  },
  leaf: {
    paths: [
      'M20 4c-9.2 0-14 4.3-14 10.2A6 6 0 0 0 12 20c6.2 0 8-7.3 8-16z',
      'M4 20.5c2.2-5 5.2-8 10.2-10.2',
    ],
  },
  clock: { paths: ['M12 7.5V12l3 2'], circles: [[12, 12, 8.2]] },
}

/** Emoji shortcuts shown in creation sheets. */
export const LIST_EMOJI = ['🛒', '🧺', '🧴', '🎁', '🍎', '🏠', '🐶', '💊', '✨'] as const
export const GOAL_EMOJI = ['🎯', '🏃', '📚', '🧹', '💼', '🍳', '🧘', '💧', '✨'] as const
