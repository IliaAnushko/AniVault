<script setup>
import { computed, ref, watch } from 'vue'
import { Film } from '@lucide/vue'
import { formatMediaType } from '@/utils/formatters'

const props = defineProps({
  src: {
    type: String,
    default: null,
  },
  title: {
    type: String,
    default: 'Anime',
  },
  mediaType: {
    type: String,
    default: null,
  },
  aspectClass: {
    type: String,
    default: 'aspect-[3/4]',
  },
})

const failed = ref(false)

watch(
  () => props.src,
  () => {
    failed.value = false
  },
)

const initials = computed(() => {
  const words = String(props.title || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (words.length === 0) return 'AV'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[1][0]).toUpperCase()
})

const paletteStyle = computed(() => {
  const palettes = [
    'linear-gradient(155deg, #252b3b 0%, #151923 100%)',
    'linear-gradient(155deg, #2b2228 0%, #151820 100%)',
    'linear-gradient(155deg, #1f2b2b 0%, #141920 100%)',
    'linear-gradient(155deg, #2b261e 0%, #161820 100%)',
    'linear-gradient(155deg, #222633 0%, #13161e 100%)',
  ]
  const code = Array.from(String(props.title || '')).reduce((sum, ch) => sum + ch.charCodeAt(0), 0)
  return { background: palettes[code % palettes.length] }
})
</script>

<template>
  <div
    :class="aspectClass"
    class="relative w-full overflow-hidden rounded-[var(--radius-lg)] border"
    style="background-color: var(--color-surface-2); border-color: var(--color-border)"
  >
    <img
      v-if="src && !failed"
      :src="src"
      :alt="title"
      loading="lazy"
      class="h-full w-full object-cover transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-[1.03]"
      @error="failed = true"
    />
    <div
      v-else
      :style="paletteStyle"
      class="flex h-full w-full flex-col justify-between p-3 text-[#f3f1ec] select-none"
    >
      <div class="flex items-center justify-between text-[10px] font-medium text-white/70">
        <span class="rounded border border-white/15 bg-black/25 px-1.5 py-0.5">
          {{ formatMediaType(mediaType) }}
        </span>
        <Film class="h-3.5 w-3.5 opacity-75" />
      </div>
      <div>
        <div class="font-heading text-2xl font-bold tracking-tight text-white/30">
          {{ initials }}
        </div>
        <div class="mt-1 line-clamp-2 text-xs font-semibold leading-snug text-white/90">
          {{ title }}
        </div>
      </div>
    </div>
  </div>
</template>
