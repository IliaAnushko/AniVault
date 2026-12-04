<script setup>
import { ref } from 'vue'
import { Heart } from '@lucide/vue'

const props = defineProps({
  active: {
    type: Boolean,
    default: false,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  label: {
    type: String,
    default: '',
  },
  size: {
    type: String,
    default: 'md', // 'sm' | 'md'
  },
})

const emit = defineEmits(['toggle'])

const bursting = ref(false)
const dots = Array.from({ length: 6 }, (_, i) => {
  const angle = (i / 6) * Math.PI * 2 + 0.35
  return {
    id: i,
    tx: `${Math.round(Math.cos(angle) * 16)}px`,
    ty: `${Math.round(Math.sin(angle) * 16)}px`,
  }
})

function handleClick() {
  if (props.disabled) return
  if (!props.active) {
    bursting.value = false
    requestAnimationFrame(() => {
      bursting.value = true
      setTimeout(() => {
        bursting.value = false
      }, 420)
    })
  }
  emit('toggle')
}
</script>

<template>
  <button
    type="button"
    :disabled="disabled"
    :aria-pressed="active"
    :aria-label="active ? 'Убрать из избранного' : 'Добавить в избранное'"
    :class="[label ? 'px-3 py-2 gap-2' : size === 'sm' ? 'h-8 w-8' : 'h-9 w-9']"
    class="btn-tactile relative inline-flex shrink-0 items-center justify-center rounded-xl border text-xs font-semibold"
    :style="
      active
        ? {
            backgroundColor: 'var(--color-accent-soft)',
            borderColor: 'color-mix(in srgb, var(--color-accent) 42%, transparent)',
            color: 'var(--color-accent)',
          }
        : {
            backgroundColor: 'var(--color-surface-2)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-muted-foreground)',
          }
    "
    @click="handleClick"
  >
    <span class="relative flex items-center justify-center">
      <Heart
        :class="[
          size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4',
          active ? 'fill-current scale-105' : '',
          bursting ? 'heart-pop' : '',
        ]"
        class="transition-transform duration-200"
      />
      <span v-if="bursting" aria-hidden="true" class="pointer-events-none absolute inset-0">
        <i
          v-for="dot in dots"
          :key="dot.id"
          class="burst-dot"
          :style="{ '--tx': dot.tx, '--ty': dot.ty }"
        ></i>
      </span>
    </span>
    <span v-if="label">{{ label }}</span>
  </button>
</template>

<style scoped>
@keyframes heartPop {
  0% {
    transform: scale(0.82);
  }
  50% {
    transform: scale(1.18);
  }
  100% {
    transform: scale(1.05);
  }
}

@keyframes dotFly {
  0% {
    opacity: 0.9;
    transform: translate(-50%, -50%) scale(0.8);
  }
  100% {
    opacity: 0;
    transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(0.4);
  }
}

.heart-pop {
  animation: heartPop 260ms var(--ease-out);
}

.burst-dot {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 4px;
  height: 4px;
  border-radius: 9999px;
  background-color: var(--color-accent);
  animation: dotFly 380ms var(--ease-out) forwards;
}

@media (prefers-reduced-motion: reduce) {
  .heart-pop,
  .burst-dot {
    animation: none;
  }
}
</style>
