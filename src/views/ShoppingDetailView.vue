<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '../components/AppIcon.vue'
import BaseSheet from '../components/BaseSheet.vue'
import ProgressRing from '../components/ProgressRing.vue'
import { LIST_EMOJI } from '../components/icons'
import { navigate } from '../composables/useHashRoute'
import { formatThaiDate, toDateInputValue } from '../lib/date'
import { formatBaht, formatShoppingListText, shareText } from '../lib/share'
import { LIST_TONES, listStats } from '../domain/shopping'
import type { ShoppingItem, Tone } from '../types'
import { useShoppingStore } from '../stores/shopping'
import { useToastStore } from '../stores/toast'

const props = defineProps<{ listId: string }>()

const shopping = useShoppingStore()
const toast = useToastStore()

const EMPTY_STATS = { total: 0, picked: 0, pending: 0, progress: 0, spent: 0, estimate: 0 }

const list = computed(() => shopping.getList(props.listId))
const stats = computed(() => (list.value ? listStats(list.value) : EMPTY_STATS))
const isCompleted = computed(() => list.value?.completedAt != null)
const pendingItems = computed(() => list.value?.items.filter((item) => !item.picked) ?? [])
const pickedItems = computed(() => list.value?.items.filter((item) => item.picked) ?? [])
const canComplete = computed(
  () => !isCompleted.value && stats.value.total > 0 && pendingItems.value.length === 0,
)

const newItem = ref('')
const liveMessage = ref('')

function createdLabel(): string {
  if (!list.value) return ''
  return formatThaiDate(toDateInputValue(new Date(list.value.createdAt)))
}

function completedLabel(): string {
  if (!list.value?.completedAt) return ''
  return formatThaiDate(toDateInputValue(new Date(list.value.completedAt)))
}

function round2(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100
}

function itemMeta(item: ShoppingItem): string {
  const total = round2(item.qty * item.unitPrice)
  if (item.qty > 1 && item.unitPrice > 0) {
    return `${item.qty} × ฿${formatBaht(item.unitPrice)} = ฿${formatBaht(total)}`
  }
  if (item.qty > 1) return `${item.qty} ชิ้น`
  if (item.unitPrice > 0) return `฿${formatBaht(item.unitPrice)}`
  return ''
}

function addItem(): void {
  const name = newItem.value.trim()
  if (!name || !list.value || isCompleted.value) return
  if (shopping.addItem(props.listId, name)) {
    newItem.value = ''
    liveMessage.value = `เพิ่ม ${name} แล้ว`
  }
}

function toggleItem(item: ShoppingItem): void {
  if (isCompleted.value) return
  shopping.toggleItem(props.listId, item.id)
  liveMessage.value = item.picked ? `ยกเลิก ${item.name} แล้ว` : `หยิบ ${item.name} แล้ว`
}

function deleteItem(item: ShoppingItem): void {
  const current = list.value
  const index = current ? current.items.findIndex((entry) => entry.id === item.id) : -1
  if (!current || index === -1) return
  shopping.removeItem(props.listId, item.id)
  liveMessage.value = ''
  toast.show(`ลบ "${item.name}" แล้ว`, {
    actionLabel: 'เลื่อนกลับ',
    onAction: () => shopping.restoreItems(props.listId, [{ item, index }]),
  })
}

function clearPicked(): void {
  const current = list.value
  const placements = current
    ? current.items
        .map((item, index) => ({ item, index }))
        .filter((entry) => entry.item.picked)
    : []
  if (placements.length === 0) return
  shopping.clearPicked(props.listId)
  toast.show(`ล้าง ${placements.length} รายการที่หยิบแล้ว`, {
    actionLabel: 'เลื่อนกลับ',
    onAction: () => shopping.restoreItems(props.listId, placements),
  })
}

function completeList(): void {
  if (shopping.completeList(props.listId)) {
    toast.show('ซื้อครบแล้ว! 🎉', { tone: 'success' })
  }
}

function reopenList(): void {
  shopping.reopenList(props.listId)
  toast.show('นำกลับมาไว้ในรายการที่กำลังซื้อแล้ว', { tone: 'neutral' })
}

