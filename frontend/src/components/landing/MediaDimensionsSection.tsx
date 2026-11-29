import { useRef } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowUpRight,
  Layers3,
} from 'lucide-react'
import { usePrefersReducedMotion } from './hooks'
import { LandingEyebrow } from './primitives'

type MediaCardData = {
  index: string
  title: string
  copy: string
  meta: string
  badge: string
  status: 'live' | 'soon'
  to: string
  visual: ReactNode
}

function ImageVisual() {
  return (
    <div className="visual-image" aria-hidden="true">
      <div className="visual-photo" />
      <span className="visual-pixel" />
      <span className="visual-pixel" />
      <span className="visual-pixel" />
      <span className="visual-pixel" />
      <span className="visual-pixel" />
    </div>
  )
}

function AudioVisual() {
  const heights = [
    24, 48, 34, 72, 56, 88, 42, 64, 30, 78, 52, 92, 46, 68, 36, 58, 84, 40,
    70, 28, 54, 80, 44, 62, 90, 38, 66, 50,
  ]
  return (
    <div className="visual-audio" aria-hidden="true">
      <span className="visual-audio-glow" />
      {heights.map((height, index) => (
        <span
          key={index}
          className="audio-bar"
          style={
            {
              '--bar-height': `${height}%`,
              '--bar-delay': `${(index % 9) * 0.11}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}

function VideoVisual() {
  return (
    <div className="visual-video" aria-hidden="true">
      <div className="filmstrip">
        {[0, 1, 2].map((index) => (
          <span key={index} className="film-frame">
            <span className="film-data" style={{ animationDelay: `${index * 0.35}s` }} />
          </span>
        ))}
      </div>
    </div>
  )
}

function CrossVisual() {
  return (
    <div className="visual-cross" aria-hidden="true">
      <svg className="cross-svg" viewBox="0 0 190 120" fill="none">
        <path className="cross-line" d="M40 60H95M95 60H150M95 60L95 26" />
        <circle className="cross-orb" cx="40" cy="60" r="17" />
        <circle className="cross-orb" cx="150" cy="60" r="17" />
        <circle className="cross-orb" cx="95" cy="24" r="14" />
        <circle className="cross-core" cx="95" cy="60" r="22" />
        <text x="40" y="63" textAnchor="middle" fill="#6ee7b7" fontSize="7" fontFamily="JetBrains Mono, monospace">
          IMG
        </text>
        <text x="150" y="63" textAnchor="middle" fill="#6ee7b7" fontSize="7" fontFamily="JetBrains Mono, monospace">
          AUD
        </text>
        <text x="95" y="27" textAnchor="middle" fill="#6ee7b7" fontSize="7" fontFamily="JetBrains Mono, monospace">
          VID
        </text>
        <text x="95" y="63" textAnchor="middle" fill="#a7f3d0" fontSize="7" fontFamily="JetBrains Mono, monospace">
          DATA
        </text>
      </svg>
    </div>
  )
}

function TiltCard({
  to,
  children,
  className = '',
}: {
  to: string
  children: ReactNode
  className?: string
}) {
  const cardRef = useRef<HTMLAnchorElement>(null)
  const reducedMotion = usePrefersReducedMotion()

  const handleMove = (event: ReactPointerEvent<HTMLAnchorElement>) => {
    if (reducedMotion || event.pointerType === 'touch') return
    const card = cardRef.current
    if (!card) return
    const bounds = card.getBoundingClientRect()
    const x = (event.clientX - bounds.left) / bounds.width - 0.5
    const y = (event.clientY - bounds.top) / bounds.height - 0.5
    card.style.setProperty('--tilt-x', `${(-y * 4.5).toFixed(2)}deg`)
    card.style.setProperty('--tilt-y', `${(x * 5.5).toFixed(2)}deg`)
    card.style.setProperty('--tilt-lift', '-4px')
  }

  const handleLeave = () => {
    const card = cardRef.current
    if (!card) return
    card.style.setProperty('--tilt-x', '0deg')
    card.style.setProperty('--tilt-y', '0deg')
    card.style.setProperty('--tilt-lift', '0px')
  }

  return (
    <Link
      ref={cardRef}
      to={to}
      className={`media-card ${className}`.trim()}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onBlur={handleLeave}
    >
      {children}
    </Link>
  )
}

const CARDS: MediaCardData[] = [
  {
    index: '01',
    title: 'Image Steganography',
    copy: 'Hide secret information inside supported image formats.',
    meta: 'PNG · JPG · BMP',
    badge: 'Available',
    status: 'live',
    to: '/stego/image',
    visual: <ImageVisual />,
  },
  {
    index: '02',
    title: 'Audio Steganography',
    copy: 'Explore hiding information inside supported audio files.',
    meta: 'WAV · PCM 16-bit',
    badge: 'Available',
    status: 'live',
    to: '/stego/audio',
    visual: <AudioVisual />,
  },
  {
    index: '03',
    title: 'Video Steganography',
    copy: 'Discover how supported video carriers can contain hidden information.',
    meta: 'MP4/AVI in · lossless AVI out',
    badge: 'Available',
    status: 'live',
    to: '/stego/video',
    visual: <VideoVisual />,
  },
  {
    index: '04',
    title: 'Cross Media',
    copy: 'Explore supported combinations of different media types. The unified cross-media workflow is in development.',
    meta: 'Roadmap',
    badge: 'In development',
    status: 'soon',
    to: '/stego/scan',
    visual: <CrossVisual />,
  },
]

export default function MediaDimensionsSection({
  reducedMotion,
}: {
  reducedMotion: boolean
}) {
  return (
    <section id="features" className="landing-section media-section">
      <div className="landing-container">
        <div className="media-heading-row">
          <div>
            <LandingEyebrow>04 / Media Dimensions</LandingEyebrow>
            <h2 className="landing-title">Four Dimensions. One Platform.</h2>
          </div>
          <p className="landing-body" style={{ maxWidth: '34ch', margin: 0 }}>
            Three carrier engines are live today. Cross-media composition is on
            the roadmap, and the interface says so.
          </p>
        </div>

        <div className="media-grid">
          {CARDS.map((card, index) => (
            <motion.div
              key={card.index}
              className="media-card-wrap"
              initial={reducedMotion ? false : { opacity: 0, y: 22 }}
              whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-10%' }}
              transition={{
                duration: reducedMotion ? 0 : 0.5,
                delay: reducedMotion ? 0 : (index % 2) * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <TiltCard to={card.to}>
                <div className="media-card-visual">{card.visual}</div>
                <div className="media-card-body">
                  <div className="media-card-topline">
                    <span className="media-card-index">CARD {card.index}</span>
                    <span className="media-card-badge" data-status={card.status}>
                      {card.status === 'live' ? (
                        <Layers3 size={10} aria-hidden="true" />
                      ) : (
                        <span aria-hidden="true">◌</span>
                      )}
                      {card.badge}
                    </span>
                  </div>
                  <h3 className="media-card-title">{card.title}</h3>
                  <p className="media-card-copy">{card.copy}</p>
                  <div className="media-card-foot">
                    <span>{card.meta}</span>
                    <ArrowUpRight size={14} aria-label="Open module" />
                  </div>
                </div>
              </TiltCard>
            </motion.div>
          ))}
        </div>

        <p className="reveal-note" style={{ marginTop: 24 }}>
          Live modules: image, WAV audio, and video carriers. Cross-media is
          visible as a roadmap destination only.
        </p>
      </div>
    </section>
  )
}
