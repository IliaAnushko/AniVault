<script setup>
import { computed } from 'vue'
import { WATCH_STATUS_MAP } from '@/constants/anime'

const props = defineProps({
  status: {
    type: String,
    required: true,
  },
  compact: {
    type: Boolean,
    default: false,
  },
})

const meta = computed(
  () =>
    WATCH_STATUS_MAP[props.status] || {
      label: props.status,
      shortLabel: props.status,
      color: 'var(--color-muted-foreground)',
      badgeStyle: {
        color: 'var(--color-muted-foreground)',
        borderColor: 'var(--color-border)',
        backgroundColor: 'var(--color-surface-2)',
      },
    },
)
</script>

<template>
  <span
    :style="meta.badgeStyle"
    class="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap"
  >
    <span :style="{ backgroundColor: meta.color }" class="h-1.5 w-1.5 rounded-full"></span>
    <span>{{ compact ? meta.shortLabel : meta.label }}</span>
  </span>
</template>
