import { describe, expect, it } from 'vitest'
import {
  MAX_GOAL_TITLE,
  MAX_TODO_LENGTH,
  addTodo,
  clearDoneTodos,
  completeGoal,
  createGoal,
  createTodo,
  deleteGoal,
  goalStats,
  nextDueTodo,
  removeTodo,
  reopenGoal,
  restoreGoal,
  restoreTodos,
  sanitizeGoal,
  sanitizeGoals,
  sanitizeTodo,
  taskSummary,
  toggleTodo,
  updateGoalMeta,
  updateTodo,
} from '../../src/domain/tasks'

const T = new Date(2026, 11, 29, 10, 0).getTime()

function seedGoal() {
  return createGoal({ title: 'งานบ้าน' }, T)
}

describe('sanitization', () => {
  it('drops invalid goals and tolerates non-arrays', () => {
    expect(sanitizeGoals(undefined)).toEqual([])
    expect(sanitizeGoals([null, { title: ' ' }, { title: 'งานบ้าน' }])).toHaveLength(1)
  })

  it('repairs todo and goal fields, including v1 dueTime leftovers', () => {
    const todo = sanitizeTodo(
      {
        id: 't1',
        text: '  ซักผ้า ',
        done: true,
        doneAt: null,
        dueDate: '2026-12-30',
        dueTime: '18:30',
      },
      T,
    )
    expect(todo).toMatchObject({
      id: 't1',
      text: 'ซักผ้า',
      done: true,
      doneAt: T,
      dueDate: '2026-12-30',
    })
    expect(todo).not.toHaveProperty('dueTime')

    expect(sanitizeTodo({ text: 'งาน', dueDate: '2026-02-31' }, T)?.dueDate).toBeNull()
    expect(sanitizeTodo({ text: '' }, T)).toBeNull()
  })

  it('repairs goal records', () => {
    const goal = sanitizeGoal(
      {
        id: 'g1',
        title: 'อ่านหนังสือ',
        dueDate: 'bad',
        completedAt: 'nope',
        todos: [{ text: 'บทที่ 1', done: true }, null],
      },
      T,
    )
    expect(goal).toMatchObject({ id: 'g1', title: 'อ่านหนังสือ', dueDate: null, completedAt: null })
    expect(goal?.todos).toHaveLength(1)
    expect(goal?.todos[0]?.doneAt).toBe(T)
    expect(sanitizeGoal({ title: '' }, T)).toBeNull()
  })
})

describe('creation', () => {
  it('creates goals with trimmed titles, emoji and optional due date', () => {
    const goal = createGoal({ title: '  อ่าน   หนังสือ ', dueDate: '2026-12-31' }, T)
    expect(goal.title).toBe('อ่าน หนังสือ')
    expect(goal.emoji).toBe('📚')
    expect(goal.dueDate).toBe('2026-12-31')
    expect(goal.completedAt).toBeNull()
    expect(goal.todos).toEqual([])

    expect(createGoal({ title: '   ' }, T).title).toBe('งานวันนี้')
    expect(createGoal({ title: 'ก'.repeat(MAX_GOAL_TITLE + 5) }, T).title).toHaveLength(MAX_GOAL_TITLE)
    expect(createGoal({ title: 'งาน', dueDate: 'bad' }, T).dueDate).toBeNull()
  })

  it('creates todos and validates text and due date', () => {
    expect(createTodo('   ', null, T)).toBeNull()
    const todo = createTodo('  ' + 'ข'.repeat(MAX_TODO_LENGTH + 3), '2026-12-30', T)
    expect(todo?.text).toHaveLength(MAX_TODO_LENGTH)
    expect(todo).toMatchObject({ done: false, doneAt: null, dueDate: '2026-12-30', createdAt: T })
    expect(createTodo('งาน', 'bad', T)?.dueDate).toBeNull()
  })
})

