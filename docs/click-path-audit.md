# Click-path audit — ของจด v2

Scope: full app (launch audit) over every interactive touchpoint in
`src/App.vue`, `src/views/*`, `src/components/BaseSheet.vue`,
`src/components/ToastHost.vue`, and the Pinia stores.

Method: follow the `click-path-audit` skill — map every store action's writes
and resets first, then trace each handler call-by-call and compare the final
state with what the label promises.

## 1. State stores

```
STORE: shopping (src/stores/shopping.ts)
  commit(next)                 → sets: lists, persists to little-everyday-v2.shopping.v1; marks storage failure on write error
  addList / addItem / toggleItem / updateItem / updateListMeta / completeList / reopenList
                               → sets: lists via immutable domain helpers; no resets of other state
  removeList / removeItem / clearPicked
                               → sets: lists (removes entity)
  restoreItems / restoreList   → granular undo: re-inserts removed entity only (does not touch later edits)
  restoreSnapshot              → sets: lists to an old snapshot (legacy full rollback; no longer used by views)
  replaceAll                   → sets: lists from backup / legacy import / reset

STORE: tasks (src/stores/tasks.ts)
  same shape as shopping: commit → goals + little-everyday-v2.tasks.v1
  restoreTodos / restoreGoal   → granular undo
  restoreSnapshot              → legacy full rollback (not used by views)

STORE: notes (src/stores/notes.ts)
  commit → notes + little-everyday-v2.notes.v1
  restoreNote → granular undo; restoreSnapshot unchanged

STORE: settings (src/stores/settings.ts)
  setTheme / setReduceMotion / replaceSettings → sets settings, applies html[data-theme] / data-reduce-motion, persists
  apply() runs on store creation (painted before first frame)

STORE: toast (src/stores/toast.ts)
  show(msg, opts) → sets toast, clears previous timer (one toast at a time; new toast replaces old)
  dismiss()       → clears toast + timer
  runAction()     → dismiss() FIRST, then invokes captured onAction (so actions may safely show a new toast)

STORE: storageStatus (module refs)
  checkStorage()      → sets storageAvailable from probe
  markStorageFailure()→ sets storageAvailable = false (never auto-reverts until reload)

DANGEROUS RESETS: none. No action resets state it does not own; route state lives
only in useHashRoute and no store action writes it.
```

## 2. Touchpoints traced

