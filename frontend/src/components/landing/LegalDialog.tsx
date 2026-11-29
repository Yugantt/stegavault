import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

type LegalType = 'privacy' | 'terms' | null

const COPY = {
  privacy: {
    title: 'Privacy Policy',
    body: (
      <>
        <p>
          StegaVault processes the files you upload to perform the operation you
          request. Carrier files are written to temporary storage for the
          duration of the request and removed after processing.
        </p>
        <h3>History metadata</h3>
        <p>
          Signed-in users have operation metadata stored in the history log:
          module, action, filename, output filename, payload length, file size,
          status, and timestamp. The hidden payload itself is not stored in the
          history record.
        </p>
        <h3>Passwords</h3>
        <p>
          Steganography passwords are used to derive encryption keys and are not
          retained by the video, audio, or image pipeline. Account passwords are
          hashed with Argon2id for authentication.
        </p>
        <h3>Your responsibility</h3>
        <p>
          This is a project deployment, not a hosted compliance service. Do not
          upload data to a StegaVault instance you do not control or trust.
        </p>
        <p>Last updated: November 2026.</p>
      </>
    ),
  },
  terms: {
    title: 'Terms of Service',
    body: (
      <>
        <p>
          StegaVault is provided as-is for authorized, lawful use. You are
          responsible for the files you upload and for having the rights to use
          them.
        </p>
        <h3>No warranty</h3>
        <p>
          The project does not guarantee undetectability, fitness for a
          particular purpose, or uninterrupted availability. Carrier
          re-encoding, compression, or editing can destroy hidden data.
        </p>
        <h3>Encryption</h3>
        <p>
          Encryption depends on the strength of the password you choose. If you
          lose the password, the encrypted payload cannot be recovered by
          StegaVault.
        </p>
        <h3>Acceptable use</h3>
        <p>
          Do not use StegaVault to conceal illegal content or to interfere with
          systems you do not own or have permission to test.
        </p>
        <p>Last updated: November 2026.</p>
      </>
    ),
  },
} as const

export default function LegalDialog({
  type,
  onClose,
  reducedMotion,
}: {
  type: LegalType
  onClose: () => void
  reducedMotion: boolean
}) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!type) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [type, onClose])

  return (
    <AnimatePresence>
      {type && (
        <motion.div
          className="legal-overlay"
          role="presentation"
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.18 }}
          onClick={(event) => {
            if (event.target === event.currentTarget) onClose()
          }}
        >
          <motion.div
            className="legal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="legal-title"
            initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.985 }}
            transition={{ duration: reducedMotion ? 0 : 0.22, ease: 'easeOut' }}
          >
            <div className="legal-head">
              <h2 id="legal-title" className="legal-title">
                {COPY[type].title}
              </h2>
              <button
                ref={closeRef}
                type="button"
                className="legal-close"
                aria-label="Close dialog"
                onClick={onClose}
              >
                <X size={16} />
              </button>
            </div>
            <div className="legal-body">{COPY[type].body}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
