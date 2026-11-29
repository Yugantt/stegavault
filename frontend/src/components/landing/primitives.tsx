import type { ReactNode } from 'react'

export function LandingEyebrow({ children }: { children: ReactNode }) {
  return <p className="landing-eyebrow">{children}</p>
}

export function LandingBody({ children }: { children: ReactNode }) {
  return <p className="landing-body">{children}</p>
}

export function SectionHeading({
  eyebrow,
  title,
  body,
  className = '',
}: {
  eyebrow: string
  title: ReactNode
  body?: ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <LandingEyebrow>{eyebrow}</LandingEyebrow>
      <h2 className="landing-title">{title}</h2>
      {body ? <LandingBody>{body}</LandingBody> : null}
    </div>
  )
}
