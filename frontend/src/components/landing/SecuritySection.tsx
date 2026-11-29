import { lazy, Suspense, useRef } from 'react'
import { useInView } from 'framer-motion'
import {
  FileCheck2,
  Fingerprint,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react'
import { useWebGLSupport } from './hooks'
import { LandingEyebrow } from './primitives'

const ShieldScene = lazy(() => import('../three/landing/ShieldScene'))

function ShieldFallback() {
  return (
    <div className="security-fallback" aria-hidden="true">
      <svg viewBox="0 0 240 280" fill="none">
        <defs>
          <linearGradient id="shield-fill" x1="70" y1="30" x2="170" y2="240" gradientUnits="userSpaceOnUse">
            <stop stopColor="#0f3b2c" />
            <stop offset="0.55" stopColor="#064e3b" />
            <stop offset="1" stopColor="#03140f" />
          </linearGradient>
          <linearGradient id="shield-edge" x1="60" y1="30" x2="180" y2="250" gradientUnits="userSpaceOnUse">
            <stop stopColor="#6ee7b7" />
            <stop offset="1" stopColor="#10b981" stopOpacity="0.3" />
          </linearGradient>
        </defs>
        <ellipse cx="120" cy="140" rx="94" ry="126" stroke="rgba(16,185,129,0.18)" strokeDasharray="3 8" />
        <ellipse cx="120" cy="140" rx="110" ry="76" stroke="rgba(52,211,153,0.12)" transform="rotate(-22 120 140)" />
        <path
          d="M120 32c22 12 47 19 64 20v72c0 52-31 88-64 106-33-18-64-54-64-106V52c17-1 42-8 64-20Z"
          fill="url(#shield-fill)"
          stroke="url(#shield-edge)"
          strokeWidth="1.5"
        />
        <path
          d="M120 58c16 8 33 13 46 14v52c0 38-22 65-46 80-24-15-46-42-46-80V72c13-1 30-6 46-14Z"
          stroke="rgba(52,211,153,0.42)"
          strokeWidth="1"
          fill="rgba(16,185,129,0.04)"
        />
        <circle cx="120" cy="122" r="25" stroke="#a7f3d0" strokeWidth="1.5" />
        <path d="M120 147v28" stroke="#a7f3d0" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="120" cy="122" r="7" fill="rgba(167,243,208,0.22)" stroke="#d1fae5" />
        <circle cx="120" cy="122" r="3" fill="#d1fae5" />
      </svg>
    </div>
  )
}

const SECURITY_FACTS = [
  { icon: LockKeyhole, text: 'AES-256-GCM authenticated encryption' },
  { icon: KeyRound, text: 'Argon2id key derivation from your password' },
  { icon: Fingerprint, text: 'Per-payload salt and nonce' },
  { icon: FileCheck2, text: 'Integrity verification during extraction' },
] as const

const SECURITY_CARDS = [
  {
    index: '01',
    title: 'Encryption',
    copy: 'When a password is set, the payload is encrypted with AES-256-GCM. Argon2id derives the key from the password with a per-payload salt. The authentication tag detects tampering.',
  },
  {
    index: '02',
    title: 'Steganography',
    copy: 'Bits are written into the least-significant bits of supported carriers: image pixels, PCM audio samples, or decoded video frames. Outputs use formats that preserve those bits — PNG, WAV, and lossless AVI.',
  },
  {
    index: '03',
    title: 'Extraction',
    copy: 'The carrier is read, the header is validated, and the payload is decrypted only when the correct password is supplied. Without the password, an encrypted payload cannot be recovered.',
  },
] as const

export default function SecuritySection({
  reducedMotion,
}: {
  reducedMotion: boolean
}) {
  const webgl = useWebGLSupport()
  const stageRef = useRef<HTMLDivElement>(null)
  const inView = useInView(stageRef, { margin: '180px' })

  return (
    <section id="security" className="landing-section security-section">
      <div className="landing-container">
        <div className="security-grid">
          <div className="security-copy">
            <LandingEyebrow>05 / Security Layer</LandingEyebrow>
            <h2 className="landing-title">Your Secrets Deserve Another Layer.</h2>
            <p className="landing-body">
              Privacy is built into the way your hidden information is
              protected.
            </p>
            <ul className="security-facts">
              {SECURITY_FACTS.map((fact) => (
                <li key={fact.text}>
                  <fact.icon size={14} aria-hidden="true" />
                  {fact.text}
                </li>
              ))}
            </ul>
          </div>

          <div className="security-stage" ref={stageRef}>
            {webgl && inView ? (
              <Suspense fallback={<ShieldFallback />}>
                <ShieldScene reducedMotion={reducedMotion} />
              </Suspense>
            ) : (
              <ShieldFallback />
            )}
            <span className="security-chip">AES-256-GCM</span>
            <span className="security-chip">Argon2id</span>
            <span className="security-chip">Optional password</span>
            <span className="security-chip">GCM integrity</span>
          </div>
        </div>

        <div className="security-cards">
          {SECURITY_CARDS.map((card) => (
            <article className="security-card" key={card.index}>
              <span className="security-card-index">{card.index}</span>
              <h3>{card.title}</h3>
              <p>{card.copy}</p>
            </article>
          ))}
        </div>

        <p className="security-footnote">
          <ShieldCheck size={13} aria-hidden="true" style={{ display: 'inline', marginRight: 7, verticalAlign: '-2px', color: '#34d399' }} />
          Steganography hides a payload from ordinary view; it is not a
          guarantee of undetectability. Encryption is what protects the payload
          if a carrier is inspected. No security certification is implied.
        </p>
      </div>
    </section>
  )
}
