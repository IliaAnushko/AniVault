<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import { AlertTriangle } from '@lucide/vue'

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    default: 'Подтвердите действие',
  },
  message: {
    type: String,
    default: '',
  },
  confirmText: {
    type: String,
    default: 'Подтвердить',
  },
  cancelText: {
    type: String,
    default: 'Отмена',
  },
  danger: {
    type: Boolean,
    default: true,
  },
  loading: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['confirm', 'cancel'])

function onKeydown(e) {
  if (e.key === 'Escape' && props.open && !props.loading) {
    emit('cancel')
  }
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="open"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        @click.self="!loading && emit('cancel')"
      >
        <div
          role="dialog"
          aria-modal="true"
          class="glass-panel w-full max-w-md rounded-[var(--radius-xl)] p-6"
          style="background-color: var(--color-surface-1)"
        >
          <div class="flex items-start gap-3.5">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              :style="
                danger
                  ? {
                      backgroundColor:
                        'color-mix(in srgb, var(--color-destructive) 16%, transparent)',
                      color: 'var(--color-destructive)',
                    }
                  : {
                      backgroundColor: 'var(--color-accent-soft)',
                      color: 'var(--color-accent)',
                    }
              "
            >
              <AlertTriangle class="h-5 w-5" />
            </div>
            <div class="flex-1">
              <h3 class="font-heading text-base font-bold">{{ title }}</h3>
              <p
                v-if="message"
                class="mt-1.5 text-sm leading-relaxed"
                style="color: var(--color-muted-foreground)"
              >
                {{ message }}
              </p>
            </div>
          </div>

          <div class="mt-6 flex justify-end gap-2.5">
            <button
              type="button"
              class="btn-tactile rounded-xl border px-4 py-2 text-sm font-medium hover:bg-[var(--color-surface-2)]"
              style="border-color: var(--color-border)"
              :disabled="loading"
              @click="emit('cancel')"
            >
              {{ cancelText }}
            </button>
            <button
              type="button"
              :style="{
                backgroundColor: danger ? 'var(--color-destructive)' : 'var(--color-accent)',
                color: 'var(--color-on-accent)',
              }"
              class="btn-tactile rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-50"
              :disabled="loading"
              @click="emit('confirm')"
            >
              {{ loading ? 'Выполняется...' : confirmText }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
