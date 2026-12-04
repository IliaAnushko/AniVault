<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ChevronDown, Search, X } from '@lucide/vue'

const props = defineProps({
  modelValue: {
    type: Array,
    default: () => [],
  },
  options: {
    type: Array,
    default: () => [], // [{ id, name, count? }]
  },
  label: {
    type: String,
    default: 'Фильтр',
  },
  placeholder: {
    type: String,
    default: 'Поиск...',
  },
  searchable: {
    type: Boolean,
    default: true,
  },
  align: {
    type: String,
    default: 'left', // 'left' | 'right'
  },
})

const emit = defineEmits(['update:modelValue'])

const open = ref(false)
const query = ref('')
const triggerRef = ref(null)
const menuRef = ref(null)
const isDesktop = ref(typeof window !== 'undefined' ? window.innerWidth >= 640 : true)
const menuCoords = ref({ top: 0, left: 0, width: 288, origin: 'top left' })

const selectedSet = computed(() => new Set(props.modelValue.map(String)))

const filteredOptions = computed(() => {
  const needle = query.value.trim().toLowerCase()
  if (!needle) return props.options
  return props.options.filter((opt) =>
    `${opt.name || ''} ${opt.nameEn || ''} ${opt.label || ''}`.toLowerCase().includes(needle),
  )
})

function updatePosition() {
  if (typeof window === 'undefined') return
  isDesktop.value = window.innerWidth >= 640
  if (!isDesktop.value || !triggerRef.value) return

  const rect = triggerRef.value.getBoundingClientRect()
  const menuWidth = 288
  const margin = 12
  const spaceBelow = window.innerHeight - rect.bottom
  const openUpward = spaceBelow < 260 && rect.top > spaceBelow

  let left = props.align === 'right' ? rect.right - menuWidth : rect.left
  if (left + menuWidth > window.innerWidth - margin) {
    left = Math.max(margin, window.innerWidth - menuWidth - margin)
  }
  if (left < margin) {
    left = margin
  }

  if (openUpward) {
    menuCoords.value = {
      top: Math.max(margin, rect.top - 8),
      left,
      width: menuWidth,
      upward: true,
      origin: props.align === 'right' ? 'bottom right' : 'bottom left',
    }
  } else {
    menuCoords.value = {
      top: rect.bottom + 8,
      left,
      width: menuWidth,
      upward: false,
      origin: props.align === 'right' ? 'top right' : 'top left',
    }
  }
}

async function toggleOpen() {
  open.value = !open.value
  if (open.value) {
    await nextTick()
    updatePosition()
  }
}

function toggleOption(id) {
  const exists = selectedSet.value.has(String(id))
  const next = exists
    ? props.modelValue.filter((v) => String(v) !== String(id))
    : [...props.modelValue, id]
  emit('update:modelValue', next)
}

function clearSelection() {
  emit('update:modelValue', [])
}

function onClickOutside(event) {
  if (!open.value) return
  const target = event.target
  if (triggerRef.value?.contains(target) || menuRef.value?.contains(target)) {
    return
  }
  open.value = false
}

function onKeydown(event) {
  if (event.key === 'Escape' && open.value) {
    open.value = false
  }
}

function onViewportChange() {
  if (open.value) {
    updatePosition()
  }
}

watch(open, (val) => {
  if (val) {
    window.addEventListener('scroll', onViewportChange, true)
    window.addEventListener('resize', onViewportChange)
  } else {
    window.removeEventListener('scroll', onViewportChange, true)
    window.removeEventListener('resize', onViewportChange)
  }
})

onMounted(() => {
  document.addEventListener('pointerdown', onClickOutside)
  document.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onClickOutside)
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('scroll', onViewportChange, true)
  window.removeEventListener('resize', onViewportChange)
})

const desktopStyle = computed(() => {
  if (!isDesktop.value) {
    return { backgroundColor: 'var(--color-surface-1)' }
  }
  return {
    backgroundColor: 'var(--color-surface-1)',
    top: `${menuCoords.value.top}px`,
    left: `${menuCoords.value.left}px`,
    width: `${menuCoords.value.width}px`,
    transform: menuCoords.value.upward ? 'translateY(-100%)' : undefined,
    transformOrigin: menuCoords.value.origin,
  }
})
</script>