async function shareList(): Promise<void> {
  if (!list.value) return
  const outcome = await shareText(formatShoppingListText(list.value), list.value.name)
  if (outcome === 'shared') toast.show('แชร์รายการแล้ว', { tone: 'success' })
  else if (outcome === 'copied')
    toast.show('คัดลอกรายการไว้ในคลิปบอร์ดแล้ว', { tone: 'success' })
  else if (outcome === 'failed') toast.show('แชร์ไม่สำเร็จ ลองใหม่อีกครั้ง', { tone: 'error' })
}

/* ── item edit sheet ─────────────────────────────────────────────── */

const editingItem = ref<ShoppingItem | null>(null)
const itemName = ref('')
const itemQty = ref<number | string>(1)
const itemPrice = ref<number | string>(0)

const canSaveItem = computed(() => itemName.value.trim().length > 0)
const parsedQty = computed(() => {
  const value = Number(itemQty.value)
  return Number.isFinite(value) ? Math.max(1, Math.round(value)) : 1
})
const parsedPrice = computed(() => {
  const value = Number(itemPrice.value)
  return Number.isFinite(value) ? Math.max(0, round2(value)) : 0
})
const lineTotal = computed(() => round2(parsedQty.value * parsedPrice.value))

function openItemSheet(item: ShoppingItem): void {
  editingItem.value = item
  itemName.value = item.name
  itemQty.value = item.qty
  itemPrice.value = item.unitPrice > 0 ? item.unitPrice : ''
}

function closeItemSheet(): void {
  editingItem.value = null
}

function saveItem(): void {
  const item = editingItem.value
  if (!item || !canSaveItem.value) return
  shopping.updateItem(props.listId, item.id, {
    name: itemName.value,
    qty: parsedQty.value,
    unitPrice: parsedPrice.value,
  })
  editingItem.value = null
  toast.show('บันทึกแล้ว', { tone: 'success' })
}

/* ── list meta edit sheet ────────────────────────────────────────── */

const metaOpen = ref(false)
const metaName = ref('')
const metaEmoji = ref('🛒')
const metaTone = ref<Tone>('sage')

const canSaveMeta = computed(() => metaName.value.trim().length > 0)

function openMeta(): void {
  if (!list.value) return
  metaName.value = list.value.name
  metaEmoji.value = list.value.emoji
  metaTone.value = list.value.tone
  metaOpen.value = true
}

function saveMeta(): void {
  if (!canSaveMeta.value) return
  shopping.updateListMeta(props.listId, {
    name: metaName.value,
    emoji: metaEmoji.value,
    tone: metaTone.value,
  })
  metaOpen.value = false
  toast.show('บันทึกแล้ว', { tone: 'success' })
}

function deleteList(): void {
  const current = list.value
  if (!current) return
  const listId = current.id
  const index = shopping.lists.findIndex((entry) => entry.id === listId)
  metaOpen.value = false
  shopping.removeList(listId)
  navigate('shopping')
  toast.show(`ลบ "${current.name}" แล้ว`, {
    actionLabel: 'เลื่อนกลับ',
    onAction: () => {
      shopping.restoreList(current, index)
      navigate('shopping', listId)
    },
  })
}
</script>

