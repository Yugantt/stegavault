import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import RevealCanvas from './RevealCanvas'
import { LandingEyebrow } from './primitives'

gsap.registerPlugin(ScrollTrigger)

export default function RevealSection({
  reducedMotion,
  mobile,
}: {
  reducedMotion: boolean
  mobile: boolean
}) {
  const sectionRef = useRef<HTMLElement>(null)
  const progressRef = useRef(0)

  useEffect(() => {
    if (reducedMotion) {
      progressRef.current = 0
      return
    }

    const section = sectionRef.current
    if (!section) return

    const context = gsap.context(() => {
      ScrollTrigger.create({
        trigger: section,
        start: mobile ? 'top 82%' : 'top 76%',
        end: mobile ? 'bottom 32%' : 'bottom 30%',
        scrub: 1.1,
        onUpdate: (self) => {
          progressRef.current = self.progress
        },
      })
    }, section)

    const refresh = window.requestAnimationFrame(() => ScrollTrigger.refresh())
    return () => {
      window.cancelAnimationFrame(refresh)
      context.revert()
    }
  }, [reducedMotion, mobile])

  return (
    <section id="hidden-reveal" ref={sectionRef} className="landing-section reveal-section">
      <div className="landing-container reveal-grid">
        <div className="reveal-copy">
          <LandingEyebrow>02 / The Reveal</LandingEyebrow>
          <h2 className="landing-title">There is more than meets the eye.</h2>
          <p className="landing-body">
            An ordinary-looking media file can carry information that remains
            invisible during normal viewing.
          </p>
          <div className="reveal-meta" aria-label="Reveal stages">
            <span className="reveal-chip">Ordinary carrier</span>
            <span className="reveal-chip">Pixel lattice</span>
            <span className="reveal-chip">Hidden payload</span>
          </div>
          <p className="reveal-note">
            Illustrative visualization only. No encryption or embedding is
            performed in this animation.
          </p>
        </div>

        <div
          className="reveal-stage"
          role="img"
          aria-label="Concept animation: an ordinary mountain photograph breaks into pixel fragments, forms an emerald data lattice, and reassembles. It is a visual explanation of steganography, not a live encryption or embedding process."
        >
          <RevealCanvas
            progressRef={progressRef}
            reducedMotion={reducedMotion}
            mobile={mobile}
          />
          <div className="reveal-hud" aria-hidden="true">
            <span>LIVE PIXEL SAMPLE / {mobile ? '64 × 32' : '96 × 48'}</span>
            <span>SCROLL TO DECOMPOSE</span>
          </div>
        </div>
      </div>
    </section>
  )
}