<template>
  <div class="relative w-full lg:w-auto">
    <button
      ref="triggerRef"
      type="button"
      :aria-expanded="open"
      class="btn-tactile inline-flex h-11 w-full items-center justify-between gap-2 rounded-xl border px-3 text-xs font-medium transition sm:h-10 sm:text-sm lg:w-auto"
      :style="
        modelValue.length > 0
          ? {
              backgroundColor: 'var(--color-accent-soft)',
              borderColor: 'color-mix(in srgb, var(--color-accent) 40%, transparent)',
              color: 'var(--color-foreground)',
            }
          : {
              backgroundColor: 'var(--color-surface-2)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-foreground)',
            }
      "
      @click="toggleOpen"
    >
      <span class="truncate">{{ label }}</span>
      <span class="flex items-center gap-1.5">
        <span
          v-if="modelValue.length > 0"
          class="font-mono-num rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-white"
          style="background-color: var(--color-accent)"
        >
          {{ modelValue.length }}
        </span>
        <ChevronDown
          :class="{ 'rotate-180': open }"
          class="h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-150"
        />
      </span>
    </button>

    <Teleport to="body">
      <div
        v-if="open && !isDesktop"
        class="fixed inset-0 z-[65] bg-black/50 backdrop-blur-[1px]"
        @click="open = false"
      ></div>

      <Transition name="popover">
        <div
          v-if="open"
          ref="menuRef"
          :style="desktopStyle"
          :class="
            isDesktop
              ? 'glass-panel fixed z-[70] rounded-2xl p-3.5 shadow-2xl'
              : 'glass-panel fixed inset-x-3 bottom-20 z-[70] rounded-2xl p-3.5 shadow-2xl'
          "
        >
          <div class="mb-2 flex items-center justify-between sm:hidden">
            <span class="font-heading text-sm font-bold">{{ label }}</span>
            <button
              type="button"
              class="rounded-lg p-1 opacity-70 hover:opacity-100"
              aria-label="Закрыть фильтр"
              @click="open = false"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <div v-if="searchable" class="relative mb-2">
            <Search
              class="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 opacity-60"
            />
            <input
              v-model="query"
              type="search"
              :placeholder="placeholder"
              class="h-9 w-full rounded-lg border pr-7 pl-8 text-xs focus:outline-none sm:h-8"
              style="
                background-color: var(--color-surface-2);
                border-color: var(--color-border);
                color: var(--color-foreground);
              "
            />
            <button
              v-if="query"
              type="button"
              class="absolute top-1/2 right-2 -translate-y-1/2 opacity-60 hover:opacity-100"
              aria-label="Очистить поиск"
              @click="query = ''"
            >
              <X class="h-3 w-3" />
            </button>
          </div>

          <div class="mb-2 flex items-center justify-between px-1 text-[11px]">
            <span style="color: var(--color-muted-foreground)">
              Выбрано: <strong class="font-mono-num">{{ modelValue.length }}</strong>
            </span>
            <button
              v-if="modelValue.length > 0"
              type="button"
              class="font-semibold hover:underline"
              style="color: var(--color-accent)"
              @click="clearSelection"
            >
              Сбросить
            </button>
          </div>

          <ul class="max-h-56 space-y-0.5 overflow-y-auto pr-1 sm:max-h-64">
            <li
              v-if="filteredOptions.length === 0"
              class="px-2 py-4 text-center text-xs opacity-60"
            >
              Ничего не найдено
            </li>
            <li v-for="opt in filteredOptions" :key="opt.id ?? opt.value">
              <button
                type="button"
                role="checkbox"
                :aria-checked="selectedSet.has(String(opt.id ?? opt.value))"
                class="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors hover:bg-[var(--color-surface-3)] sm:min-h-[32px]"
                @click="toggleOption(opt.id ?? opt.value)"
              >
                <span class="flex min-w-0 items-center gap-2.5">
                  <span
                    class="flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors duration-150"
                    :style="
                      selectedSet.has(String(opt.id ?? opt.value))
                        ? {
                            backgroundColor: 'var(--color-accent)',
                            borderColor: 'var(--color-accent)',
                            color: 'var(--color-on-accent)',
                          }
                        : {
                            backgroundColor: 'var(--color-surface-1)',
                            borderColor: 'var(--color-border-strong)',
                          }
                    "
                  >
                    <svg
                      viewBox="0 0 16 16"
                      class="h-3 w-3 fill-none stroke-current"
                      stroke-width="2.2"
                    >
                      <path
                        d="M3.5 8.5L6.5 11.5L12.5 4.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        :class="
                          selectedSet.has(String(opt.id ?? opt.value))
                            ? 'check-drawn'
                            : 'check-hidden'
                        "
                      />
                    </svg>
                  </span>
                  <span class="truncate">{{ opt.name || opt.label }}</span>
                </span>
                <span
                  v-if="opt.count !== undefined"
                  class="font-mono-num shrink-0 text-[11px]"
                  style="color: var(--color-muted-foreground)"
                >
                  {{ opt.count }}
                </span>
              </button>
            </li>
          </ul>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.check-hidden {
  stroke-dasharray: 18;
  stroke-dashoffset: 18;
  transition: stroke-dashoffset 140ms var(--ease-out);
}

.check-drawn {
  stroke-dasharray: 18;
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 180ms var(--ease-out);
}
</style>