describe('todo operations are immutable', () => {
  it('adds, toggles, updates and removes todos', () => {
    const goal = seedGoal()
    const goals = [goal]

    const added = addTodo(goals, goal.id, ' ซักผ้า ', '2026-12-30', T)
    expect(added[0]?.todos).toHaveLength(1)
    expect(goal.todos).toHaveLength(0)
    expect(addTodo(added, goal.id, '   ', null, T)).toBe(added)
    expect(addTodo(added, 'missing', 'งาน', null, T)).toBe(added)

    const todoId = added[0]!.todos[0]!.id
    const done = toggleTodo(added, goal.id, todoId, T + 1000)
    expect(done[0]?.todos[0]).toMatchObject({ done: true, doneAt: T + 1000 })
    const undone = toggleTodo(done, goal.id, todoId, T + 2000)
    expect(undone[0]?.todos[0]).toMatchObject({ done: false, doneAt: null })
    expect(toggleTodo(undone, goal.id, 'missing', T)).toBe(undone)

    const updated = updateTodo(done, goal.id, todoId, {
      text: '  ซักผ้าสี ',
      dueDate: '2027-01-05',
    })
    expect(updated[0]?.todos[0]).toMatchObject({ text: 'ซักผ้าสี', dueDate: '2027-01-05' })
    expect(updateTodo(updated, goal.id, todoId, { text: '  ' })[0]?.todos[0]?.text).toBe(
      'ซักผ้าสี',
    )
    expect(updateTodo(updated, goal.id, todoId, { dueDate: null })[0]?.todos[0]?.dueDate).toBeNull()
    expect(updateTodo(updated, goal.id, todoId, { dueDate: 'nope' })[0]?.todos[0]?.dueDate).toBe(
      '2027-01-05',
    )
    expect(updateTodo(updated, goal.id, 'missing', { text: 'x' })).toBe(updated)

    const removed = removeTodo(updated, goal.id, todoId)
    expect(removed[0]?.todos).toEqual([])
    expect(removeTodo(updated, goal.id, 'missing')).toBe(updated)
  })

  it('clears done todos only', () => {
    const base = seedGoal()
    let goals = addTodo([base], base.id, 'a', null, T)
    const id = base.id
    goals = addTodo(goals, id, 'b', null, T)
    const [a, b] = goals[0]!.todos
    goals = toggleTodo(goals, id, a!.id, T)
    const cleared = clearDoneTodos(goals, id)
    expect(cleared[0]?.todos.map((todo) => todo.id)).toEqual([b!.id])
    expect(clearDoneTodos(cleared, id)).toBe(cleared)
  })

  it('updates goal metadata', () => {
    const goal = seedGoal()
    const next = updateGoalMeta([goal], goal.id, {
      title: '  อ่านหนังสือ ',
      emoji: '📖',
      dueDate: '2026-12-31',
    })
    expect(next[0]).toMatchObject({ title: 'อ่านหนังสือ', emoji: '📖', dueDate: '2026-12-31' })
    expect(next[0]?.title).not.toBe(goal.title)

    const cleared = updateGoalMeta(next, goal.id, { dueDate: null, title: '  ' })
    expect(cleared[0]?.title).toBe('อ่านหนังสือ')
    expect(cleared[0]?.dueDate).toBeNull()
    expect(updateGoalMeta(next, 'missing', { title: 'x' })).toBe(next)
  })
})

