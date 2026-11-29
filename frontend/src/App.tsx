import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom'
import ProtectedRoute from './components/layout/ProtectedRoute'
import AdminRoute from './components/layout/AdminRoute'
import AppLayout from './components/layout/AppLayout'
const CinematicIntro = lazy(() => import('./components/CinematicIntro'))
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import VerifyOTP from './pages/VerifyOTP'
import TwoFactor from './pages/TwoFactor'
import Dashboard from './pages/Dashboard'
import HideHub from './pages/HideHub'
import ImageHide from './pages/ImageHide'
import AudioHide from './pages/AudioHide'
import VideoHide from './pages/VideoHide'
import CrossMedia from './pages/CrossMedia'
import ExtractHub from './pages/ExtractHub'
import ImageExtract from './pages/ImageExtract'
import AudioExtract from './pages/AudioExtract'
import VideoExtract from './pages/VideoExtract'
import CrossMediaExtract from './pages/CrossMediaExtract'
import History from './pages/History'
import Settings from './pages/Settings'
import Admin from './pages/Admin'
import ComingSoon from './pages/ComingSoon'
const Preview3D = lazy(() => import('./pages/Preview3D'))
import Help from './pages/Help'
import NotFound from './pages/NotFound'
import { useAuthStore } from './store/authStore'

function shouldShowIntro(): boolean {
  try {
    if (new URLSearchParams(window.location.search).get('nointro') === '1') {
      return false
    }
    if (localStorage.getItem('sv_intro_seen') === 'true') return false
    return true
  } catch {
    return false
  }
}

function AppContent() {
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    if (window.location.pathname !== '/' && window.location.pathname !== '') {
      return false
    }
    return shouldShowIntro()
  })

  const navigate = useNavigate()
  const token = useAuthStore((s) => s.token)
  const bootstrap = useAuthStore((s) => s.bootstrap)

  useEffect(() => {
    void bootstrap()
  }, [bootstrap])

  useEffect(() => {
    const path = window.location.pathname
    if (!showIntro && token && (path === '/' || path === '')) {
      navigate('/dashboard', { replace: true })
    }
  }, [showIntro, token, navigate])

  const handleIntroComplete = () => {
    setShowIntro(false)
    try {
      localStorage.setItem('sv_intro_seen', 'true')
    } catch {
      /* ignore */
    }
  }

  return (
    <>
      {showIntro && (
        <Suspense fallback={<div className="fixed inset-0 z-[99999] bg-[#020507]" />}>
          <CinematicIntro onComplete={handleIntroComplete} />
        </Suspense>
      )}

      <Routes>
        {/* Public routes */}
        <Route
          path="/preview"
          element={
            <Suspense fallback={<div className="min-h-screen bg-bg-deep" />}>
              <Preview3D />
            </Suspense>
          }
        />
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/verify-otp" element={<VerifyOTP />} />
        <Route path="/2fa" element={<TwoFactor />} />

        {/* Protected routes with app layout */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            
            {/* HIDE ROUTES */}
            <Route path="/stego/hide" element={<HideHub />} />
            <Route path="/stego/image" element={<ImageHide />} />
            <Route path="/stego/audio" element={<AudioHide />} />
            <Route path="/stego/video" element={<VideoHide />} />
            <Route path="/stego/cross" element={<CrossMedia />} />

            {/* EXTRACT ROUTES */}
            <Route path="/stego/extract" element={<ExtractHub />} />
            <Route path="/stego/extract/image" element={<ImageExtract />} />
            <Route path="/stego/extract/audio" element={<AudioExtract />} />
            <Route path="/stego/extract/video" element={<VideoExtract />} />
            <Route path="/stego/extract/cross" element={<CrossMediaExtract />} />

            <Route path="/history" element={<History />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/help" element={<Help />} />
            <Route path="/stego/scan" element={<ComingSoon />} />

            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<Admin />} />
            </Route>
          </Route>
        </Route>

        {/* Catch-all — MUST be last */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  )
}