<template>
  <div class="page shopping-detail">
    <template v-if="list">
      <a class="back-link" href="#/shopping">
        <AppIcon name="back" :size="17" />
        รายการทั้งหมด
      </a>

      <header class="detail-head" :class="`tone-${list.tone}`">
        <div class="detail-top">
          <span class="detail-emoji" aria-hidden="true">{{ list.emoji }}</span>
          <div class="detail-title-wrap">
            <p class="eyebrow">รายการซื้อของ</p>
            <h1 class="detail-title">{{ list.name }}</h1>
            <p class="detail-meta">
              เริ่มเมื่อ {{ createdLabel() }} · {{ stats.total }} รายการ
            </p>
          </div>
          <div class="detail-actions">
            <button
              type="button"
              class="icon-btn bordered"
              aria-label="แชร์รายการนี้"
              title="แชร์รายการนี้"
              @click="shareList"
            >
              <AppIcon name="share" :size="19" />
            </button>
            <button
              type="button"
              class="icon-btn bordered"
              aria-label="แก้ไขข้อมูลรายการ"
              title="แก้ไขข้อมูลรายการ"
              @click="openMeta"
            >
              <AppIcon name="edit" :size="19" />
            </button>
          </div>
        </div>

        <div class="detail-progress">
          <ProgressRing
            :value="stats.progress"
            :label="`หยิบแล้ว ${stats.picked} จาก ${stats.total} รายการ`"
            :size="62"
          >
            {{ stats.picked }}/{{ stats.total }}
          </ProgressRing>
          <div class="progress-copy">
            <p class="progress-line">
              หยิบแล้ว <strong>{{ stats.picked }}</strong> จาก {{ stats.total }} รายการ
            </p>
            <p v-if="stats.estimate > 0" class="progress-money">
              ประเมิน ฿{{ formatBaht(stats.estimate) }}
              <template v-if="stats.spent > 0"> · หยิบแล้ว ฿{{ formatBaht(stats.spent) }}</template>
            </p>
            <p v-else class="progress-money">ยังไม่ได้ใส่ราคา — ไม่จำเป็นก็ได้นะ</p>
          </div>
        </div>
      </header>

      <div v-if="isCompleted" class="done-banner">
        <span class="done-icon" aria-hidden="true"><AppIcon name="check" :size="19" /></span>
        <p class="done-text">
          <strong>ซื้อครบแล้ว</strong>
          <span>เมื่อ {{ completedLabel() }} · ใช้ไป ฿{{ formatBaht(stats.spent) }}</span>
        </p>
        <button type="button" class="btn btn-ghost btn-sm" @click="reopenList">
          <AppIcon name="undo" :size="16" />
          <span>ซื้ออีกครั้ง</span>
        </button>
      </div>

      <form v-if="!isCompleted" class="add-form" @submit.prevent="addItem">
        <label class="sr-only" for="new-item">เพิ่มของที่ต้องซื้อ</label>
        <input
          id="new-item"
          v-model="newItem"
          class="input"
          type="text"
          name="new-item"
          maxlength="80"
          placeholder="เพิ่มของที่ต้องซื้อ เช่น นมสด"
          autocomplete="off"
          enterkeyhint="done"
        />
        <button type="submit" class="btn btn-primary" :disabled="!newItem.trim()">
          <AppIcon name="plus" :size="18" />
          <span>เพิ่ม</span>
        </button>
      </form>
      <p class="sr-only" aria-live="polite">{{ liveMessage }}</p>

      <div v-if="stats.total === 0" class="empty">
        <span class="empty-emoji" aria-hidden="true">📝</span>
        <h2 class="empty-title">ยังไม่มีของในรายการนี้</h2>
        <p class="empty-text">
          พิมพ์ชื่อของที่ต้องซื้อด้านบน แล้วกดเพิ่มได้เลย — ไม่ต้องเรียงลำดับก็ได้
        </p>
      </div>

      <template v-else>
        <section v-if="pendingItems.length > 0" class="stack-sm" aria-labelledby="pending-title">
          <div class="section-head">
            <h2 id="pending-title" class="section-title">
              ต้องซื้อ
              <span class="count-pill">{{ pendingItems.length }}</span>
            </h2>
          </div>
          <ul class="item-list">
            <li v-for="item in pendingItems" :key="item.id" class="item-row">
              <button
                type="button"
                class="check-btn"
                :aria-pressed="false"
                :aria-label="`ทำเครื่องหมายว่าหยิบ ${item.name} แล้ว`"
                :disabled="isCompleted"
                @click="toggleItem(item)"
              >
                <span class="check-box" aria-hidden="true" />
              </button>
              <span class="item-emoji" aria-hidden="true">{{ item.emoji }}</span>
              <span class="item-body">
                <span class="item-name">{{ item.name }}</span>
                <span v-if="itemMeta(item)" class="item-meta">{{ itemMeta(item) }}</span>
              </span>
              <button
                type="button"
                class="icon-btn item-action"
                :aria-label="`แก้ไข ${item.name}`"
                @click="openItemSheet(item)"
              >
                <AppIcon name="edit" :size="18" />
              </button>
              <button
                type="button"
                class="icon-btn item-action danger"
                :aria-label="`ลบ ${item.name}`"
                @click="deleteItem(item)"
              >
                <AppIcon name="trash" :size="18" />
              </button>
            </li>
          </ul>
        </section>

        <section v-if="pickedItems.length > 0" class="stack-sm" aria-labelledby="picked-title">
          <div class="section-head">
            <h2 id="picked-title" class="section-title">
              {{ isCompleted ? 'ของที่ซื้อครบ' : 'หยิบแล้ว' }}
              <span class="count-pill">{{ pickedItems.length }}</span>
            </h2>
            <button
              v-if="!isCompleted"
              type="button"
              class="btn btn-plain btn-sm"
              @click="clearPicked"
            >
              <AppIcon name="trash" :size="15" />
              <span>ล้างที่หยิบแล้ว</span>
            </button>
          </div>
          <ul class="item-list">
            <li v-for="item in pickedItems" :key="item.id" class="item-row picked">
              <button
                type="button"
                class="check-btn"
                :aria-pressed="true"
                :aria-label="
                  isCompleted
                    ? `${item.name} หยิบครบแล้ว`
                    : `ยกเลิกว่าหยิบ ${item.name} แล้ว`
                "
                :disabled="isCompleted"
                @click="toggleItem(item)"
              >
                <span class="check-box" aria-hidden="true">
                  <AppIcon name="check" :size="15" />
                </span>
              </button>
              <span class="item-emoji" aria-hidden="true">{{ item.emoji }}</span>
              <span class="item-body">
                <span class="item-name">{{ item.name }}</span>
                <span v-if="itemMeta(item)" class="item-meta">{{ itemMeta(item) }}</span>
              </span>
              <button
                type="button"
                class="icon-btn item-action"
                :aria-label="`แก้ไข ${item.name}`"
                @click="openItemSheet(item)"
              >
                <AppIcon name="edit" :size="18" />
              </button>
              <button
                type="button"
                class="icon-btn item-action danger"
                :aria-label="`ลบ ${item.name}`"
                @click="deleteItem(item)"
              >
                <AppIcon name="trash" :size="18" />
              </button>
            </li>
          </ul>
        </section>
      </template>

      <div v-if="!isCompleted" class="complete-area">
        <button
          type="button"
          class="btn btn-primary btn-block"
          :disabled="!canComplete"
          @click="completeList"
        >
          <AppIcon name="check" :size="18" />
          <span>ทำเสร็จ — ซื้อครบแล้ว</span>
        </button>
        <p v-if="!canComplete" class="complete-hint">
          <template v-if="stats.total === 0">เพิ่มของอย่างน้อยหนึ่งอย่างก่อนนะ</template>
          <template v-else>เหลืออีก {{ pendingItems.length }} อย่างให้หยิบให้ครบก่อน</template>
        </p>
      </div>

      <p v-if="isCompleted" class="closed-hint">
        รายการนี้ถูกเก็บไว้ในประวัติแล้ว — กด "ซื้ออีกครั้ง" เพื่อนำกลับมาใช้ใหม่
      </p>

      <!-- edit item sheet -->
      <BaseSheet
        :open="editingItem !== null"
        :title="editingItem ? `แก้ไข ${editingItem.emoji}` : 'แก้ไขรายการของ'"
        @close="closeItemSheet"
      >
        <form class="sheet-form" novalidate @submit.prevent="saveItem">
          <div class="field">
            <label class="field-label" for="edit-item-name">ชื่อของ</label>
            <input
              id="edit-item-name"
              v-model="itemName"
              class="input"
              type="text"
              maxlength="80"
              autocomplete="off"
            />
          </div>
          <div class="qty-grid">
            <div class="field">
              <label class="field-label" for="edit-item-qty">จำนวน</label>
              <input
                id="edit-item-qty"
                v-model.number="itemQty"
                class="input"
                type="number"
                min="1"
                step="1"
                inputmode="numeric"
              />
            </div>
            <div class="field">
              <label class="field-label" for="edit-item-price">ราคาต่อชิ้น (บาท)</label>
              <input
                id="edit-item-price"
                v-model.number="itemPrice"
                class="input"
                type="number"
                min="0"
                step="0.5"
                inputmode="decimal"
                placeholder="0"
              />
            </div>
          </div>
          <p class="line-total">
            รวมเป็นเงิน
            <strong>฿{{ formatBaht(lineTotal) }}</strong>
          </p>
          <div class="sheet-actions">
            <button type="button" class="btn btn-ghost" @click="closeItemSheet">ยกเลิก</button>
            <button type="submit" class="btn btn-primary" :disabled="!canSaveItem">
              บันทึก
            </button>
          </div>
        </form>
      </BaseSheet>

      <!-- edit list meta sheet -->
      <BaseSheet :open="metaOpen" title="แก้ไขรายการซื้อของ" @close="metaOpen = false">
        <form class="sheet-form" novalidate @submit.prevent="saveMeta">
          <div class="field">
            <label class="field-label" for="meta-name">ชื่อรายการ</label>
            <input
              id="meta-name"
              v-model="metaName"
              class="input"
              type="text"
              maxlength="40"
              autocomplete="off"
            />
          </div>
          <div>
            <span id="meta-emoji-label" class="option-label">ไอคอนประจำรายการ</span>
            <div class="emoji-grid" role="group" aria-labelledby="meta-emoji-label">
              <button
                v-for="option in LIST_EMOJI"
                :key="option"
                type="button"
                class="emoji-option"
                :aria-label="`ไอคอน ${option}`"
                :aria-pressed="metaEmoji === option"
                @click="metaEmoji = option"
              >
                {{ option }}
              </button>
            </div>
          </div>
          <div>
            <span id="meta-tone-label" class="option-label">สีการ์ด</span>
            <div class="tone-options" role="group" aria-labelledby="meta-tone-label">
              <button
                v-for="item in LIST_TONES"
                :key="item.key"
                type="button"
                class="tone-option"
                :class="`tone-${item.key}`"
                :aria-pressed="metaTone === item.key"
                @click="metaTone = item.key"
              >
                <span class="tone-dot" aria-hidden="true" />
                {{ item.label }}
              </button>
            </div>
          </div>
          <div class="sheet-actions">
            <button type="button" class="btn btn-ghost" @click="metaOpen = false">ยกเลิก</button>
            <button type="submit" class="btn btn-primary" :disabled="!canSaveMeta">
              บันทึก
            </button>
          </div>
          <hr class="divider" />
          <button type="button" class="btn btn-danger-soft btn-block" @click="deleteList">
            <AppIcon name="trash" :size="17" />
            <span>ลบรายการนี้</span>
          </button>
        </form>
      </BaseSheet>
    </template>

    <template v-else>
      <a class="back-link" href="#/shopping">
        <AppIcon name="back" :size="17" />
        รายการทั้งหมด
      </a>
      <div class="empty">
        <span class="empty-emoji" aria-hidden="true">🔎</span>
        <h1 class="empty-title">ไม่พบรายการนี้</h1>
        <p class="empty-text">รายการอาจถูกลบไปแล้ว หรือลิงก์อาจไม่ถูกต้อง</p>
        <a class="btn btn-primary" href="#/shopping">กลับไปหน้ารายการซื้อของ</a>
      </div>
    </template>
  </div>