| Touchpoint | Handler | Verdict |
| --- | --- | --- |
| Top bar / bottom nav links | native hash anchors → `hashchange` → `useHashRoute` | OK — `navigate()` + listener converge on same `parseHash`; detail routes keep tab `aria-current` |
| Skip link `#main` | native anchor | OK |
| Home quick actions / tiles / next-due card / ledger link | native hash anchors | OK — all targets exist (`#/shopping`, `#/tasks`, `#/tasks/<id>`, `#/notes`) |
| Shopping: "รายการใหม่" / "เริ่มรายการแรก" | `openSheet()` resets 4 form refs → `sheetOpen = true` | OK — stale draft never leaks between openings |
| Shopping sheet suggestion chip | `pickSuggestion()` sets name+emoji, `toneTouched=false` | OK — preview tone derives from name until user picks tone; matching `aria-pressed` state |
| Shopping sheet submit | `addList()` → close → toast → `navigate('shopping', id)` | OK — sheet closes, route opens new list; double submit impossible after close |
| Shopping card / history toggle / card link | native hash anchors / local boolean | OK |
| Detail: add item form | `addItem()` trims, guards completed, clears input + live region | OK |
| Detail: check button | `toggleItem()` guards completed, updates live region | OK |
| Detail: delete item + undo toasts | `deleteItem()` captures item + index → `removeItem()` → toast action `restoreItems()` | **BUG-001 fixed** (see below) |
| Detail: "ล้างที่หยิบแล้ว" + undo | `clearPicked()` captures picked placements → toast action `restoreItems()` | **BUG-001 fixed** |
| Detail: complete / reopen | `completeList()` / `reopenList()` + toast; banner replaces form; check buttons disabled | OK — matches label |
| Detail: share | `shareText()` → toast per outcome (shared/copied/failed) | OK — failed path shows recovery message |
| Detail: edit item sheet / save | `openItemSheet()` fills refs; `saveItem()` guards empty name, closes, toast | OK |
| Detail: edit list meta sheet / save / delete list | `openMeta()`, `saveMeta()`, `deleteList()` → remove → `navigate('shopping')` → toast undo `restoreList()` + navigate back | OK (granular after BUG-001 fix) |
| Detail: missing id route | `list` undefined → "ไม่พบรายการนี้" + link back | OK |
| Tasks: same structure as shopping (new goal sheet, suggestions, add todo with optional due date, toggle, delete + undo, clear done + undo, complete/reopen, share, edit sheets, delete goal + undo, missing id) | see `TasksView.vue` / `TaskDetailView.vue` | OK — `restoreTodos` / `restoreGoal` applied |
| Notes: composer submit (button + Ctrl/Cmd+Enter) | `addNote()` clears draft only when store accepted | OK |
| Notes: search clear (X button, "ล้างคำค้นหา" in head and empty state) | `query = ''` | OK — three entry points stay consistent |
| Notes: edit sheet / save | `openEdit()` copies text; `saveEdit()` toasts only when changed | OK |
| Notes: delete + undo | `deleteNote()` captures note + index → `restoreNote()` | OK |
| Settings: theme card | `chooseTheme()` no-op on current; `setTheme()` applies + persists | OK |
| Settings: reduce-motion switch | `toggleReduceMotion()` → `setReduceMotion()` | OK |
| Settings: install | `install()` → `prompt()`/`userChoice` → toast per outcome (`accepted`/`dismissed`/`unavailable`) | OK — button only shown when prompt available; outcome toast matches result |
| Settings: export backup | build JSON → blob URL → link click → revoke after 1.5s → toast | OK — toasts error on throw |
| Settings: import backup file | `onFileChange` clears input first (same file can be re-picked), `file.text()`, `parseBackup`; on failure toast error without touching data; on success `applyData` + summary toast | OK — invalid file leaves existing data untouched (tested) |
| Settings: legacy v1 import | `openLegacyImport()` re-reads v1 keys; no data → toast and no dialog; data → dialog → `confirmLegacyImport()` applies and closes | OK — dialog button always acts on the snapshot shown in the dialog (`pendingLegacy`) |
| Settings: reset | "ล้างข้อมูลทั้งหมด" opens confirm sheet; confirm clears lists/goals/notes, keeps theme, closes, toasts | OK |
| BaseSheet backdrop / X / Escape | all emit `close`; view handler flips its own open ref | OK — Esc stops propagation; scroll lock released on unmount |
| Toast action / close | `runAction()` dismisses before invoking callback; close dismisses | OK |
| BaseSheet focus trap | Tab/Shift+Tab wraps inside panel; focus restored on close | OK |

## 3. Bug found and fixed

```
CLICK-PATH-001: MEDIUM — stale-snapshot undo reverted later edits
  Touchpoints: delete item / clear picked / delete todo / clear done / delete list /
               delete goal / delete note (all undo toasts)
  Pattern: Sequential Undo / stale snapshot
  Trace (example: ShoppingDetailView.deleteItem):
    1. deleteItem(item)          → snapshot = shopping.lists (S0) → removeItem → lists = S1
    2. toggleItem(otherItem)     → lists = S2 (S1 with otherItem picked)
    3. toast "เลื่อนกลับ" clicked → restoreSnapshot(S0) → lists = S0
       ← the pickup in step 2 disappears, plus any item added meanwhile
  Expected: undo brings back only the deleted entry; other changes stay.
  Actual: the whole pre-delete snapshot is restored, silently discarding
          everything done in the 5-second undo window.
  Fix: granular undo — domain helpers `restoreShoppingItems`/`restoreShoppingList`,
       `restoreTodos`/`restoreGoal`, `restoreNote` insert the removed entity at
       its original index (skipping ids that already exist). Views capture
       `{ item, index }` placements before mutating and pass those to the toast
       action. No full snapshot is taken in any view anymore.
  Tests: tests/component/views.test.ts "undo restores only the deleted item and
         keeps later edits"; unit tests in tests/unit/{shopping,tasks,notes}.test.ts.
```

## 4. Residual notes (not bugs, accepted)

- A second toast replaces the first; only the latest undo is available. This is
  intentional single-toast UX (keeps the mobile screen quiet).
- Editing an item/todo inside a completed list is still possible through the
  edit icon, while checkboxes and add forms are locked. This is treated as
  correcting history (e.g. wrong price) rather than a broken state; the label
  ("แก้ไข") does exactly that.
- `storageAvailable` stays false after a failed write until reload even if a
  later write succeeds. Conservative banner behaviour; reload re-probes.
