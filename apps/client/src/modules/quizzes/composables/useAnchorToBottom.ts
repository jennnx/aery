import { ref, nextTick, onMounted, onUnmounted } from 'vue'
import { useMutationObserver } from '@vueuse/core'

type ScrollBehaviorEx = 'smooth' | 'instant'

/**
 * Keeps the given container ref anchored to the bottom of its scrollable area.
 * @param threshold - The number of pixels of offset to detect if the container is at the bottom. More pixels = more sticky
 */
export function useAnchorToBottom(threshold: number = 50) {
  const containerRef = ref<HTMLElement | null>(null)
  const isAnchored = ref(true)

  const scrollToBottom = (behavior: ScrollBehaviorEx = 'smooth') => {
    nextTick(() => {
      const el = containerRef.value
      if (el) {
        el.scrollTo({
          top: el.scrollHeight - el.clientHeight + threshold,
          behavior,
        })
      }
    })
  }

  const handleScroll = () => {
    const el = containerRef.value
    if (!el) return

    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - threshold
    isAnchored.value = atBottom
  }

  useMutationObserver(
    containerRef,
    (mutations) => {
      if (mutations[0] && isAnchored.value) {
        const el = containerRef.value
        if (el) {
          scrollToBottom('smooth')
        }
      }
    },
    {
      childList: true,
      subtree: true,
      characterData: true,
    },
  )

  onMounted(() => {
    const el = containerRef.value
    if (el) {
      el.addEventListener('scroll', handleScroll)
    }

    // Scroll on container mount
    scrollToBottom('instant')
  })

  onUnmounted(() => {
    const el = containerRef.value
    if (el) {
      el.removeEventListener('scroll', handleScroll)
    }
  })

  return { containerRef, scrollToBottom, isAnchored }
}