</template>

<style scoped>
.shopping-detail {
  gap: 18px;
}

.detail-head {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
  background: var(--tone-bg);
  border: 1.5px solid color-mix(in srgb, var(--tone-bar) 38%, transparent);
  border-radius: 22px;
  box-shadow: 3px 3px 0 var(--shadow-color);
}

.detail-top {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.detail-emoji {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 56px;
  height: 56px;
  font-size: 1.78rem;
  line-height: 1;
  background: var(--tone-chip);
  border-radius: 17px;
}

.detail-title-wrap {
  flex: 1;
  min-width: 0;
}

.detail-title {
  margin: 2px 0 0;
  font-family: var(--font-display);
  font-size: clamp(1.4rem, 4.6vw, 1.75rem);
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.012em;
  overflow-wrap: anywhere;
}

.detail-meta {
  margin: 4px 0 0;
  font-size: 0.8rem;
  line-height: 1.45;
  color: var(--ink-soft);
}

.detail-actions {
  display: flex;
  flex: none;
  gap: 6px;
}

.detail-actions .icon-btn {
  background: var(--tone-chip);
  border-color: transparent;
}

.detail-actions .icon-btn:hover {
  background: var(--surface);
  border-color: var(--line);
}

.detail-progress {
  display: flex;
  align-items: center;
  gap: 13px;
  padding-top: 13px;
  border-top: 1.5px dashed color-mix(in srgb, var(--tone-bar) 45%, transparent);
}

.progress-copy {
  min-width: 0;
}

.progress-line {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.5;
}

.progress-line strong {
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-weight: 600;
}

.progress-money {
  margin: 1px 0 0;
  font-size: 0.82rem;
  line-height: 1.5;
  color: var(--ink-soft);
}

.done-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 12px;
  padding: 12px 14px;
  background: var(--surface);
  border: 1.5px solid var(--sage-strong);
  border-radius: 18px;
  box-shadow: 3px 3px 0 var(--shadow-color);
  animation: stamp-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes stamp-in {
  from {
    opacity: 0;
    transform: scale(0.96) rotate(-1deg);
  }
  to {
    opacity: 1;
    transform: scale(1) rotate(0);
  }
}

.done-icon {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 38px;
  height: 38px;
  color: var(--success-text);
  background: var(--sage-soft);
  border-radius: 50%;
}

.done-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  margin: 0;
  line-height: 1.45;
}

