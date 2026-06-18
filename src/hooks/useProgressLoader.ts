import { useEffect, useRef, useState } from 'react'

export interface ProgressStep {
  id: string
  label: string
  target: number
}

export function useProgressLoader(steps: ProgressStep[]) {
  const [progress, setProgress] = useState(0)
  const [currentStepId, setCurrentStepId] = useState(steps[0]?.id ?? '')
  const [active, setActive] = useState(false)
  const progressRef = useRef(0)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    progressRef.current = progress
  }, [progress])

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  function animateTo(target: number, duration = 600) {
    const start = progressRef.current
    const startTime = performance.now()

    return new Promise<void>((resolve) => {
      const tick = (now: number) => {
        const elapsed = now - startTime
        const t = Math.min(elapsed / duration, 1)
        const eased = 1 - (1 - t) ** 3
        const value = start + (target - start) * eased
        setProgress(Math.round(value))
        progressRef.current = value

        if (t < 1) {
          rafRef.current = requestAnimationFrame(tick)
        } else {
          resolve()
        }
      }
      rafRef.current = requestAnimationFrame(tick)
    })
  }

  async function goToStep(stepId: string, duration?: number) {
    const step = steps.find((s) => s.id === stepId)
    if (!step) return
    setCurrentStepId(stepId)
    await animateTo(step.target, duration)
  }

  function start() {
    setActive(true)
    setProgress(0)
    progressRef.current = 0
    setCurrentStepId(steps[0]?.id ?? '')
  }

  async function finish() {
    await animateTo(100, 400)
    await new Promise((r) => setTimeout(r, 350))
    setActive(false)
    setProgress(0)
  }

  function simulateProgress(from: number, to: number, durationMs: number) {
    let cancelled = false
    const startTime = performance.now()

    const promise = new Promise<void>((resolve) => {
      const tick = (now: number) => {
        if (cancelled) {
          resolve()
          return
        }
        const t = Math.min((now - startTime) / durationMs, 1)
        const cap = from + (to - from) * t
        const value = Math.min(cap, to - 1)
        setProgress(Math.round(value))
        progressRef.current = value

        if (t < 1) {
          rafRef.current = requestAnimationFrame(tick)
        } else {
          resolve()
        }
      }
      rafRef.current = requestAnimationFrame(tick)
    })

    return {
      promise,
      cancel: () => {
        cancelled = true
        if (rafRef.current) cancelAnimationFrame(rafRef.current)
      },
    }
  }

  function cancel() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    setActive(false)
    setProgress(0)
  }

  const currentIndex = steps.findIndex((s) => s.id === currentStepId)

  return {
    active,
    progress,
    currentStepId,
    currentIndex,
    steps,
    start,
    finish,
    goToStep,
    simulateProgress,
    cancel,
    setProgress,
  }
}
