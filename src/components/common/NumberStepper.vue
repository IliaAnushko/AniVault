<script setup>
import { computed, ref, watch } from 'vue'
import { Minus, Plus } from '@lucide/vue'

const props = defineProps({
  modelValue: {
    type: Number,
    default: 0,
  },
  min: {
    type: Number,
    default: 0,
  },
  max: {
    type: Number,
    default: null,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  compact: {
    type: Boolean,
    default: false,
  },
  editable: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['update:modelValue', 'step'])

const previousValue = ref(props.modelValue)
const direction = ref(1)
const rolling = ref(false)
const limitNudge = ref(0) // -1 | 0 | 1

const atMin = computed(() => props.modelValue <= props.min)
const atMax = computed(() => props.max !== null && props.modelValue >= props.max)

watch(
  () => props.modelValue,
  (next, prev) => {
    if (next === prev || prev === undefined) return
    previousValue.value = prev
    direction.value = next > prev ? 1 : -1
    rolling.value = false
    requestAnimationFrame(() => {
      rolling.value = true
      setTimeout(() => {
        rolling.value = false
      }, 210)
    })
  },
)

function nudge(dir) {
  limitNudge.value = dir
  setTimeout(() => {
    limitNudge.value = 0
  }, 160)
}

function step(delta) {
  if (props.disabled) return
  const next = Number(props.modelValue || 0) + delta
  if (next < props.min) {
    nudge(-1)
    return
  }
  if (props.max !== null && next > props.max) {
    nudge(1)
    return
  }
  emit('update:modelValue', next)
  emit('step', delta)
}

function handleDirectInput(event) {
  const raw = Number(event.target.value)
  if (!Number.isInteger(raw) || raw < props.min) return
  if (props.max !== null && raw > props.max) return
  emit('update:modelValue', raw)
}
</script>

<template>
  <div
    class="inline-flex items-center gap-1 rounded-xl border p-1"
    style="background-color: var(--color-surface-2); border-color: var(--color-border)"
  >
    <button
      type="button"
      :disabled="disabled"
      :class="[
        compact ? 'h-7 w-7' : 'h-8 w-8',
        atMin ? 'opacity-40' : 'hover:bg-[var(--color-surface-3)]',
        limitNudge === -1 ? '-translate-x-0.5' : '',
      ]"
      class="btn-tactile flex items-center justify-center rounded-lg transition-transform duration-150"
      aria-label="Уменьшить количество серий"
      @click="step(-1)"
    >
      <Minus class="h-3.5 w-3.5" />
    </button>

    <div
      class="relative flex items-center justify-center overflow-hidden"
      :class="compact ? 'h-7 min-w-[2.5rem]' : 'h-8 min-w-[3.25rem]'"
    >
      <input
        v-if="editable"
        :value="modelValue"
        type="number"
        :min="min"
        :max="max ?? undefined"
        :disabled="disabled"
        class="font-mono-num w-full bg-transparent text-center text-sm font-semibold focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        :class="limitNudge !== 0 ? (limitNudge > 0 ? 'translate-x-0.5' : '-translate-x-0.5') : ''"
        aria-label="Количество просмотренных серий"
        @change="handleDirectInput"
      />
      <div
        v-else
        aria-live="polite"
        class="font-mono-num relative h-full w-full overflow-hidden text-center text-sm font-semibold"
        :class="limitNudge !== 0 ? (limitNudge > 0 ? 'translate-x-0.5' : '-translate-x-0.5') : ''"
      >
        <span
          :key="modelValue"
          :class="rolling ? (direction > 0 ? 'stepper-roll-up' : 'stepper-roll-down') : ''"
          class="flex h-full w-full items-center justify-center"
        >
          {{ modelValue }}
        </span>
      </div>
    </div>

    <button
      type="button"
      :disabled="disabled"
      :class="[
        compact ? 'h-7 w-7' : 'h-8 w-8',
        atMax ? 'opacity-40' : 'hover:bg-[var(--color-surface-3)]',
        limitNudge === 1 ? 'translate-x-0.5' : '',
      ]"
      class="btn-tactile flex items-center justify-center rounded-lg transition-transform duration-150"
      aria-label="Добавить 1 серию"
      @click="step(1)"
    >
      <Plus class="h-3.5 w-3.5" />
    </button>
  </div>
</template>

<style scoped>
@keyframes rollUp {
  from {
    opacity: 0.25;
    transform: translateY(45%);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes rollDown {
  from {
    opacity: 0.25;
    transform: translateY(-45%);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.stepper-roll-up {
  animation: rollUp 180ms var(--ease-out) both;
}

.stepper-roll-down {
  animation: rollDown 180ms var(--ease-out) both;
}

@media (prefers-reduced-motion: reduce) {
  .stepper-roll-up,
  .stepper-roll-down {
    animation: none;
  }
}
</style>
