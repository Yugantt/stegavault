import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, Menu, X } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { usePrefersReducedMotion, scrollToId } from './hooks'
import { VaultMark } from './VaultMark'

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'security', label: 'Security' },
  { id: 'about', label: 'About' },
] as const

export default function LandingNav() {
  const token = useAuthStore((state) => state.token)
  const reducedMotion = usePrefersReducedMotion()
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState<string>('home')
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(
      (section): section is HTMLElement => section !== null,
    )
    if (sections.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id)
        })
      },
      { rootMargin: '-34% 0px -56% 0px', threshold: 0 },
    )

    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  const goTo = (id: string) => {
    setMenuOpen(false)
    setActive(id)
    scrollToId(id, reducedMotion ? 'auto' : 'smooth')
  }

  const primaryTo = token ? '/dashboard' : '/register'
  const secondaryTo = token ? '/dashboard' : '/login'

  return (
    <>
      <header className="landing-nav" data-scrolled={scrolled ? 'true' : 'false'}>
        <div className="landing-nav-inner">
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

          <nav aria-label="Primary navigation">
            <ul className="landing-nav-links">
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    className="landing-nav-link"
                    href={`#${item.id}`}
                    data-active={active === item.id ? 'true' : 'false'}
                    onClick={(event) => {
                      event.preventDefault()
                      goTo(item.id)
                    }}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="landing-nav-actions">
            <Link className="landing-nav-signin" to={secondaryTo}>
              {token ? 'Dashboard' : 'Sign In'}
            </Link>
            <Link className="landing-nav-cta" to={primaryTo}>
              Get Started <ArrowUpRight size={13} />
            </Link>
          </div>

          <button
            type="button"
            className="landing-menu-button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="landing-mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            id="landing-mobile-menu"
            aria-label="Mobile navigation"
            className="landing-mobile-menu"
            initial={reducedMotion ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: reducedMotion ? 0 : 0.18, ease: 'easeOut' }}
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                className="landing-mobile-link"
                href={`#${item.id}`}
                data-active={active === item.id ? 'true' : 'false'}
                onClick={(event) => {
                  event.preventDefault()
                  goTo(item.id)
                }}
              >
                {item.label}
                <ArrowRight size={14} aria-hidden="true" />
              </a>
            ))}
            <div className="landing-mobile-actions">
              <Link className="landing-button-ghost" to={secondaryTo} onClick={() => setMenuOpen(false)}>
                {token ? 'Dashboard' : 'Sign In'}
              </Link>
              <Link className="landing-button-primary" to={primaryTo} onClick={() => setMenuOpen(false)}>
                Get Started <ArrowUpRight size={13} />
              </Link>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  )
}
