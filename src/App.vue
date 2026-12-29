<script setup lang="ts">
import { watch } from 'vue'
import AppIcon from './components/AppIcon.vue'
import type { IconName } from './components/icons'
import ToastHost from './components/ToastHost.vue'
import { useHashRoute, type Page } from './composables/useHashRoute'
import { useSettingsStore } from './stores/settings'
import { checkStorage, storageAvailable } from './stores/storageStatus'
import HomeView from './views/HomeView.vue'
import NotesView from './views/NotesView.vue'
import SettingsView from './views/SettingsView.vue'
import ShoppingDetailView from './views/ShoppingDetailView.vue'
import ShoppingView from './views/ShoppingView.vue'
import TaskDetailView from './views/TaskDetailView.vue'
import TasksView from './views/TasksView.vue'

const { route } = useHashRoute()
// Creating the settings store applies the saved theme + motion preference.
useSettingsStore()
checkStorage()

interface Tab {
  page: Page
  href: string
  label: string
  icon: IconName
}

const tabs: Tab[] = [
  { page: 'home', href: '#/home', label: 'หน้าแรก', icon: 'home' },
  { page: 'shopping', href: '#/shopping', label: 'ซื้อของ', icon: 'cart' },
  { page: 'tasks', href: '#/tasks', label: 'งาน', icon: 'tasks' },
  { page: 'notes', href: '#/notes', label: 'โน้ต', icon: 'notes' },
]

const pageTitles: Record<Page, string> = {
  home: 'ของจด — สมุดเรื่องเล็ก ๆ ในวัน',
  shopping: 'ซื้อของ · ของจด',
  tasks: 'งานและเป้าหมาย · ของจด',
  notes: 'โน้ต · ของจด',
  settings: 'ตั้งค่า · ของจด',
}

function isActive(page: Page): boolean {
  return route.value.page === page
}

watch(
  () => [route.value.page, route.value.id] as const,
  ([page]) => {
    if (typeof document !== 'undefined') {
      document.title = pageTitles[page] ?? pageTitles.home
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
    }
  },
  { immediate: true },
)
</script>

<template>
  <div class="app-shell">
    <a class="skip-link" href="#main">ข้ามไปที่เนื้อหา</a>

    <p v-if="!storageAvailable" class="banner" role="status">
      <AppIcon name="alert" :size="17" />
      <span>
        เบราว์เซอร์นี้ปิดการบันทึกข้อมูล — ยังใช้งานได้ แต่ข้อมูลจะหายเมื่อปิดหน้า
      </span>
    </p>

    <header class="topbar">
      <div class="topbar-inner">
        <a class="brand" href="#/home" aria-label="ของจด — หน้าแรก">
          <span class="brand-mark" aria-hidden="true">
            <AppIcon name="leaf" :size="21" />
          </span>
          <span class="brand-text" aria-hidden="true">
            <span class="brand-name">ของจด</span>
            <span class="brand-sub">little everyday</span>
          </span>
        </a>

        <nav class="topnav" aria-label="เมนูหลัก">
          <a
            v-for="tab in tabs"
            :key="tab.page"
            class="nav-pill"
            :href="tab.href"
            :aria-current="isActive(tab.page) ? 'page' : undefined"
          >
            <AppIcon :name="tab.icon" :size="17" />
            <span>{{ tab.label }}</span>
          </a>
        </nav>

        <div class="top-actions">
          <a
            class="icon-btn top-settings"
            href="#/settings"
            aria-label="ตั้งค่า"
            title="ตั้งค่า"
            :aria-current="route.page === 'settings' ? 'page' : undefined"
          >
            <AppIcon name="settings" :size="20" />
          </a>
        </div>
      </div>
    </header>

    <main id="main" class="main" tabindex="-1">
      <HomeView v-if="route.page === 'home'" />
      <template v-else-if="route.page === 'shopping'">
        <ShoppingDetailView v-if="route.id" :key="route.id" :list-id="route.id" />
        <ShoppingView v-else />
      </template>
      <template v-else-if="route.page === 'tasks'">
        <TaskDetailView v-if="route.id" :key="route.id" :goal-id="route.id" />
        <TasksView v-else />
      </template>
      <NotesView v-else-if="route.page === 'notes'" />
      <SettingsView v-else-if="route.page === 'settings'" />
    </main>

    <nav class="mobile-nav" aria-label="เมนูด้านล่าง">
      <a
        v-for="tab in tabs"
        :key="tab.page"
        :href="tab.href"
        :aria-current="isActive(tab.page) ? 'page' : undefined"
      >
        <span class="nav-icon" aria-hidden="true">
          <AppIcon :name="tab.icon" :size="21" />
        </span>
        <span>{{ tab.label }}</span>
      </a>
    </nav>

    <ToastHost />
  </div>
</template>