describe('completion, stats and next due', () => {
  it('completes only non-empty, fully done goals', () => {
    const goal = seedGoal()
    expect(completeGoal([goal], goal.id, T)).toEqual([goal])

    let goals = addTodo([goal], goal.id, 'ซักผ้า', null, T)
    expect(completeGoal(goals, goal.id, T)).toBe(goals)

    const todoId = goals[0]!.todos[0]!.id
    goals = toggleTodo(goals, goal.id, todoId, T)
    const completed = completeGoal(goals, goal.id, T + 500)
    expect(completed[0]?.completedAt).toBe(T + 500)

    const reopened = reopenGoal(completed, goal.id)
    expect(reopened[0]?.completedAt).toBeNull()
    expect(reopenGoal(reopened, goal.id)).toBe(reopened)
    expect(completeGoal(goals, 'missing', T)).toBe(goals)
  })

  it('deletes goals immutably', () => {
    const a = seedGoal()
    const b = createGoal({ title: 'ออกกำลังกาย' }, T)
    const next = deleteGoal([a, b], a.id)
    expect(next.map((goal) => goal.title)).toEqual(['ออกกำลังกาย'])
    expect(deleteGoal(next, 'missing')).toBe(next)
  })

  it('computes goal stats and workspace summary', () => {
    const goal = seedGoal()
    expect(goalStats(goal)).toEqual({ total: 0, done: 0, pending: 0, progress: 0 })

    let goals = addTodo([goal], goal.id, 'a', null, T)
    goals = addTodo(goals, goal.id, 'b', null, T)
    goals = addTodo(goals, goal.id, 'c', null, T)
    goals = toggleTodo(goals, goal.id, goals[0]!.todos[0]!.id, T)
    expect(goalStats(goals[0]!)).toEqual({ total: 3, done: 1, pending: 2, progress: 33 })

    let another = createGoal({ title: 'งาน2' }, T)
    another = addTodo([another], another.id, 'ทำ', null, T)[0]!
    another = toggleTodo([another], another.id, another.todos[0]!.id, T)[0]!
    another = completeGoal([another], another.id, T)[0]!
    expect(taskSummary([...goals, another])).toEqual({
      activeGoals: 1,
      completedGoals: 1,
      pendingTodos: 2,
      doneTodos: 1,
    })
  })

  it('finds the earliest pending due todo', () => {
    const now = new Date(2026, 11, 29, 10, 0)
    let g1 = createGoal({ title: 'งาน' }, T)
    g1 = addTodo([g1], g1.id, 'ไม่มีกำหนด', null, T)[0]!
    g1 = addTodo([g1], g1.id, 'พรุ่งนี้', '2026-12-30', T)[0]!
    let g2 = createGoal({ title: 'บ้าน' }, T)
    g2 = addTodo([g2], g2.id, 'วันนี้', '2026-12-29', T)[0]!
    g2 = addTodo([g2], g2.id, 'ทำแล้ว', '2026-12-28', T)[0]!
    g2 = toggleTodo([g2], g2.id, g2.todos[1]!.id, T)[0]!

    const next = nextDueTodo([g1, g2], now)
    expect(next?.goal.title).toBe('บ้าน')
    expect(next?.todo.text).toBe('วันนี้')
    expect(next?.due.shortLabel).toBe('วันนี้')

    expect(nextDueTodo([], now)).toBeNull()
    expect(nextDueTodo([createGoal({ title: 'ไม่มีงาน' }, T)], now)).toBeNull()
  })

  it('restores removed todos granularly and restores a removed goal', () => {
    const goal = createGoal({ title: 'บ้าน', emoji: '🧹' }, T)
    let goals = addTodo([goal], goal.id, 'ซักผ้า', null, T)
    goals = addTodo(goals, goal.id, 'ถูบ้าน', null, T)
    const goalId = goals[0]!.id
    const removedTodo = goals[0]!.todos[0]!
    const afterRemove = removeTodo(goals, goalId, removedTodo.id)
    const remaining = afterRemove[0]!.todos[0]!
    const afterToggle = toggleTodo(afterRemove, goalId, remaining.id, T)

    const restored = restoreTodos(afterToggle, goalId, [{ todo: removedTodo, index: 0 }])
    expect(restored[0]!.todos.map((todo) => todo.text)).toEqual(['ซักผ้า', 'ถูบ้าน'])
    expect(restored[0]!.todos[1]!.done).toBe(true)
    expect(restoreTodos(restored, goalId, [{ todo: removedTodo, index: 0 }])).toBe(restored)
    expect(restoreTodos(restored, 'missing', [{ todo: removedTodo, index: 0 }])).toBe(restored)

    const clamped = restoreTodos(
      removeTodo(restored, goalId, removedTodo.id),
      goalId,
      [{ todo: removedTodo, index: 99 }],
    )
    expect(clamped[0]!.todos.at(-1)!.id).toBe(removedTodo.id)

    const second = createGoal({ title: 'งาน', emoji: '🎯' }, T + 1)
    const list = [goals[0]!, second]
    const removedGoal = restoreGoal(deleteGoal(list, list[0]!.id), list[0]!, 0)
    expect(removedGoal.map((item) => item.title)).toEqual(['บ้าน', 'งาน'])
    expect(restoreGoal(list, goals[0]!, 0)).toBe(list)
    expect(restoreGoal([second], goals[0]!, -1).map((item) => item.title)).toEqual(['งาน', 'บ้าน'])
  })
})
