<script setup>
import { X, RotateCcw } from '@lucide/vue'

defineProps({
  chips: {
    type: Array,
    default: () => [], // [{ key, label, valueLabel, onRemove }]
  },
})

const emit = defineEmits(['clearAll'])
</script>

<template>
  <div v-if="chips.length > 0" class="flex flex-wrap items-center gap-2 pt-1">
    <span class="text-xs font-medium" style="color: var(--color-muted-foreground)">
      Активные фильтры:
    </span>
    <button
      v-for="chip in chips"
      :key="chip.key"
      type="button"
      class="btn-tactile inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors"
      style="
        background-color: var(--color-accent-soft);
        border-color: color-mix(in srgb, var(--color-accent) 32%, transparent);
        color: var(--color-foreground);
      "
      @click="chip.onRemove()"
    >
      <span style="color: var(--color-muted-foreground)">{{ chip.label }}:</span>
      <span class="font-semibold">{{ chip.valueLabel }}</span>
      <X class="h-3 w-3 opacity-75" />
    </button>

    <button
      type="button"
      class="btn-tactile inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition-colors hover:bg-[var(--color-surface-2)]"
      style="color: var(--color-accent)"
      @click="emit('clearAll')"
    >
      <RotateCcw class="h-3 w-3" />
      <span>Сбросить все</span>
    </button>
  </div>
</template>
