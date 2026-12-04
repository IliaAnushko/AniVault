<script setup>
import { computed, onMounted } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { Home, Compass, Library, BarChart3, Settings, Sun, Moon, Bookmark } from '@lucide/vue'
import { useThemeStore } from '@/stores/theme'
import { useAppStatusStore } from '@/stores/appStatus'
import ToastContainer from '@/components/common/ToastContainer.vue'

const route = useRoute()
const themeStore = useThemeStore()
const statusStore = useAppStatusStore()

const navItems = [
  { to: '/overview', name: 'overview', label: 'Главная', icon: Home },
  { to: '/catalog', name: 'catalog', label: 'Каталог MAL', icon: Compass },
  { to: '/library', name: 'library', label: 'Библиотека', icon: Library },
  { to: '/stats', name: 'stats', label: 'Статистика', icon: BarChart3 },
  { to: '/settings', name: 'settings', label: 'Настройки', icon: Settings },
]

const malBadge = computed(() => {
  const mal = statusStore.health?.mal
  if (!mal) return { label: 'Проверка API...', color: 'var(--color-muted-foreground)' }
  if (!mal.configured) {
    return { label: 'MAL: нет ключа', color: 'var(--color-status-hold)' }
  }
  if (mal.reachable === false) {
    return { label: 'MAL: офлайн', color: 'var(--color-destructive)' }
  }
  return { label: 'MAL API готов', color: 'var(--color-status-completed)' }
})

function isActive(item) {
  if (item.name === 'catalog' && route.name === 'anime-details') return true
  return route.name === item.name
}

onMounted(() => {
  if (!statusStore.health) {
    statusStore.checkHealth(false)
  }
})
</script>

<template>
  <div class="relative flex min-h-[100svh] flex-col overflow-x-clip">
    <!-- Фоновый атмосферный свет и фиксированное микро-зерно -->
    <div class="ambient-backdrop" aria-hidden="true"></div>
    <div class="ambient-grain" aria-hidden="true"></div>

    <!-- Липкая стеклянная навигация -->
    <header class="glass-panel sticky top-0 z-40 rounded-none border-x-0 border-t-0">
      <div class="app-container flex h-14 items-center justify-between gap-3 sm:h-16 sm:gap-4">
        <RouterLink to="/overview" class="btn-tactile flex shrink-0 items-center gap-2.5 sm:gap-3">
          <div
            class="flex h-8 w-8 items-center justify-center rounded-xl text-white sm:h-9 sm:w-9"
            style="
              background-color: var(--color-accent);
              box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28);
            "
          >
            <Bookmark class="h-4 w-4 fill-current sm:h-4.5 sm:w-4.5" />
          </div>
          <div>
            <div class="font-heading text-base font-bold tracking-tight">AniVault</div>
            <div
              class="hidden text-[11px] leading-none sm:block"
              style="color: var(--color-muted-foreground)"
            >
              Архив и трекер аниме
            </div>
          </div>
        </RouterLink>

        <!-- Навигация (5 разделов верхнего уровня) -->
        <nav class="hidden items-center gap-1 lg:gap-1.5 md:flex" aria-label="Основная навигация">
          <RouterLink
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            :style="
              isActive(item)
                ? {
                    backgroundColor: 'var(--color-surface-2)',
                    color: 'var(--color-foreground)',
                    borderColor: 'var(--color-border-strong)',
                  }
                : {
                    borderColor: 'transparent',
                    color: 'var(--color-muted-foreground)',
                  }
            "
            class="btn-tactile relative flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors hover:text-[var(--color-foreground)] lg:px-3.5"
          >
            <component
              :is="item.icon"
              class="h-4 w-4 shrink-0"
              :style="isActive(item) ? { color: 'var(--color-accent)' } : undefined"
            />
            <span>{{ item.label }}</span>
          </RouterLink>
        </nav>

        <!-- Правый блок -->
        <div class="flex shrink-0 items-center gap-2">
          <RouterLink
            to="/settings"
            class="btn-tactile inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium sm:gap-2 sm:px-3 sm:text-xs"
            style="
              background-color: var(--color-surface-2);
              border-color: var(--color-border);
              color: var(--color-foreground);
            "
            title="Статус подключения MyAnimeList API v2"
          >
            <span
              :style="{ backgroundColor: malBadge.color }"
              class="h-2 w-2 shrink-0 rounded-full"
            ></span>
            <span class="hidden sm:inline">{{ malBadge.label }}</span>
            <span class="sm:hidden">API</span>
          </RouterLink>

          <button
            type="button"
            class="btn-tactile flex h-9 w-9 items-center justify-center rounded-xl border"
            style="
              background-color: var(--color-surface-2);
              border-color: var(--color-border);
              color: var(--color-foreground);
            "
            :title="
              themeStore.isDark ? 'Переключить на светлую тему' : 'Переключить на тёмную тему'
            "
            :aria-label="
              themeStore.isDark ? 'Переключить на светлую тему' : 'Переключить на тёмную тему'
            "
            @click="themeStore.toggleTheme()"
          >
            <Sun v-if="themeStore.isDark" class="h-4 w-4" style="color: var(--color-status-hold)" />
            <Moon v-else class="h-4 w-4" style="color: var(--color-accent)" />
          </button>
        </div>
      </div>
    </header>

    <!-- Контент -->
    <main class="app-container flex-1 pt-5 pb-24 sm:pt-7 md:pb-12 2xl:pt-9">
      <slot />
    </main>

    <!-- Лаконичный футер -->
    <footer
      class="hidden border-t py-5 md:block"
      style="border-color: var(--color-border); color: var(--color-muted-foreground)"
    >
      <div class="app-container flex items-center justify-between text-xs">
        <span>AniVault — персональная коллекция и учёт просмотра аниме</span>
        <span class="font-mono-num">SQLite • MyAnimeList API v2</span>
      </div>
    </footer>

    <!-- Мобильная нижняя панель (< 768px) с безопасным отступом safe-area -->
    <nav
      class="glass-panel fixed right-0 bottom-0 left-0 z-40 grid grid-cols-5 rounded-none border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)] md:hidden"
      aria-label="Мобильная навигация"
    >
      <RouterLink
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        :style="
          isActive(item)
            ? { color: 'var(--color-accent)' }
            : { color: 'var(--color-muted-foreground)' }
        "
        class="btn-tactile flex min-h-[54px] flex-col items-center justify-center gap-1 py-1.5 text-[10px] font-medium"
      >
        <component :is="item.icon" class="h-5 w-5" />
        <span class="max-w-full truncate px-1">{{ item.label.split(' ')[0] }}</span>
      </RouterLink>
    </nav>

    <ToastContainer />
  </div>
</template>
