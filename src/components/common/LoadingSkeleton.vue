<script setup>
defineProps({
  count: {
    type: Number,
    default: 8,
  },
  variant: {
    type: String,
    default: 'grid', // 'grid' | 'list'
  },
})
</script>

<template>
  <div
    v-if="variant === 'grid'"
    class="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 min-[2100px]:grid-cols-8"
  >
    <div v-for="i in count" :key="i" class="animate-pulse space-y-2.5">
      <div
        class="aspect-[3/4] w-full rounded-[var(--radius-lg)]"
        style="background-color: var(--color-surface-2)"
      ></div>
      <div class="h-4 w-4/5 rounded" style="background-color: var(--color-surface-2)"></div>
      <div class="h-3 w-1/2 rounded" style="background-color: var(--color-surface-2)"></div>
    </div>
  </div>
  <div v-else class="divide-y" style="border-color: var(--color-border)">
    <div
      v-for="i in count"
      :key="i"
      class="flex animate-pulse items-center gap-4 py-4"
      style="border-color: var(--color-border)"
    >
      <div
        class="h-20 w-14 shrink-0 rounded-lg"
        style="background-color: var(--color-surface-2)"
      ></div>
      <div class="flex-1 space-y-2">
        <div class="h-4 w-2/3 rounded" style="background-color: var(--color-surface-2)"></div>
        <div class="h-3 w-1/3 rounded" style="background-color: var(--color-surface-2)"></div>
        <div class="h-2 w-full rounded" style="background-color: var(--color-surface-2)"></div>
      </div>
    </div>
  </div>
</template>
