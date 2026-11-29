import { motion } from 'framer-motion'
import { FileUp, Image as ImageIcon, LockKeyhole } from 'lucide-react'
import { LandingEyebrow } from './primitives'

const STEPS = [
  {
    index: '01',
    title: 'Encrypt',
    copy: 'Protect your secret payload with password-based encryption when enabled. AES-256-GCM seals the payload before it reaches the carrier.',
    visual: 'lock',
  },
  {
    index: '02',
    title: 'Embed',
    copy: 'Hide your information inside a supported media carrier. StegaVault writes the bytes into the least-significant bits of the carrier.',
    visual: 'embed',
  },
  {
    index: '03',
    title: 'Transmit',
    copy: 'Share the carrier file while keeping the hidden payload out of ordinary view. The carrier remains a normal, viewable file.',
    visual: 'transmit',
  },
] as const

function StepVisual({ kind }: { kind: (typeof STEPS)[number]['visual'] }) {
  if (kind === 'lock') {
    return (
      <div className="how-visual" aria-hidden="true">
        <div className="lock-visual">
          <LockKeyhole size={30} strokeWidth={1.4} />
        </div>
      </div>
    )
  }

  if (kind === 'embed') {
    return (
      <div className="how-visual" aria-hidden="true">
        <div className="embed-visual">
          <span className="embed-particle" />
          <span className="embed-particle" />
          <span className="embed-particle" />
          <span className="embed-particle" />
          <span className="embed-particle" />
        </div>
      </div>
    )
  }

  return (
    <div className="how-visual" aria-hidden="true">
      <div className="transmit-visual">
        <span className="transmit-ring" />
        <span className="transmit-ring" />
        <span className="transmit-ring" />
        <span className="transmit-file">
          <FileUp size={16} strokeWidth={1.7} />
        </span>
      </div>
    </div>
  )
}

export default function HowItWorksSection({
  reducedMotion,
}: {
  reducedMotion: boolean
}) {
  return (
    <section id="how-it-works" className="landing-section">
      <div className="landing-container how-grid">
        <div className="how-heading">
          <LandingEyebrow>03 / How It Works</LandingEyebrow>
          <h2 className="landing-title">One File. Another Secret.</h2>
          <p className="landing-body">
            Protect your information, embed it inside media, and share the
            resulting carrier file.
          </p>
          <div className="reveal-meta" aria-label="Workflow summary">
            <span className="reveal-chip">
              <ImageIcon size={10} /> Carrier in
            </span>
            <span className="reveal-chip">Payload hidden</span>
            <span className="reveal-chip">Carrier out</span>
          </div>
        </div>

        <div className="how-steps">
          {STEPS.map((step, index) => (
            <motion.article
              key={step.index}
              className="how-step"
              initial={reducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-12%' }}
              transition={{
                duration: reducedMotion ? 0 : 0.55,
                delay: reducedMotion ? 0 : index * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <StepVisual kind={step.visual} />
              <div>
                <span className="how-step-index">STEP {step.index}</span>
                <h3 className="how-step-title">{step.title}</h3>
                <p className="how-step-copy">{step.copy}</p>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  )
}
