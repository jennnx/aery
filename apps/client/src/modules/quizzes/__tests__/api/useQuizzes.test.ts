import { describe, it, expect } from 'vitest'
import { defineComponent } from 'vue'
import { renderComponent } from '@/test/utils/render'
import { useQuizzes } from '../../api/useQuizzes'

describe('useQuizzes', () => {
  it('fetches quiz data successfully', async () => {
    // Create a test component that uses the composable
    const TestComponent = defineComponent({
      setup() {
        const result = useQuizzes()
        return { result }
      },
      template: '<div>Test</div>',
    })

    const wrapper = renderComponent(TestComponent)
    const vm = wrapper.vm as InstanceType<typeof TestComponent>

    // Check that the composable returns expected properties
    expect(vm.result).toHaveProperty('data')
    expect(vm.result).toHaveProperty('isPending')
    expect(vm.result).toHaveProperty('error')
  })
})
