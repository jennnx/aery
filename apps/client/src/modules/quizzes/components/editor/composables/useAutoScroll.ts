import { ref, type Ref } from 'vue'

export function useAutoScroll(containerRef: Ref<HTMLElement | undefined>) {
  const isUserScrolling = ref(false)
  const previousScrollTop = ref(0)

  const handleScroll = (event: Event) => {
    if (!containerRef.value) return

    const target = event.target as HTMLElement
    const currentScrollTop = target.scrollTop
    const scrollHeight = target.scrollHeight
    const clientHeight = target.clientHeight

    // User is scrolling up
    if (currentScrollTop < previousScrollTop.value) {
      isUserScrolling.value = true
    }

    // User scrolled to bottom (within 10px threshold)
    if (currentScrollTop + clientHeight >= scrollHeight - 10) {
      isUserScrolling.value = false
    }

    previousScrollTop.value = currentScrollTop
  }

  const scrollToBottom = () => {
    if (!isUserScrolling.value && containerRef.value) {
      containerRef.value.scrollTo({
        top: containerRef.value.scrollHeight,
        behavior: 'smooth',
      })
    }
  }

  return {
    isUserScrolling,
    handleScroll,
    scrollToBottom,
  }
}
