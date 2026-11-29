import { Component, useEffect, useRef } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import HeroScene from '../three/landing/HeroScene'
import { usePrefersReducedMotion, useWebGLSupport, scrollToId } from './hooks'

gsap.registerPlugin(ScrollTrigger)

type SceneBoundaryProps = {
  fallback: ReactNode
  children: ReactNode
}

class SceneBoundary extends Component<SceneBoundaryProps, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.warn('[StegaVault] 3D scene unavailable', error, info.componentStack)
    }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function HeroFallback() {
  return (
    <div className="hero-fallback" aria-hidden="true">
      <div className="hero-fallback-inner">
        <div className="fallback-orbit" />
        <div className="fallback-cube">
          <div className="fallback-face fallback-face-front" />
          <div className="fallback-face fallback-face-back" />
          <div className="fallback-face fallback-face-right" />
          <div className="fallback-face fallback-face-left" />
          <div className="fallback-face fallback-face-top" />
          <div className="fallback-face fallback-face-bottom" />
          <div className="fallback-photo" />
          <div className="fallback-core" />
        </div>
      </div>
    </div>
  )
}

export default function HeroSection({
  reducedMotion: reducedMotionProp,
  mobile,
}: {
  reducedMotion: boolean
  mobile: boolean
}) {
  const reducedMotion = usePrefersReducedMotion() || reducedMotionProp
  const webgl = useWebGLSupport()
  const heroRef = useRef<HTMLElement>(null)
  const copyRef = useRef<HTMLDivElement>(null)
  const cueRef = useRef<HTMLDivElement>(null)
  const sideRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef(0)
  const mouseRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    if (reducedMotion || mobile) {
      progressRef.current = 0
      return
    }

    const hero = heroRef.current
    if (!hero) return

    const context = gsap.context(() => {
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: hero,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.9,
          onUpdate: (self) => {
            progressRef.current = self.progress
          },
        },
      })

      timeline
        .to(copyRef.current, { y: -78, opacity: 0, ease: 'none' }, 0.08)
        .to(sideRef.current, { opacity: 0, ease: 'none' }, 0.12)
        .to(cueRef.current, { opacity: 0, y: 10, ease: 'none' }, 0)
    }, hero)

    const refresh = window.requestAnimationFrame(() => ScrollTrigger.refresh())
    return () => {
      window.cancelAnimationFrame(refresh)
      context.revert()
    }
  }, [reducedMotion, mobile])

  useEffect(() => {
    if (reducedMotion || mobile) return
    const onPointerMove = (event: PointerEvent) => {
      mouseRef.current.x = (event.clientX / window.innerWidth) * 2 - 1
      mouseRef.current.y = -((event.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [reducedMotion, mobile])

  const scene = (
    <HeroScene
      progressRef={progressRef}
      mouseRef={mouseRef}
      reducedMotion={reducedMotion}
      mobile={mobile}
    />
  )

  return (
    <section id="home" ref={heroRef} className="landing-hero">
      <div className="landing-hero-sticky">
        <div className="hero-grid-bg" aria-hidden="true" />
        <div className="hero-glow" aria-hidden="true" />

        <div className="hero-visual" aria-hidden="true">
          {webgl ? (
            <div className="hero-canvas">
              <SceneBoundary fallback={<HeroFallback />}>{scene}</SceneBoundary>
            </div>
          ) : (
            <HeroFallback />
          )}
        </div>

        <div className="hero-vignette" aria-hidden="true" />

        <div className="hero-copy-wrap">
          <div className="hero-copy" ref={copyRef}>
            <div className="hero-eyebrow">
              <span className="hero-eyebrow-line" />
              The Hidden Dimension
            </div>

            <h1 className="hero-title">
              Hide in
              <br />
              <span>plain sight.</span>
            </h1>
            <p className="hero-subtitle">Your secrets. Invisible to the eye.</p>
            <p className="hero-description">
              Securely hide messages inside images, audio and video with
              StegaVault.
            </p>

            <div className="hero-actions">
              <button
                type="button"
                className="landing-button-primary"
                onClick={() =>
                  scrollToId('features', reducedMotion ? 'auto' : 'smooth')
                }
              >
                Explore StegaVault <ArrowUpRight size={15} />
              </button>
              <button
                type="button"
                className="landing-button-ghost"
                onClick={() =>
                  scrollToId('how-it-works', reducedMotion ? 'auto' : 'smooth')
                }
              >
                Discover How It Works <ArrowDown size={15} />
              </button>
            </div>

            <div className="hero-facts" aria-label="StegaVault capabilities">
              <span>AES-256-GCM</span>
              <span>Optional password</span>
              <span>Image · Audio · Video</span>
            </div>
          </div>
        </div>

        <div className="hero-side" ref={sideRef} aria-hidden="true">
          <span>01 / The Carrier</span>
          <span className="hero-side-line" />
          <span>Hover / scroll / reveal</span>
        </div>

        <div className="hero-scroll-cue" ref={cueRef} aria-hidden="true">
          Scroll to enter
          <span />
        </div>
      </div>
    </section>
  )
}
