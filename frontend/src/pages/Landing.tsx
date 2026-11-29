import '../styles/landing.css'
import LandingNav from '../components/landing/LandingNav'
import HeroSection from '../components/landing/HeroSection'
import RevealSection from '../components/landing/RevealSection'
import HowItWorksSection from '../components/landing/HowItWorksSection'
import MediaDimensionsSection from '../components/landing/MediaDimensionsSection'
import SecuritySection from '../components/landing/SecuritySection'
import AboutSection from '../components/landing/AboutSection'
import FinalCTASection from '../components/landing/FinalCTASection'
import LandingFooter from '../components/landing/LandingFooter'
import { useMediaQuery, usePrefersReducedMotion } from '../components/landing/hooks'

export default function Landing() {
  const reducedMotion = usePrefersReducedMotion()
  const mobile = useMediaQuery('(max-width: 900px)')

  return (
    <div className="landing-page">
      <a className="landing-skip-link" href="#main-content">
        Skip to content
      </a>
      <LandingNav />
      <main id="main-content">
        <HeroSection reducedMotion={reducedMotion} mobile={mobile} />
        <RevealSection reducedMotion={reducedMotion} mobile={mobile} />
        <HowItWorksSection reducedMotion={reducedMotion} />
        <MediaDimensionsSection reducedMotion={reducedMotion} />
        <SecuritySection reducedMotion={reducedMotion} />
        <AboutSection />
        <FinalCTASection reducedMotion={reducedMotion} />
      </main>
      <LandingFooter />
    </div>
  )
}
