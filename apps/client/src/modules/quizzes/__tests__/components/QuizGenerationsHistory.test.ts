import { describe, it, expect, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { renderComponent } from '@/test/utils/render'
import QuizGenerationsHistory from '../../components/QuizGenerationsHistory.vue'
import { http, HttpResponse, delay } from 'msw'
import { server } from '@/test/mocks/server'
import QuizGenerationCard from '../../components/QuizGenerationCard.vue'

describe('QuizGenerationsHistory', () => {
  it('displays loading state when data is pending', async () => {
    // Override the handler BEFORE mounting the component
    server.use(
      http.get('*/api/quiz-idea/generations', async () => {
        // Use infinite delay to keep it in loading state
        await delay('infinite')
        return HttpResponse.json({
          ok: true,
          data: [],
        })
      }),
    )

    const wrapper = renderComponent(QuizGenerationsHistory)

    // Wait for Vue to render
    await wrapper.vm.$nextTick()

    // Should be in loading state with skeletons
    const skeletons = wrapper.findAll('[data-slot="skeleton"]')
    expect(skeletons).toHaveLength(12) // 3 cards * 4 skeletons each

    // Should have loading cards
    const loadingCards = wrapper.findAll('.p-6.rounded-lg.border')
    expect(loadingCards).toHaveLength(3)

    // Should NOT show empty state
    expect(wrapper.text()).not.toContain('No quiz ideas yet')
  })

  it('displays quiz generations after loading', async () => {
    const wrapper = renderComponent(QuizGenerationsHistory)

    // Wait for the API call to complete
    await flushPromises()

    // Should display 2 generations from our mock
    const generationCards = wrapper.findAllComponents(QuizGenerationCard)
    expect(generationCards).toHaveLength(2)

    // Verify they're sorted by date (newest first)
    const firstGeneration = generationCards[0]
    const secondGeneration = generationCards[1]

    // The mock data has gen-1 (2024-01-15) before gen-2 (2024-01-14)
    // So after sorting, gen-1 should be first
    expect(firstGeneration.props('generation').id).toBe('gen-1')
    expect(secondGeneration.props('generation').id).toBe('gen-2')
  })

  it('displays empty state when no generations exist', async () => {
    // Override the handler to return empty data
    server.use(
      http.get('*/api/quiz-idea/generations', () => {
        return HttpResponse.json({
          ok: true,
          data: [],
        })
      }),
    )

    const wrapper = renderComponent(QuizGenerationsHistory)

    // Wait for the API call to complete
    await flushPromises()

    // Should show empty state
    expect(wrapper.text()).toContain('No quiz ideas yet')
    expect(wrapper.text()).toContain('Your generated ideas will appear here')

    // Should show the lightbulb icon
    const lightbulbIcon = wrapper.find('.lucide-lightbulb')
    expect(lightbulbIcon.exists()).toBe(true)
  })

  it('handles click events on generation cards', async () => {
    const wrapper = renderComponent(QuizGenerationsHistory)

    // Wait for loading
    await flushPromises()

    // Mock the router push
    const mockPush = vi.fn()
    wrapper.vm.$router.push = mockPush

    // Click the first generation card
    const firstCard = wrapper.findComponent(QuizGenerationCard)
    await firstCard.trigger('click')

    // Should navigate to the generation detail page
    expect(mockPush).toHaveBeenCalledWith('/quizzes/ideas/gen-1')
  })
})
