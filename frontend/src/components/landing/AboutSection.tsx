import { ArrowUpRight, Code2 } from 'lucide-react'
import { LandingEyebrow } from './primitives'

const TECH = [
  'React',
  'FastAPI',
  'OpenCV',
  'NumPy',
  'AES-256-GCM',
  'Argon2id',
  'PostgreSQL',
]

export default function AboutSection() {
  return (
    <section id="about" className="landing-about">
      <div className="landing-container about-grid">
        <div>
          <LandingEyebrow>06 / About</LandingEyebrow>
          <p className="about-statement">
            A working steganography tool, not a promise of invisibility.
          </p>
        </div>

        <div>
          <p className="about-copy">
            StegaVault is a full-stack steganography workspace: a React
            interface on top of a FastAPI API, with image, audio, and video
            carrier engines backed by NumPy, OpenCV, and AES-GCM. It is built
            for practical carrier-based hiding and clear, honest extraction.
          </p>
          <div className="tech-list" aria-label="Technology stack">
            {TECH.map((item) => (
              <span className="tech-chip" key={item}>
                {item}
              </span>
            ))}
          </div>
          <a
            className="landing-text-link about-link"
            href="https://github.com/Yugantt/stegavault"
            target="_blank"
            rel="noreferrer"
          >
            <Code2 size={14} aria-hidden="true" />
            View the source on GitHub
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  )
}
