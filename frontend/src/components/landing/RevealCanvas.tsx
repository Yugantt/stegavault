import { useEffect, useRef } from 'react'
import type { MutableRefObject } from 'react'

const PHOTO_URL = '/mountain.jpg'
const HEX_BYTES = ['A3', '7F', '11', 'C9', '2E', '90', 'B4', '5D', 'E1', '08', '6A', 'FD']

type PixelParticle = {
  u: number
  v: number
  r: number
  g: number
  b: number
  scatterX: number
  scatterY: number
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value))
}

function smooth(value: number) {
  const v = clamp01(value)
  return v * v * (3 - 2 * v)
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function buildParticles(image: HTMLImageElement, gridWidth: number): PixelParticle[] {
  const gridW = gridWidth
  const gridH = Math.round(gridWidth / 2)
  const offscreen = document.createElement('canvas')
  offscreen.width = gridW
  offscreen.height = gridH
  const context = offscreen.getContext('2d', { willReadFrequently: true })
  if (!context) return []
  context.drawImage(image, 0, 0, gridW, gridH)
  const data = context.getImageData(0, 0, gridW, gridH).data
  const random = mulberry32(741)
  const particles: PixelParticle[] = []

  for (let y = 0; y < gridH; y += 1) {
    for (let x = 0; x < gridW; x += 1) {
      const index = (y * gridW + x) * 4
      particles.push({
        u: (x + 0.5) / gridW,
        v: (y + 0.5) / gridH,
        r: data[index],
        g: data[index + 1],
        b: data[index + 2],
        scatterX: (random() - 0.5) * 0.42,
        scatterY: (random() - 0.5) * 0.55,
      })
    }
  }

  return particles
}

export default function RevealCanvas({
  progressRef,
  reducedMotion,
  mobile = false,
}: {
  progressRef: MutableRefObject<number>
  reducedMotion: boolean
  mobile?: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const particlesRef = useRef<PixelParticle[]>([])
  const imageRef = useRef<HTMLImageElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    let frame = 0
    let running = false
    let disposed = false

    const draw = (time: number) => {
      const image = imageRef.current
      const width = canvas.width
      const height = canvas.height
      if (width <= 0 || height <= 0) return

      context.clearRect(0, 0, width, height)

      const backdrop = context.createRadialGradient(
        width * 0.5,
        height * 0.5,
        0,
        width * 0.5,
        height * 0.5,
        width * 0.72,
      )
      backdrop.addColorStop(0, 'rgba(16,185,129,0.035)')
      backdrop.addColorStop(0.55, 'rgba(16,185,129,0.012)')
      backdrop.addColorStop(1, 'rgba(0,0,0,0)')
      context.fillStyle = backdrop
      context.fillRect(0, 0, width, height)

      if (!image || image.naturalWidth === 0 || particlesRef.current.length === 0) {
        context.fillStyle = 'rgba(16,185,129,0.4)'
        context.font = '10px "JetBrains Mono", monospace'
        context.fillText('LOADING CARRIER…', 18, 26)
        return
      }

      const progress = clamp01(progressRef.current)
      const dissolve = smooth((progress - 0.1) / 0.28)
      const lattice = smooth((progress - 0.38) / 0.18)
      const core = smooth((progress - 0.56) / 0.14)
      const reassemble = smooth((progress - 0.7) / 0.2)
      const settle = smooth((progress - 0.9) / 0.1)

      const imageWidth = width * 0.84
      const imageHeight = imageWidth / 2
      const maxHeight = height * 0.78
      const scale = imageHeight > maxHeight ? maxHeight / imageHeight : 1
      const drawWidth = imageWidth * scale
      const drawHeight = imageHeight * scale
      const imageX = (width - drawWidth) / 2
      const imageY = (height - drawHeight) / 2

      let imageAlpha = 1 - dissolve * 0.95
      imageAlpha = lerp(imageAlpha, 1, reassemble)
      context.globalAlpha = imageAlpha
      context.imageSmoothingEnabled = true
      context.drawImage(image, imageX, imageY, drawWidth, drawHeight)
      context.globalAlpha = 1

      const particleSize = Math.max(1.1, (drawWidth / (mobile ? 64 : 96)) * 0.58)
      const particleAlpha =
        (0.2 + dissolve * 0.8) * (1 - settle * 0.9)
      const colorMix =
        Math.max(dissolve * 0.55, lattice, core) * (1 - reassemble)

      if (lattice > 0.02) {
        context.save()
        context.strokeStyle = `rgba(16,185,129,${0.1 * lattice * (1 - reassemble)})`
        context.lineWidth = 1
        for (let column = 0; column <= 24; column += 1) {
          const x = width * 0.5 + (column - 12) * width * 0.026
          context.beginPath()
          context.moveTo(x, height * 0.2)
          context.lineTo(x, height * 0.8)
          context.stroke()
        }
        for (let row = 0; row <= 18; row += 1) {
          const y = height * 0.5 + (row - 9) * height * 0.034
          context.beginPath()
          context.moveTo(width * 0.36, y)
          context.lineTo(width * 0.64, y)
          context.stroke()
        }
        context.restore()
      }

      if (core > 0.04) {
        const radius = Math.min(width, height) * (0.04 + core * 0.18)
        const glow = context.createRadialGradient(
          width * 0.5,
          height * 0.5,
          0,
          width * 0.5,
          height * 0.5,
          radius,
        )
        glow.addColorStop(0, `rgba(167,243,208,${0.24 * core * (1 - reassemble)})`)
        glow.addColorStop(0.35, `rgba(16,185,129,${0.16 * core * (1 - reassemble)})`)
        glow.addColorStop(1, 'rgba(16,185,129,0)')
        context.fillStyle = glow
        context.beginPath()
        context.arc(width * 0.5, height * 0.5, radius, 0, Math.PI * 2)
        context.fill()
      }

      if (particleAlpha > 0.01) {
        for (let index = 0; index < particlesRef.current.length; index += 1) {
          const particle = particlesRef.current[index]
          const targetX = imageX + particle.u * drawWidth
          const targetY = imageY + particle.v * drawHeight
          const scatterX = targetX + particle.scatterX * drawWidth
          const scatterY = targetY + particle.scatterY * drawHeight
          const latticeX =
            width * 0.5 + ((index % 24) - 11.5) * width * 0.026
          const latticeY = height * 0.5 + (particle.v - 0.5) * height * 0.62

          let x = lerp(targetX, scatterX, dissolve)
          let y = lerp(targetY, scatterY, dissolve)
          x = lerp(x, latticeX, lattice)
          y = lerp(y, latticeY, lattice)
          x = lerp(x, width * 0.5, core)
          y = lerp(y, height * 0.5, core)
          x = lerp(x, targetX, reassemble)
          y = lerp(y, targetY, reassemble)

          const red = Math.round(lerp(particle.r, 16, colorMix))
          const green = Math.round(lerp(particle.g, 185, colorMix))
          const blue = Math.round(lerp(particle.b, 129, colorMix))

          context.fillStyle = `rgba(${red},${green},${blue},${particleAlpha})`
          const size = particleSize * (1 + dissolve * 0.3 - lattice * 0.2)
          context.fillRect(x - size / 2, y - size / 2, size, size)
        }
      }

      if (core > 0.1 && reassemble < 0.9) {
        context.save()
        context.globalAlpha = core * (1 - reassemble) * 0.9
        context.fillStyle = 'rgba(209,250,229,0.9)'
        context.font = '600 9px "JetBrains Mono", monospace'
        context.textAlign = 'center'
        const columns = 4
        for (let index = 0; index < HEX_BYTES.length; index += 1) {
          const column = index % columns
          const row = Math.floor(index / columns)
          const x = width * 0.5 + (column - 1.5) * 42
          const y = height * 0.5 + (row - 1) * 16
          context.fillText(HEX_BYTES[index], x, y)
        }
        context.restore()
      }

      if (!reducedMotion) {
        const drift = Math.sin(time * 0.0015) * 0.002
        context.save()
        context.globalAlpha = 0.18 * (1 - dissolve)
        context.strokeStyle = '#34d399'
        context.lineWidth = 1
        context.beginPath()
        context.moveTo(imageX + drawWidth * 0.08, imageY + drawHeight * (0.36 + drift))
        context.lineTo(imageX + drawWidth * 0.92, imageY + drawHeight * (0.36 + drift))
        context.stroke()
        context.restore()
      }

      const status =
        progress < 0.18
          ? 'ORDINARY MEDIA'
          : progress < 0.45
            ? 'PIXEL DISSOLVE'
            : progress < 0.7
              ? 'DATA LATTICE'
              : 'REASSEMBLY'

      context.fillStyle = 'rgba(255,255,255,0.56)'
      context.font = '600 9px "JetBrains Mono", monospace'
      context.textAlign = 'left'
      context.fillText(status, 18, 26)
      context.fillStyle = 'rgba(255,255,255,0.28)'
      context.fillText(
        `${String(Math.round(progress * 100)).padStart(3, '0')} / 100`,
        width - 74,
        26,
      )

      context.strokeStyle = 'rgba(16,185,129,0.22)'
      context.lineWidth = 1
      const corner = 14
      context.beginPath()
      context.moveTo(1.5, corner)
      context.lineTo(1.5, 1.5)
      context.lineTo(corner, 1.5)
      context.moveTo(width - corner, height - 1.5)
      context.lineTo(width - 1.5, height - 1.5)
      context.lineTo(width - 1.5, height - corner)
      context.stroke()
    }

    const loop = (time: number) => {
      if (!running) return
      draw(time)
      frame = window.requestAnimationFrame(loop)
    }

    const start = () => {
      if (running || reducedMotion || disposed) return
      running = true
      frame = window.requestAnimationFrame(loop)
    }

    const stop = () => {
      running = false
      window.cancelAnimationFrame(frame)
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2)
      const nextWidth = Math.max(1, Math.round(rect.width * dpr))
      const nextHeight = Math.max(1, Math.round(rect.height * dpr))
      if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
        canvas.width = nextWidth
        canvas.height = nextHeight
      }
      draw(performance.now())
    }

    const image = new Image()
    image.decoding = 'async'
    image.src = PHOTO_URL
    image.onload = () => {
      imageRef.current = image
      particlesRef.current = buildParticles(image, mobile ? 64 : 96)
      resize()
      if (!reducedMotion) start()
    }
    image.onerror = () => {
      particlesRef.current = []
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) start()
        else stop()
      },
      { rootMargin: '140px' },
    )
    intersectionObserver.observe(canvas)

    if (reducedMotion) {
      resize()
    } else if (image.complete) {
      imageRef.current = image
      particlesRef.current = buildParticles(image, mobile ? 64 : 96)
      resize()
      start()
    }

    return () => {
      disposed = true
      stop()
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      image.onload = null
      image.onerror = null
    }
  }, [reducedMotion, mobile, progressRef])

  return (
    <canvas
      ref={canvasRef}
      className="reveal-canvas"
      aria-hidden="true"
      role="presentation"
    />
  )
}