.done-text strong {
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 600;
  color: var(--success-text);
}

.done-text span {
  font-size: 0.8rem;
  color: var(--ink-soft);
}

.add-form {
  display: flex;
  align-items: stretch;
  gap: 8px;
}

.add-form .input {
  flex: 1;
  min-width: 0;
}

.add-form .btn {
  flex: none;
  padding-inline: 14px;
}

.item-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0;
  margin: 0;
  list-style: none;
}

.item-row {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 7px 4px 7px 6px;
  background: var(--surface);
  border: 1.5px solid var(--line);
  border-radius: 16px;
  box-shadow: 2px 2px 0 var(--shadow-color);
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease;
}

.item-row.picked {
  background: color-mix(in srgb, var(--surface) 55%, var(--surface-2));
  box-shadow: none;
}

.check-btn {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 42px;
  height: 42px;
  padding: 0;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 12px;
}

.check-box {
  display: inline-grid;
  place-items: center;
  width: 25px;
  height: 25px;
  color: transparent;
  background: var(--surface-strong);
  border: 2px solid var(--line-strong);
  border-radius: 9px;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;
}

.check-btn:hover .check-box {
  border-color: var(--sage-strong);
}

.check-btn[aria-pressed='true'] .check-box {
  color: var(--surface-strong);
  background: var(--sage-strong);
  border-color: var(--sage-strong);
}

