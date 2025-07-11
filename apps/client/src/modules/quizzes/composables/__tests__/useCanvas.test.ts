import { describe, it, expect } from 'vitest'
import { useCanvas } from '../useCanvas'

describe('useCanvas', () => {
  it('initializes with default mode "build"', () => {
    const { mode } = useCanvas()
    expect(mode.value).toBe('build')
  })

  it('switches mode correctly', () => {
    const { mode, switchMode } = useCanvas()
    switchMode('logic')
    expect(mode.value).toBe('logic')
    switchMode('configuration')
    expect(mode.value).toBe('configuration')
    switchMode('build')
    expect(mode.value).toBe('build')
  })

  it('mode is writable', () => {
    const { mode } = useCanvas()
    mode.value = 'configuration'
    expect(mode.value).toBe('configuration')
  })
})
