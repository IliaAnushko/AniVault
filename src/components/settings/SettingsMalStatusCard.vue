<script setup>
import { RefreshCw, KeyRound, Check, AlertTriangle, ExternalLink } from '@lucide/vue'

defineProps({
  malInfo: {
    type: Object,
    default: null,
  },
  health: {
    type: Object,
    default: null,
  },
  checking: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['check'])
</script>

<template>
  <div class="glass-panel rounded-[var(--radius-xl)] p-4 sm:p-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <KeyRound class="h-5 w-5 shrink-0" style="color: var(--color-accent)" />
        <h2 class="font-heading text-base font-bold">Статус MyAnimeList API v2</h2>
      </div>

      <button
        type="button"
        :disabled="checking"
        class="btn-tactile inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50 sm:w-auto"
        style="background-color: var(--color-accent)"
        @click="emit('check')"
      >
        <RefreshCw :class="{ 'animate-spin': checking }" class="h-3.5 w-3.5" />
        <span>Проверить связь</span>
      </button>
    </div>

    <div class="mt-4 space-y-4">
      <div
        :style="
          malInfo?.reachable
            ? {
                borderColor: 'color-mix(in srgb, var(--color-status-completed) 40%, transparent)',
                backgroundColor:
                  'color-mix(in srgb, var(--color-status-completed) 10%, transparent)',
              }
            : malInfo?.configured
              ? {
                  borderColor: 'color-mix(in srgb, var(--color-status-planned) 40%, transparent)',
                  backgroundColor:
                    'color-mix(in srgb, var(--color-status-planned) 10%, transparent)',
                }
              : {
                  borderColor: 'color-mix(in srgb, var(--color-status-hold) 40%, transparent)',
                  backgroundColor: 'color-mix(in srgb, var(--color-status-hold) 10%, transparent)',
                }
        "
        class="flex items-start gap-3 rounded-xl border p-3.5 text-sm"
      >
        <Check
          v-if="malInfo?.reachable"
          class="mt-0.5 h-4 w-4 shrink-0"
          style="color: var(--color-status-completed)"
        />
        <AlertTriangle
          v-else
          class="mt-0.5 h-4 w-4 shrink-0"
          style="color: var(--color-status-hold)"
        />
        <div>
          <div class="font-semibold">
            {{ malInfo?.message || 'Статус не определён' }}
          </div>
          <div v-if="health" class="font-mono-num mt-1 text-xs opacity-85">
            SQLite: активна • Кэш: {{ health.stats.cachedTitles }} • В списке:
            {{ health.stats.libraryEntries }} • TTL: {{ health.cacheTtlHours }} ч.
          </div>
        </div>
      </div>

      <div
        class="border-t pt-4 text-xs leading-relaxed"
        style="border-color: var(--color-border); color: var(--color-muted-foreground)"
      >
        <div class="font-semibold" style="color: var(--color-foreground)">
          Как получить и подключить MAL_CLIENT_ID:
        </div>
        <ol class="mt-2 list-decimal space-y-1.5 pl-4">
          <li>
            Войдите на
            <a
              href="https://myanimelist.net/apiconfig"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-0.5 font-semibold underline"
              style="color: var(--color-accent)"
            >
              myanimelist.net/apiconfig
              <ExternalLink class="h-3 w-3" />
            </a>
            и создайте приложение (<strong>Create ID</strong>) типа <code>web</code>.
          </li>
          <li>
            Скопируйте <strong>Client ID</strong> и запишите в файл <code>AniVault/.env</code> в
            строку <code>MAL_CLIENT_ID="..."</code>.
          </li>
          <li>
            Нажмите <strong>«Проверить связь»</strong> — сервер подхватит ключ из файла
            автоматически.
          </li>
        </ol>
      </div>
    </div>
  </div>
</template>
