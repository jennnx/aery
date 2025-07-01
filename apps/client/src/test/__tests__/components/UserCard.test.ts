import { describe, it, expect } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { renderComponent } from '@/test/utils/render'
import UserCard from '@/test/components/UserCard.vue'

describe('UserCard', () => {
  it('displays loading state initially', () => {
    const wrapper = renderComponent(UserCard)

    expect(wrapper.text()).toContain('Loading...')
  })

  it('displays user information after loading', async () => {
    const wrapper = renderComponent(UserCard)

    // Wait for the API call to complete
    await flushPromises()

    // Check that user data is displayed
    expect(wrapper.text()).toContain('Test User')
    expect(wrapper.text()).toContain('test@example.com')
    expect(wrapper.text()).toContain('Session: test-session-id')
    expect(wrapper.text()).toContain('Active Profile: test-profile-123')
    expect(wrapper.text()).toContain('Test Business')
  })

  it('displays user info correctly', async () => {
    const wrapper = renderComponent(UserCard)

    // Initially shows loading
    expect(wrapper.find('.user-card').text()).toContain('Loading...')

    // Wait for async operations
    await flushPromises()

    // Check the component structure
    const userInfo = wrapper.find('.user-info')
    expect(userInfo.exists()).toBe(true)

    // Verify user details
    expect(userInfo.find('h2').text()).toBe('Test User')
    expect(userInfo.find('p').text()).toContain('test@example.com')

    // Verify business profiles list
    const listItems = userInfo.findAll('li')
    expect(listItems).toHaveLength(1)
    expect(listItems[0].text()).toBe('Test Business')
  })
})
