export type Tone = 'sage' | 'peach' | 'butter' | 'sky' | 'lilac' | 'rose'

export type ThemeId = 'cream' | 'blush' | 'night' | 'sky' | 'lavender'

export interface ShoppingItem {
  id: string
  name: string
  emoji: string
  picked: boolean
  qty: number
  unitPrice: number
  createdAt: number
  pickedAt: number | null
}

export interface ShoppingList {
  id: string
  name: string
  emoji: string
  tone: Tone
  createdAt: number
  completedAt: number | null
  items: ShoppingItem[]
}

export interface Todo {
  id: string
  text: string
  done: boolean
  createdAt: number
  doneAt: number | null
  dueDate: string | null
}

export interface Goal {
  id: string
  title: string
  emoji: string
  createdAt: number
  completedAt: number | null
  dueDate: string | null
  todos: Todo[]
}

export interface Note {
  id: string
  text: string
  createdAt: number
  updatedAt: number
}

export interface Settings {
  theme: ThemeId
  reduceMotion: boolean
}

export interface BackupFile {
  app: 'little-everyday-v2'
  schema: 1
  exportedAt: number
  data: {
    shopping: ShoppingList[]
    tasks: Goal[]
    notes: Note[]
    settings: Settings
  }
}

export type RouteName =
  | 'home'
  | 'shopping'
  | 'tasks'
  | 'notes'
  | 'settings'
  | `shopping/${string}`
  | `tasks/${string}`

export type Result<T> = { ok: true; value: T } | { ok: false; error: string }
