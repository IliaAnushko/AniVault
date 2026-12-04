<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  modelValue: {
    type: [String, Number],
    required: true,
  },
  options: {
    type: Array,
    required: true, // [{ value, label, icon?, count? }]
  },
  ariaLabel: {
    type: String,
    default: 'Переключатель разделов',
  },
  size: {
    type: String,
    default: 'md', // 'sm' | 'md'
  },
})

const emit = defineEmits(['update:modelValue'])

const containerRef = ref(null)
const btnRefs = ref([])
const pillStyle = ref({
  transform: 'translate3d(0px, 0px, 0)',
  width: '0px',
  height: '0px',
  opacity: 0,
})

let rafId = null
let currentX = 0
let currentY = 0
let velocityX = 0
let targetX = 0
let targetY = 0
let targetW = 0
let targetH = 0
let currentW = 0
let currentH = 0
let initialized = false

function setBtnRef(el, idx) {
  if (el) btnRefs.value[idx] = el
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function measureTarget() {
  const idx = props.options.findIndex((o) => o.value === props.modelValue)
  const btn = btnRefs.value[idx]
  if (!btn) return false
  targetX = btn.offsetLeft
  targetY = btn.offsetTop
  targetW = btn.offsetWidth
  targetH = btn.offsetHeight
  return true
}

function stopLoop() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
}

function scrollActiveIntoView() {
  const idx = props.options.findIndex((o) => o.value === props.modelValue)
  const btn = btnRefs.value[idx]
  if (btn && typeof btn.scrollIntoView === 'function') {
    btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })
  }
}

function runSpring() {
  stopLoop()
  let lastTs = performance.now()
  const sameRow = Math.abs(targetY - currentY) < 2

  if (!sameRow) {
    currentX = targetX
    currentY = targetY
    currentW = targetW
    currentH = targetH
    velocityX = 0
    pillStyle.value = {
      width: `${targetW}px`,
      height: `${targetH}px`,
      opacity: 1,
      transform: `translate3d(${targetX}px, ${targetY}px, 0)`,
    }
    return
  }

  const tick = (now) => {
    const dt = Math.min((now - lastTs) / 1000, 0.032)
    lastTs = now

    const stiffness = 320
    const damping = 26
    const force = (targetX - currentX) * stiffness
    const accel = force - velocityX * damping
    velocityX += accel * dt
    currentX += velocityX * dt
    currentW += (targetW - currentW) * Math.min(1, dt * 18)
    currentH = targetH

    const speedNorm = Math.min(Math.abs(velocityX) / 1500, 0.14)
    pillStyle.value = {
      width: `${currentW.toFixed(2)}px`,
      height: `${currentH.toFixed(2)}px`,
      opacity: 1,
      transform: `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0) scale(${(1 + speedNorm).toFixed(4)}, ${(1 - speedNorm * 0.45).toFixed(4)})`,
    }

    const done =
      Math.abs(targetX - currentX) < 0.35 &&
      Math.abs(velocityX) < 2 &&
      Math.abs(targetW - currentW) < 0.5

    if (done) {
      currentX = targetX
      currentY = targetY
      currentW = targetW
      currentH = targetH
      velocityX = 0
      pillStyle.value = {
        width: `${targetW}px`,
        height: `${targetH}px`,
        opacity: 1,
        transform: `translate3d(${targetX}px, ${targetY}px, 0)`,
      }
      rafId = null
      return
    }

    rafId = requestAnimationFrame(tick)
  }

  rafId = requestAnimationFrame(tick)
}

async function syncPill(animate = true) {
  await nextTick()
  if (!measureTarget()) return

  if (!initialized || !animate || prefersReducedMotion()) {
    currentX = targetX
    currentY = targetY
    currentW = targetW
    currentH = targetH
    velocityX = 0
    initialized = true
    pillStyle.value = {
      width: `${targetW}px`,
      height: `${targetH}px`,
      opacity: 1,
      transform: `translate3d(${targetX}px, ${targetY}px, 0)`,
    }
    return
  }
  runSpring()
  scrollActiveIntoView()
}

function handleResize() {
  syncPill(false)
}

watch(
  () => [props.modelValue, props.options],
  () => syncPill(true),
  { deep: true },
)

onMounted(() => {
  syncPill(false)
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  stopLoop()
  window.removeEventListener('resize', handleResize)
})
</script>

<template>
  <div
    ref="containerRef"
    role="tablist"
    :aria-label="ariaLabel"
    class="no-scrollbar relative flex w-full max-w-full flex-nowrap items-center gap-0.5 overflow-x-auto rounded-xl border p-1 sm:inline-flex sm:w-auto sm:flex-wrap"
    style="background-color: var(--color-surface-2); border-color: var(--color-border)"
  >
    <span
      aria-hidden="true"
      class="pointer-events-none absolute top-0 left-0 rounded-lg"
      :style="{
        ...pillStyle,
        backgroundColor: 'var(--color-surface-1)',
        border: '1px solid var(--color-border)',
        boxShadow: 'inset 0 1px 0 var(--color-highlight), var(--shadow-sm)',
      }"
    ></span>

    <button
      v-for="(option, idx) in options"
      :key="option.value"
      :ref="(el) => setBtnRef(el, idx)"
      type="button"
      role="tab"
      :aria-selected="modelValue === option.value"
      :class="[
        size === 'sm'
          ? 'h-9 px-3 text-xs sm:h-8 sm:px-2.5'
          : 'h-10 px-3.5 text-xs sm:h-9 sm:text-sm',
        modelValue === option.value
          ? 'text-[var(--color-foreground)]'
          : 'text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]',
      ]"
      class="btn-tactile relative z-10 inline-flex shrink-0 items-center gap-1.5 rounded-lg font-medium whitespace-nowrap transition-colors"
      @click="emit('update:modelValue', option.value)"
    >
      <component v-if="option.icon" :is="option.icon" class="h-3.5 w-3.5 shrink-0" />
      <span>{{ option.label }}</span>
      <span
        v-if="option.count !== undefined"
        class="font-mono-num rounded px-1.5 py-0.5 text-[11px] leading-none"
        :style="
          modelValue === option.value
            ? { backgroundColor: 'var(--color-accent-soft)', color: 'var(--color-accent)' }
            : { backgroundColor: 'var(--color-surface-3)', color: 'var(--color-muted-foreground)' }
        "
      >
        {{ option.count }}
      </span>
    </button>
  </div>
</template>
