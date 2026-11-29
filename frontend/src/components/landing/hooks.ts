import { useEffect, useState } from 'react'

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia(query).matches
  })

  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setMatches(media.matches)
    update()
    media.addEventListener?.('change', update)
    return () => media.removeEventListener?.('change', update)
  }, [query])

  return matches
}

export function usePrefersReducedMotion(): boolean {
  const mediaReduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    if (new URLSearchParams(window.location.search).get('reduced') === '1') {
      return true
    }
  }
  return mediaReduced
}

export function useWebGLSupport(): boolean {
  const [supported] = useState(() => {
    if (typeof window === 'undefined') return false
    if (import.meta.env.DEV) {
      if (new URLSearchParams(window.location.search).get('nowebgl') === '1') {
        return false
      }
    }
    try {
      const canvas = document.createElement('canvas')
      const gl =
        canvas.getContext('webgl2') || canvas.getContext('webgl')
      if (!gl) return false
      // Release the probe context immediately; repeated probes can exhaust
      // the browser's small WebGL context budget.
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      return Boolean(window.WebGLRenderingContext)
    } catch {
      return false
    }
  })

  return supported
}

export function scrollToId(id: string, behavior: ScrollBehavior = 'smooth') {
  const element = document.getElementById(id)
  if (!element) return
  element.scrollIntoView({ behavior, block: 'start' })
  try {
    window.history.replaceState(null, '', `#${id}`)
  } catch {
    /* history can be unavailable in embedded previews */
  }
}
