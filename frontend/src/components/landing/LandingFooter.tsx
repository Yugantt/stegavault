import { useState } from 'react'
import { ArrowUpRight, Code2 } from 'lucide-react'
import { usePrefersReducedMotion, scrollToId } from './hooks'
import LegalDialog from './LegalDialog'
import { VaultMark } from './VaultMark'

type LegalType = 'privacy' | 'terms' | null

const PRODUCT_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'security', label: 'Security' },
] as const

export default function LandingFooter() {
  const reducedMotion = usePrefersReducedMotion()
  const [legal, setLegal] = useState<LegalType>(null)

  const goTo = (id: string) => {
    scrollToId(id, reducedMotion ? 'auto' : 'smooth')
  }

  return (
    <>
      <footer className="landing-footer">
        <div className="landing-container">
          <div className="footer-grid">
            <div>
              <a
                className="landing-brand"
                href="#home"
                onClick={(event) => {
                  event.preventDefault()
                  goTo('home')
                }}
                aria-label="StegaVault home"
              >
                <VaultMark size={34} />
                <span className="landing-brand-word">
                  Stega<span>Vault</span>
                </span>
              </a>
              <p className="footer-brand-copy">
                Hide in plain sight. A steganography workspace for images, audio,
                and video carriers.
              </p>
            </div>

            <div>
              <h3 className="footer-heading">Product</h3>
              <ul className="footer-links">
                {PRODUCT_LINKS.map((link) => (
                  <li key={link.id}>
                    <a
                      href={`#${link.id}`}
                      onClick={(event) => {
                        event.preventDefault()
                        goTo(link.id)
                      }}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="footer-heading">Legal</h3>
              <ul className="footer-links">
                <li>
                  <button type="button" onClick={() => setLegal('privacy')}>
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setLegal('terms')}>
                    Terms of Service
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="footer-heading">Project</h3>
              <ul className="footer-links">
                <li>
                  <a
                    href="https://github.com/Yugantt/stegavault"
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Code2 size={13} aria-hidden="true" />
                    GitHub
                    <ArrowUpRight size={11} aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a href="https://github.com/Yugantt/stegavault/blob/main/README.md" target="_blank" rel="noreferrer">
                    Documentation
                    <ArrowUpRight size={11} aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} StegaVault. All rights reserved.</span>
            <span>AES-256-GCM · LSB carriers · FastAPI + React</span>
          </div>
        </div>
      </footer>

      <LegalDialog
        type={legal}
        onClose={() => setLegal(null)}
        reducedMotion={reducedMotion}
      />
    </>
  )
}
