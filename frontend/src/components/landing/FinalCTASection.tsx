import { useRef } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { motion, useInView } from 'framer-motion'
import { File, FileUp } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { scrollToId } from './hooks'

const PARTICLES = Array.from({ length: 18 }, (_, index) => {
  const seed = (index + 3) * 47
  const left = 12 + ((seed * 13) % 76)
  const top = 14 + ((seed * 17) % 72)
  return {
    left,
    top,
    size: 2 + (index % 3),
    delay: (index % 7) * 0.07,
    dx: (50 - left) * 2.3,
    dy: (50 - top) * 1.8,
  }
})

export default function FinalCTASection({
  reducedMotion,
}: {
  reducedMotion: boolean
}) {
  const token = useAuthStore((state) => state.token)
  const sectionRef = useRef<HTMLElement>(null)
  const inView = useInView(sectionRef, { once: true, margin: '-12%' })
  const live = inView || reducedMotion
  const primaryTo = token ? '/dashboard' : '/register'

  return (
    <section
      id="get-started"
      ref={sectionRef}
      className="final-section"
      data-live={live ? 'true' : 'false'}
    >
      <div className="final-grid-bg" aria-hidden="true" />

      <div className="landing-container">
        <div className="final-stage" aria-hidden="true">
          <div className="final-particles">
            {PARTICLES.map((particle, index) => (
              <span
                key={index}
                className="final-particle"
                style={
                  {
                    '--p-top': `${particle.top}%`,
                    '--p-left': `${particle.left}%`,
                    '--p-size': `${particle.size}px`,
                    '--p-delay': `${particle.delay}s`,
                    '--p-x': `${particle.dx}px`,
                    '--p-y': `${particle.dy}px`,
                  } as CSSProperties
                }
              />
            ))}
          </div>

          <div className="final-cube">
            <span className="final-cube-face" />
            <span className="final-cube-face" />
            <span className="final-cube-face" />
            <span className="final-cube-face" />
            <span className="final-cube-face" />
            <span className="final-cube-face" />
          </div>

          <div className="final-file">
            <File size={24} strokeWidth={1.3} />
            <span className="final-file-label">CARRIER</span>
          </div>
        </div>

        <motion.h2
          className="final-title"
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-10%' }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          Make the Ordinary Extraordinary.
        </motion.h2>
        <motion.p
          className="final-copy"
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-10%' }}
          transition={{ duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        >
          Your hidden dimension starts here.
        </motion.p>

        <motion.div
          className="final-actions"
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-10%' }}
          transition={{ duration: 0.55, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
        >
          <Link className="landing-button-primary" to={primaryTo}>
            Get Started <FileUp size={15} />
          </Link>
          <button
            type="button"
            className="final-secondary"
            onClick={() =>
              scrollToId('features', reducedMotion ? 'auto' : 'smooth')
            }
          >
            Explore the StegaVault experience.
          </button>
        </motion.div>
      </div>
    </section>
  )
}