.check-btn:disabled {
  cursor: default;
}

.check-btn:disabled:hover .check-box {
  border-color: var(--line-strong);
}

.check-btn[aria-pressed='true']:disabled:hover .check-box {
  border-color: var(--sage-strong);
}

.item-emoji {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 30px;
  height: 30px;
  font-size: 1.08rem;
  line-height: 1;
  background: var(--surface-2);
  border-radius: 9px;
}

.item-row.picked .item-emoji {
  opacity: 0.72;
}

.item-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  padding: 0 4px;
}

.item-name {
  font-size: 0.95rem;
  font-weight: 500;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.item-row.picked .item-name {
  color: var(--ink-soft);
  text-decoration: line-through;
  text-decoration-thickness: 1.5px;
}

.item-meta {
  font-size: 0.78rem;
  line-height: 1.45;
  color: var(--ink-faint);
}

.item-action {
  width: 40px;
  height: 40px;
  border-radius: 11px;
}

.complete-area {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 4px;
}

.complete-area .btn {
  min-height: 50px;
  font-size: 0.98rem;
  border-radius: 16px;
  white-space: normal;
}

.complete-hint {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.5;
  color: var(--ink-soft);
  text-align: center;
}

.closed-hint {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.55;
  color: var(--ink-soft);
  text-align: center;
}

/* ── sheets ─────────────────────────────────────────────────────────── */

.sheet-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.qty-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.line-total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin: -2px 0 0;
  padding: 10px 12px;
  font-size: 0.86rem;
  color: var(--ink-soft);
  background: var(--surface-2);
  border-radius: 13px;
}

.line-total strong {
  font-family: var(--font-display);
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--ink);
}

@media (max-width: 420px) {
  .detail-actions {
    flex-direction: column;
    gap: 4px;
  }

  .detail-actions .icon-btn {
    width: 40px;
    height: 40px;
  }
}

@media (min-width: 720px) {
  .detail-head {
    padding: 20px;
  }

  .item-row {
    padding: 8px 8px 8px 8px;
    gap: 6px;
  }

  .item-action {
    width: 42px;
    height: 42px;
  }
}
</style>
