<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { X, Star, Trash2 } from '@lucide/vue'
import { WATCH_STATUSES } from '@/constants/anime'
import { toInputDate } from '@/utils/formatters'
import NumberStepper from '@/components/common/NumberStepper.vue'
import FavoriteHeartButton from '@/components/common/FavoriteHeartButton.vue'

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  anime: {
    type: Object,
    default: null,
  },
  entry: {
    type: Object,
    default: null,
  },
  saving: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['close', 'save', 'delete'])

const form = reactive({
  status: 'plan_to_watch',
  watchedEpisodes: 0,
  score: null,
  isFavorite: false,
  startedAt: '',
  finishedAt: '',
  notes: '',
})

const validationError = ref('')

const maxEpisodes = computed(() => props.anime?.totalEpisodes ?? null)
const isEditing = computed(() => Boolean(props.entry?.id))

watch(
  () => [props.open, props.entry, props.anime],
  () => {
    if (!props.open) return
    validationError.value = ''
    if (props.entry) {
      form.status = props.entry.status || 'plan_to_watch'
      form.watchedEpisodes = props.entry.watchedEpisodes ?? 0
      form.score = props.entry.score ?? null
      form.isFavorite = Boolean(props.entry.isFavorite)
      form.startedAt = toInputDate(props.entry.startedAt)
      form.finishedAt = toInputDate(props.entry.finishedAt)
      form.notes = props.entry.notes || ''
    } else {
      form.status = 'plan_to_watch'
      form.watchedEpisodes = 0
      form.score = null
      form.isFavorite = false
      form.startedAt = ''
      form.finishedAt = ''
      form.notes = ''
    }
  },
  { immediate: true },
)

function selectStatus(status) {
  form.status = status
  onStatusChange()
}

function onStatusChange() {
  if (form.status === 'completed') {
    if (maxEpisodes.value && form.watchedEpisodes < maxEpisodes.value) {
      form.watchedEpisodes = maxEpisodes.value
    }
    if (!form.finishedAt) {
      form.finishedAt = new Date().toISOString().slice(0, 10)
    }
  } else if (form.status === 'watching' && !form.startedAt) {
    form.startedAt = new Date().toISOString().slice(0, 10)
  }
}

function handleEpisodeChange(val) {
  form.watchedEpisodes = val
  if (maxEpisodes.value && val === maxEpisodes.value) {
    form.status = 'completed'
    if (!form.finishedAt) {
      form.finishedAt = new Date().toISOString().slice(0, 10)
    }
  }
}

function handleSubmit() {
  validationError.value = ''
  const ep = Number(form.watchedEpisodes)
  if (!Number.isInteger(ep) || ep < 0) {
    validationError.value = 'Количество серий должно быть целым неотрицательным числом.'
    return
  }
  if (maxEpisodes.value !== null && ep > maxEpisodes.value) {
    validationError.value = `Количество серий не может превышать ${maxEpisodes.value}.`
    return
  }

  emit('save', {
    malId: props.anime?.malId,
    entryId: props.entry?.id,
    status: form.status,
    watchedEpisodes: ep,
    score: form.score,
    isFavorite: form.isFavorite,
    startedAt: form.startedAt || null,
    finishedAt: form.finishedAt || null,
    notes: form.notes.trim() || null,
  })
}

