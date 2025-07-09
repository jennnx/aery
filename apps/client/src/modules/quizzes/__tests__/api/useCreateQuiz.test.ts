import { describe, it, expect } from 'vitest'
import { defineComponent } from 'vue'
import { renderComponent } from '@/test/utils/render'
import { useCreateQuiz } from '../../api/useCreateQuiz'

describe('useCreateQuiz', () => {
  it('returns a mutation function', () => {
    // Create a test component that uses the composable
    const TestComponent = defineComponent({
      setup() {
        const mutation = useCreateQuiz()
        return { mutation }
      },
      template: '<div>Test</div>',
    })

    const wrapper = renderComponent(TestComponent)
    const vm = wrapper.vm as InstanceType<typeof TestComponent>

    // Check that the composable returns a mutation object with Pinia Colada properties
    expect(vm.mutation).toHaveProperty('mutate')
    expect(vm.mutation).toHaveProperty('mutateAsync')
    expect(vm.mutation).toHaveProperty('isLoading')
    expect(vm.mutation).toHaveProperty('error')
  })
})
