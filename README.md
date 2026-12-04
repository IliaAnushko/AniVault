# AniVault

Однопользовательское клиент-серверное веб-приложение для учёта, каталогизации и отслеживания просмотра аниме с использованием официального **MyAnimeList API v2** и локальной базы данных **SQLite**.

## Возможности

- **Обзор (`/overview`)**: быстрый доступ к текущим тайтлам («Смотрю») с кнопкой `+1` серии, избранному и последним обновлениям.
- **Каталог MAL (`/catalog`, `/anime/:id`)**: поиск по названию, рейтинговые и сезонные подборки, полные карточки аниме с локальным кэшированием метаданных в SQLite и офлайн-фолбэком при недоступности API.
- **Моя библиотека (`/library`)**: 5 статусов просмотра («Смотрю», «Просмотрено», «В планах», «Отложено», «Брошено»), отметка «Избранное», фильтры по статусу, жанру, типу и названию, сортировка, валидация границ серий, автопереход в «Просмотрено» при достижении последней серии, оценки `1–10`, даты и заметки.
- **Статистика и достижения (`/stats`)**: сводка по статусам, суммарные серии и часы, средняя оценка, гистограмма оценок, профиль жанров и автоматическая система достижений (по количеству, жанрам, оценкам и заметкам).
- **Настройки и резервное копирование (`/settings`)**: диагностика подключения к MyAnimeList API v2, экспорт и импорт коллекции в формате JSON, переключатель тёмной (по умолчанию) и светлой темы, встроенная справка.

## Стек технологий

**Frontend:**
- Vue 3 (Composition API)
- Vue Router
- Pinia
- Tailwind CSS v4
- Vite
- `@lucide/vue`

**Backend & Хранение данных:**
- Node.js (v22+) + Express
- Prisma ORM + SQLite
- MyAnimeList API v2 (`X-MAL-CLIENT-ID`)

## Структура проекта

```text
AniVault/
├── prisma/
│   ├── migrations/         # Миграции SQLite
│   └── schema.prisma       # Схема БД (AnimeCache, Genre, Studio, WatchEntry, Achievement)
├── server/
│   ├── constants/          # Статусы, перечисления, класс ошибок
│   ├── lib/                # Конфигурация env и клиент Prisma
│   ├── routes/             # REST API маршруты (/api/*)
│   ├── services/           # MAL API клиент, кэш, библиотека, статистика, ачивки, бэкап
│   └── index.js            # Точка входа Express-сервера
├── src/
│   ├── assets/styles/      # Глобальные стили и настройка Tailwind CSS
│   ├── components/         # UI-компоненты (anime, common, layout)
│   ├── constants/          # Константы статусов, сортировок и сезонов
│   ├── router/             # Маршрутизация Vue Router
│   ├── services/           # Клиент REST API
│   ├── stores/             # Хранилища состояния Pinia (library, theme, toast, appStatus)
│   ├── utils/              # Форматтеры дат, типов медиа и прогресса
│   ├── views/              # Страницы (Overview, Catalog, AnimeDetails, Library, Stats, Settings)
│   ├── App.vue
│   └── main.js
├── .env.example
├── package.json
└── vite.config.js          # Настройка Vite + Tailwind CSS + proxy /api -> :3001
```

## Установка, настройка и запуск

1. Установите зависимости:
   ```sh
   npm install
   ```

2. Настройте переменные окружения (при необходимости скопируйте `.env.example` в `.env`):
   ```env
   PORT=3001
   DATABASE_URL="file:./dev.db"
   MAL_CLIENT_ID="ваш_client_id_из_myanimelist"
   MAL_CACHE_TTL_HOURS=24
   ```
   Client ID можно получить на странице [MyAnimeList API Config](https://myanimelist.net/apiconfig).

3. Сгенерируйте Prisma Client и примените миграции SQLite:
   ```sh
   npm run db:generate
   npm run db:migrate
   ```

4. Запустите приложение (одновременно backend API и frontend Vite):
   ```sh
   npm run dev
   ```
   - Клиент: `http://localhost:5173`
   - Сервер API: `http://localhost:3001` (проксируется через `/api`)

## Полезные команды

- `npm run build` — production-сборка клиентской части
- `npm run format` — форматирование исходного кода Prettier (`src/` и `server/`)
- `npm run db:studio` — просмотр базы данных через Prisma Studio
