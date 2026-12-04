import { createRouter, createWebHistory } from 'vue-router'
import OverviewView from '@/views/OverviewView.vue'
import CatalogView from '@/views/CatalogView.vue'
import AnimeDetailsView from '@/views/AnimeDetailsView.vue'
import LibraryView from '@/views/LibraryView.vue'
import StatsView from '@/views/StatsView.vue'
import SettingsView from '@/views/SettingsView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: '/overview',
    },
    {
      path: '/overview',
      name: 'overview',
      component: OverviewView,
      meta: { title: 'Главная — AniVault' },
    },
    {
      path: '/catalog',
      name: 'catalog',
      component: CatalogView,
      meta: { title: 'Каталог MAL — AniVault' },
    },
    {
      path: '/anime/:id',
      name: 'anime-details',
      component: AnimeDetailsView,
      meta: { title: 'Карточка аниме — AniVault' },
    },
    {
      path: '/library',
      name: 'library',
      component: LibraryView,
      meta: { title: 'Моя библиотека — AniVault' },
    },
    {
      path: '/stats',
      name: 'stats',
      component: StatsView,
      meta: { title: 'Статистика и достижения — AniVault' },
    },
    {
      path: '/settings',
      name: 'settings',
      component: SettingsView,
      meta: { title: 'Настройки — AniVault' },
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/overview',
    },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

router.afterEach((to) => {
  if (to.meta?.title) {
    document.title = to.meta.title
  }
})

export default router
