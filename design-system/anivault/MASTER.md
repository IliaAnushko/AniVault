# Design System Master File — AniVault

**Project:** AniVault (Персональный трекер и каталог аниме)
**Calibrated:** 2026-12-04
**Category:** Editorial Media Catalog & Personal Watchlist Tracker
**Token files:** `tokens.json`, `tokens.css`
**Design Dials:** Variance 9/10 (Asymmetric Editorial) | Motion 7/10 (Spring & Custom Ease-Out) | Density 3/10 (Airy Showcase) + 8/10 (Dense Data Tables for Library & Stats)

---

## 1. Цветовая система (Тёмная по умолчанию + Светлая тема)

- **Запреты соблюдены:** `#000000` отсутствует, «AI Purple/Blue» (`indigo`/`violet` неон) исключён, используется ровно **1 основной акцент** (`Vermilion`, насыщенность ~63% < 80%).
- **Статусные цвета** используются только для семантических индикаторов статуса просмотра и прогресса (десатурированы для гармонии с основой).

### Тёмная тема (по умолчанию, `.dark`)

| Роль | Значение | CSS-переменная | Назначение |
|------|----------|----------------|------------|
| Background | `#0B0E14` | `--color-background` | Глубокий графитово-чернильный фон |
| Surface 1 | `#12161F` | `--color-surface-1` | Основные панели и карточки фокуса |
| Surface 2 | `#181D29` | `--color-surface-2` | Поля ввода, фильтры, табличные шапки |
| Surface 3 | `#212838` | `--color-surface-3` | Ховер-состояния и активные табы |
| Glass | `rgba(18, 22, 31, 0.78)` | `--color-glass` | Навбар, выдвижные панели, поповеры |
| Foreground | `#F3F1EC` | `--color-foreground` | Основной тёпло-белый текст |
| Muted Foreground | `#969DAE` | `--color-muted-foreground` | Подписи, метаданные |
| Border | `rgba(255, 255, 255, 0.08)` | `--color-border` | Разделители и 1px контуры |
| Specular Highlight | `rgba(255, 255, 255, 0.10)` | `--color-highlight` | Внутренний верхний блик Liquid Glass |
| Accent (Vermilion) | `#D6495B` | `--color-accent` | Главные CTA, активный фокус (S ≈ 63%) |
| Accent Hover | `#E05A6B` | `--color-accent-hover` | Состояние наведения |
| On Accent | `#FFFFFF` | `--color-on-accent` | Контраст текста на акценте |

### Светлая тема (`:root` / light)

| Роль | Значение | CSS-переменная | Назначение |
|------|----------|----------------|------------|
| Background | `#F6F4EF` | `--color-background` | Тёплая архивная бумага |
| Surface 1 | `#FFFFFF` | `--color-surface-1` | Фокусные панели |
| Surface 2 | `#EFECE4` | `--color-surface-2` | Инпуты, чипсы фильтров |
| Surface 3 | `#E5E1D6` | `--color-surface-3` | Ховер-состояния |
| Glass | `rgba(255, 255, 255, 0.80)` | `--color-glass` | Стеклянные панели |
| Foreground | `#151821` | `--color-foreground` | Графитовый текст |
| Muted Foreground | `#5F6676` | `--color-muted-foreground` | Вторичные подписи |
| Border | `rgba(21, 24, 33, 0.10)` | `--color-border` | Деликатные разделители |
| Specular Highlight | `rgba(255, 255, 255, 0.75)` | `--color-highlight` | Верхний блик светлого стекла |
| Accent (Vermilion) | `#C23B4D` | `--color-accent` | Контраст ≥ 5.2:1 с белым текстом |
| Accent Hover | `#B13243` | `--color-accent-hover` | Состояние наведения |
| On Accent | `#FFFFFF` | `--color-on-accent` | Текст на акценте |

---

## 2. Типографика (Кириллица + Технические цифры, без Inter и Serif)

- **Заголовки (`--font-heading`):** `'Onest', system-ui, sans-serif` — выразительный современный геометрический гротеск.
- **Интерфейс и текст (`--font-body`):** `'Golos Text', system-ui, sans-serif` — чёткая читаемость для описаний, фильтров и списков.
- **Цифры, эпизоды, оценки, даты (`--font-mono`):** `'JetBrains Mono', monospace` + `font-variant-numeric: tabular-nums`.
- **Google Fonts:** `https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Onest:wght@500;600;700;800&display=swap`

---

## 3. Пространство, радиусы и физика движения

### Радиусы
- `--radius-sm: 6px` (чипы, бейджи, теги жанров)
- `--radius-md: 10px` (кнопки, поля ввода, селекты)
- `--radius-lg: 14px` (фокусные панели, постеры)
- `--radius-xl: 20px` (модальные окна, крупные контейнеры)

### Кривые и длительности (`emil-design-eng` + `animate`)
- `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` — входы, поповеры, переходы (никакого `ease-in`).
- `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` — скольжение индикаторов вкладок.
- `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` — выдвижные панели и модалки.
- Нажатие кнопок: `:active { transform: scale(0.97); }` (`120–160ms var(--ease-out)`).
- Входы поповеров/модалок: минимум `scale(0.95) + opacity: 0` (без `scale(0)`), только `transform`, `opacity`, `clip-path`.
- Обязательны `@media (hover: hover) and (pointer: fine)` для hover-эффектов и `@media (prefers-reduced-motion: reduce)`.

---

## 4. Компоновка и анти-слоп правила

- **Никаких 3-колоночных одинаковых сеток карточек и отцентрированных Hero-блоков.**
- **Главная (`/overview`):** асимметричный editorial split (`1.6fr 1fr`), главный фокус-тайтл «Смотрю сейчас» слева + компактный список очереди и активности справа на линиях `divide-y` без лишних коробок; горизонтальная/асимметричная лента избранного. На `< 768px` жёсткий коллапс в 1 колонку.
- **Библиотека (`/library`) и Статистика (`/stats`):** «Анти-карточный минимализм» — строки списков и KPI группируются тонкими линиями `border-t`/`divide-y` и воздухом; карточки с Liquid Glass применяются только для фокусных панелей и модалок.
- **Никаких emoji** (только SVG-иконки `@lucide/vue`), никаких `01 / КАТЕГОРИЯ` префиксов, градиентных H1 и неоновых свечений.
