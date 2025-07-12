import { ref } from 'vue'

export type CanvasMode = 'build' | 'logic' | 'configuration'

export function useCanvas() {
  const mode = ref<CanvasMode>('build')

  function switchMode(newMode: CanvasMode) {
    mode.value = newMode
  }

  return {
    mode,
    switchMode,
  }
}
