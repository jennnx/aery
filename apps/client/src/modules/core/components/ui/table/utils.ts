import type { Updater } from '@tanstack/vue-table'
import type { Ref } from 'vue'

export function valueUpdater<TValue>(updaterOrValue: Updater<TValue>, ref: Ref<TValue>) {
  ref.value =
    typeof updaterOrValue === 'function'
      ? (updaterOrValue as (old: TValue) => TValue)(ref.value)
      : updaterOrValue
}
