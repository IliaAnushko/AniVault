<script setup>
import { useToastStore } from '@/stores/toast'
import { Check, AlertTriangle, Info, Trophy, X } from '@lucide/vue'

const toastStore = useToastStore()

function toneStyle(type) {
  if (type === 'achievement') {
    return {
      borderColor: 'color-mix(in srgb, var(--color-status-hold) 55%, transparent)',
    }
  }
  if (type === 'success') {
    return {
      borderColor: 'color-mix(in srgb, var(--color-status-completed) 45%, transparent)',
    }
  }
  if (type === 'error') {
    return {
      borderColor: 'color-mix(in srgb, var(--color-destructive) 50%, transparent)',
    }
  }
  if (type === 'warning') {
    return {
      borderColor: 'color-mix(in srgb, var(--color-status-hold) 50%, transparent)',
    }
  }
  return {
    borderColor: 'var(--color-border-strong)',
  }
}

function iconStyle(type) {
  if (type === 'achievement' || type === 'warning') {
    return {
      backgroundColor: 'color-mix(in srgb, var(--color-status-hold) 18%, transparent)',
      color: 'var(--color-status-hold)',
    }
  }
  if (type === 'success') {
    return {
      backgroundColor: 'color-mix(in srgb, var(--color-status-completed) 18%, transparent)',
      color: 'var(--color-status-completed)',
    }
  }
  if (type === 'error') {
    return {
      backgroundColor: 'color-mix(in srgb, var(--color-destructive) 18%, transparent)',
      color: 'var(--color-destructive)',
    }
  }
  return {
    backgroundColor: 'var(--color-accent-soft)',
    color: 'var(--color-accent)',
  }
}
</script>

<template>
  <div
    aria-live="polite"
    class="pointer-events-none fixed inset-x-3 bottom-20 z-50 flex flex-col gap-2.5 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-full sm:max-w-sm"
  >
    <TransitionGroup
      enter-active-class="transition duration-250 ease-[var(--ease-out)]"
      enter-from-class="translate-y-3 opacity-0 scale-95"
      enter-to-class="translate-y-0 opacity-100 scale-100"
      leave-active-class="transition duration-180 ease-[var(--ease-out)]"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="translate-y-2 opacity-0 scale-95"
    >
      <div
        v-for="item in toastStore.items"
        :key="item.id"
        :style="toneStyle(item.type)"
        class="glass-panel pointer-events-auto flex items-start gap-3 rounded-[var(--radius-lg)] p-3.5"
      >
        <div
          :style="iconStyle(item.type)"
          class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
        >
          <Trophy v-if="item.type === 'achievement'" class="h-4 w-4" />
          <Check v-else-if="item.type === 'success'" class="h-4 w-4" />
          <AlertTriangle
            v-else-if="item.type === 'error' || item.type === 'warning'"
            class="h-4 w-4"
          />
          <Info v-else class="h-4 w-4" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="text-sm font-semibold leading-snug">{{ item.title }}</p>
          <p
            v-if="item.message"
            class="mt-0.5 text-xs leading-relaxed"
            style="color: var(--color-muted-foreground)"
          >
            {{ item.message }}
          </p>
        </div>
        <button
          type="button"
          class="btn-tactile rounded-md p-1 opacity-60 hover:bg-[var(--color-surface-3)] hover:opacity-100"
          aria-label="Закрыть уведомление"
          @click="toastStore.remove(item.id)"
        >
          <X class="h-4 w-4" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