function onKeydown(e) {
  if (e.key === 'Escape' && props.open && !props.saving) {
    emit('close')
  }
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="open && anime"
        class="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
        @click.self="!saving && emit('close')"
      >
        <div
          role="dialog"
          aria-modal="true"
          class="glass-panel max-h-[92svh] w-full max-w-lg overflow-y-auto rounded-t-[var(--radius-xl)] p-5 sm:rounded-[var(--radius-xl)] sm:p-6"
          style="background-color: var(--color-surface-1)"
        >
          <div class="flex items-start justify-between gap-3">
            <div>
              <span class="text-xs font-semibold" style="color: var(--color-accent)">
                {{ isEditing ? 'Редактирование записи' : 'Добавление в библиотеку' }}
              </span>
              <h2 class="font-heading mt-0.5 text-lg font-bold">
                {{ anime.title }}
              </h2>
              <p
                v-if="anime.titleOriginal && anime.titleOriginal !== anime.title"
                class="mt-0.5 text-xs"
                style="color: var(--color-muted-foreground)"
              >
                {{ anime.titleOriginal }}
              </p>
            </div>
            <button
              type="button"
              class="btn-tactile rounded-lg p-1.5 opacity-65 hover:bg-[var(--color-surface-2)] hover:opacity-100"
              aria-label="Закрыть окно"
              @click="emit('close')"
            >
              <X class="h-5 w-5" />
            </button>
          </div>

          <form class="mt-5 space-y-5" @submit.prevent="handleSubmit">
            <!-- Статус -->
            <div>
              <label
                class="mb-2 block text-xs font-semibold"
                style="color: var(--color-muted-foreground)"
              >
                Статус просмотра
              </label>
              <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <button
                  v-for="item in WATCH_STATUSES"
                  :key="item.value"
                  type="button"
                  :style="
                    form.status === item.value
                      ? item.badgeStyle
                      : {
                          backgroundColor: 'var(--color-surface-2)',
                          borderColor: 'var(--color-border)',
                          color: 'var(--color-foreground)',
                        }
                  "
                  class="btn-tactile rounded-[var(--radius-md)] border px-3 py-2 text-xs font-semibold"
                  @click="selectStatus(item.value)"
                >
                  {{ item.label }}
                </button>
              </div>
            </div>

            <!-- Серии и Избранное -->
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  class="mb-2 block text-xs font-semibold"
                  style="color: var(--color-muted-foreground)"
                >
                  Просмотрено серий {{ maxEpisodes ? `(из ${maxEpisodes})` : '' }}
                </label>
                <NumberStepper
                  :model-value="form.watchedEpisodes"
                  :min="0"
                  :max="maxEpisodes"
                  @update:model-value="handleEpisodeChange"
                />
              </div>

              <div class="flex flex-col justify-end">
                <FavoriteHeartButton
                  :active="form.isFavorite"
                  :label="form.isFavorite ? 'В избранном' : 'В избранное'"
                  @toggle="form.isFavorite = !form.isFavorite"
                />
              </div>
            </div>

            <!-- Оценка 1..10 -->
            <div>
              <div class="mb-2 flex items-center justify-between">
                <label class="text-xs font-semibold" style="color: var(--color-muted-foreground)">
                  Ваша оценка
                </label>
                <button
                  v-if="form.score !== null"
                  type="button"
                  class="text-xs font-medium hover:underline"
                  style="color: var(--color-accent)"
                  @click="form.score = null"
                >
                  Сбросить
                </button>
              </div>
              <div class="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                <button
                  v-for="num in 10"
                  :key="num"
                  type="button"
                  :style="
                    form.score === num
                      ? {
                          backgroundColor:
                            'color-mix(in srgb, var(--color-status-hold) 20%, transparent)',
                          borderColor: 'var(--color-status-hold)',
                          color: 'var(--color-status-hold)',
                        }
                      : {
                          backgroundColor: 'var(--color-surface-2)',
                          borderColor: 'var(--color-border)',
                          color: 'var(--color-muted-foreground)',
                        }
                  "
                  class="font-mono-num btn-tactile flex h-9 items-center justify-center gap-0.5 rounded-lg border text-xs font-bold"
                  @click="form.score = form.score === num ? null : num"
                >
                  <Star v-if="form.score === num" class="h-3 w-3 fill-current" />
                  <span>{{ num }}</span>
                </button>
              </div>
            </div>

            <!-- Даты -->
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  class="mb-1.5 block text-xs font-semibold"
                  style="color: var(--color-muted-foreground)"
                >
                  Дата начала
                </label>
                <input
                  v-model="form.startedAt"
                  type="date"
                  class="font-mono-num h-10 w-full rounded-[var(--radius-md)] border px-3 text-xs focus:outline-none"
                  style="
                    background-color: var(--color-surface-2);
                    border-color: var(--color-border);
                    color: var(--color-foreground);
                  "
                />
              </div>
              <div>
                <label
                  class="mb-1.5 block text-xs font-semibold"
                  style="color: var(--color-muted-foreground)"
                >
                  Дата завершения
                </label>
                <input
                  v-model="form.finishedAt"
                  type="date"
                  class="font-mono-num h-10 w-full rounded-[var(--radius-md)] border px-3 text-xs focus:outline-none"
                  style="
                    background-color: var(--color-surface-2);
                    border-color: var(--color-border);
                    color: var(--color-foreground);
                  "
                />
              </div>
            </div>

            <!-- Заметка -->
            <div>
              <label
                class="mb-1.5 block text-xs font-semibold"
                style="color: var(--color-muted-foreground)"
              >
                Личная заметка
              </label>
              <textarea
                v-model="form.notes"
                rows="3"
                placeholder="Впечатления, на каком моменте остановились..."
                class="w-full rounded-[var(--radius-md)] border p-3 text-sm focus:outline-none"
                style="
                  background-color: var(--color-surface-2);
                  border-color: var(--color-border);
                  color: var(--color-foreground);
                "
              ></textarea>
            </div>

            <p
              v-if="validationError"
              class="rounded-xl border px-3 py-2 text-xs font-medium"
              style="
                border-color: color-mix(in srgb, var(--color-destructive) 40%, transparent);
                background-color: color-mix(in srgb, var(--color-destructive) 12%, transparent);
                color: var(--color-destructive);
              "
            >
              {{ validationError }}
            </p>

            <div class="flex items-center justify-between gap-3 pt-2">
              <button
                v-if="isEditing"
                type="button"
                :disabled="saving"
                class="btn-tactile inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-[var(--color-accent-soft)]"
                style="color: var(--color-destructive)"
                @click="emit('delete', entry)"
              >
                <Trash2 class="h-4 w-4" />
                <span>Удалить</span>
              </button>
              <span v-else></span>

              <div class="flex items-center gap-2">
                <button
                  type="button"
                  :disabled="saving"
                  class="btn-tactile rounded-xl border px-4 py-2 text-sm font-medium hover:bg-[var(--color-surface-2)]"
                  style="border-color: var(--color-border)"
                  @click="emit('close')"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  :disabled="saving"
                  class="btn-tactile rounded-xl px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  style="background-color: var(--color-accent)"
                >
                  {{ saving ? 'Сохранение...' : 'Сохранить' }}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
