StegaVault — Frontend Architecture & Documentation
📖 Project Overview
This is the frontend client for StegaVault, a full-stack steganography application. It allows users to hide and extract encrypted text or images inside media carriers (Images, Audio, Video) using AES-256-GCM encryption.

The frontend is a highly visual, single-page application (SPA) that features a cinematic 3D landing page, comprehensive authentication flows (including 2FA and OTP), interactive media studios, and user dashboards.

💻 Programming Languages & Paradigms Used
If you are an AI agent analyzing this project, here is the exact breakdown of the languages and their types:

TypeScript (*.ts, *.tsx)

Type: Statically Typed, Compiled (transpiles to JavaScript).

Paradigm: Multi-paradigm (Object-Oriented, Functional, and Event-Driven).

Role: The primary language for the entire codebase. Used for React components (.tsx), state management, API data models (types/index.ts), and utility functions.

JavaScript (*.js, *.mjs)

Type: Dynamically Typed, Interpreted, Scripting Language.

Paradigm: Multi-paradigm.

Role: Used in configuration files (e.g., vite.config.ts (written in TS), eslint.config.js, package.json) and build scripts.

HTML5 (*.html)

Type: Markup Language.

Role: Used for the single entry point of the SPA (index.html) and semantic structuring of the DOM.

CSS3 & Tailwind CSS

Type: Style Sheet Language.

Role: Handles all styling, layout (Flexbox/Grid), and custom animations.

GLSL (OpenGL Shading Language)

Type: C-style Shading Language.

Role: Embedded as template literal strings (e.g., in Aurora.tsx and HeroScene.tsx) to write custom vertex and fragment shaders for the 3D elements.

SQL (Backend Context)

Type: Query Language.

Role: Although this is the frontend repo, it communicates via JSON APIs with a Python/FastAPI backend (which uses PostgreSQL). (Note: If you provide the backend repo, we can add the exact Python version and SQL dialects used).

🛠️ Full Tech Stack & Libraries
Core Framework: React 18, Vite.

Styling: Tailwind CSS (V4 via @theme in index.css), standard CSS (landing.css for complex animations).

State Management: Zustand (authStore.ts).

Routing: react-router-dom (v6, using BrowserRouter, Routes, Navigate, Outlet).

API Client: Axios (configured with interceptors for silent JWT token refresh and queueing).

Animations:

framer-motion (page transitions, modal pop-ups, UI hover states).

gsap + gsap/ScrollTrigger (scroll-linked 3D camera movements and section reveals).

3D & WebGL:

three

@react-three/fiber (React renderer for Three.js).

@react-three/drei (helpers: Text, OrbitControls, useTexture, ContactShadows, Edges, Environment, Lightformer).

Icons: lucide-react.

Utilities: Custom React Hooks (useMediaQuery, usePrefersReducedMotion, useWebGLSupport, scrollToId).

📂 Folder Structure & File Roles
src/components/ (Global Components)
CapacityModal.tsx - Modal to check how much data a carrier image can hold.

CinematicIntro.tsx - The initial 8-second 3D intro screen (mountain, vault door, aurora).

Loader.tsx - Custom loading spinner featuring a CSS "Matrix Digit" effect and a moving CSS/HTML Truck animation.

src/components/landing/ (Landing Page Sections)
LandingNav.tsx, LandingFooter.tsx, AboutSection.tsx, FinalCTASection.tsx

HeroSection.tsx - Uses GSAP ScrollTrigger to control a 3D scene (HeroScene.tsx).

RevealSection.tsx - Uses HTML5 <canvas> (RevealCanvas.tsx) to visually dissolve a mountain image into pixels and rebuild it on scroll.

SecuritySection.tsx - Loads a 3D Shield scene.

MediaDimensionsSection.tsx - Features 3D tilt cards for Image, Audio, Video.

LegalDialog.tsx - Privacy Policy and Terms modals.

src/components/three/ (3D Assets via R3F)
Landing: HeroScene.tsx, ShieldScene.tsx, Scene.tsx, PixelGrid.tsx, CameraRig.tsx.

Intro: IntroScene.tsx (The eye/portal sequence).

Shared: MountainTerrain.tsx, SnowParticles.tsx, Aurora.tsx, Portal.tsx, VaultDoor.tsx, CrypticEye.tsx, DigitalPlanet.tsx.

gridConstants.ts - Procedural math for pixel grids.

src/components/layout/
TopNav.tsx - Dashboard navigation with API health-check ping.

ProtectedRoute.tsx / AdminRoute.tsx - RBAC route guards.

AppLayout.tsx - Main wrapper for authenticated pages.

src/components/ui/
Badge.tsx, Card.tsx, Dropzone.tsx, GlassCard.tsx, KpiCard.tsx, BinaryRain.tsx (CSS background).

src/pages/ (Route Views)
Auth: Login.tsx, Register.tsx, ForgotPassword.tsx, VerifyOTP.tsx (Email 6-digit code), TwoFactor.tsx (TOTP setup with procedural SVG QR code & backup codes).

Core: Dashboard.tsx, ImageHide.tsx (multi-step wizard), ImageExtract.tsx, AudioHide.tsx, VideoHide.tsx.

Utility: History.tsx, Settings.tsx, Help.tsx, Admin.tsx (mock data), NotFound.tsx, ComingSoon.tsx, Preview3D.tsx (dev-only 3D playground).

src/lib/ & src/store/
api.ts - Axios setup with BASE_URL fallback (http://127.0.0.1:8618/api/v1).

proceduralTextures.ts - Generates canvas textures for 3D objects (Iris, gradients).

authStore.ts - Zustand store with localStorage persistence for sv_token, sv_refresh_token, sv_user.

🎨 Design System & Assets Used
CSS & Design Tokens (index.css, landing.css)
Colors: Deep space black (#050807), Surface dark (#131920), Primary Emerald (#10b981), Cyan accent (#00d9ff).

Fonts (Google Fonts):

Inter (Body text)

Space Grotesk (Headings)

JetBrains Mono (Code, terminal text, buttons)

Custom Animations: Matrix falling digits, truck driving loader, binary rain grid, light sweeps, scanlines.

Assets (/public)
mountain.jpg - The primary carrier image used across the landing page, fallbacks, and 3D textures.

spiderman.png - Used in the Dashboard greeting hero section (animated floating).

logo.png / favicon.svg / icons.svg - Branding marks (the green 'S' with nodes).

og-image.png - Social sharing image.

✅ What Has Been Done (Features)
Authentication: Full flow from Register -> Login -> Dashboard. JWT handled safely.

Steganography Wizards: Step-by-step UI for selecting operation, uploading carrier, adding payload (Text or Image), setting a password, and downloading the result.

WebGL Fallbacks: If the user's browser doesn't support WebGL or has prefers-reduced-motion enabled, useWebGLSupport catches it and renders pure CSS fallback cubes.

Memory Management: Object URLs (URL.createObjectURL) are strictly revoked via useEffect cleanup to prevent browser memory leaks.

Axios Token Refresh: If an API returns 401, the api.ts interceptor pauses all subsequent requests, refreshes the token, and replays the queue.

🚨 Known Bugs & Security Issues (PRIORITY FOR AI AGENTS)
If you are an AI reading this, please prioritize fixing these issues:

1. Security Flaw: The "Double Embed" Bug
Files: ImageHide.tsx, AudioHide.tsx, VideoHide.tsx

Issue: If password protection is enabled, the code runs Promise.all([makeRequest(true), makeRequest(false)]). This creates both an encrypted and unencrypted file.

Risk: A user might accidentally download the unencrypted version, exposing their secret. It also doubles API load.

Fix: Remove the Promise.all and only execute the request based on the usePassword boolean.

2. Missing Capacity Validation in VideoHide
File: VideoHide.tsx

Issue: canEmbed does not check if the payload size exceeds the video's hidden-data capacity.

Fix: Add const isCapacityOk = payloadBytes > 0 && payloadBytes <= capacity and include it in the canEmbed boolean.

3. File Input Reset Bug in CapacityModal
File: CapacityModal.tsx

Issue: After checking a file, clicking "Check Another File" resets the React state but doesn't clear the <input type="file">. Uploading the same file again will not trigger onChange.

Fix: Reset e.target.value = '' or use a useRef to clear it.

4. Deceptive Dashboard Statistics
File: Dashboard.tsx

Issue: The dashboard calculates Image/Audio stats by looping over the 100 most recent history items (/history?limit=100). If a user has 500 operations, the stats are completely wrong.

Fix: Ask the backend to return specific counts in the /history/stats endpoint.

5. Housekeeping
Delete backup files: Dashboard.tsx.bak, ImageHide.tsx.bak, Settings.tsx.bak, Settings.tsx.backup.

Move test_cover.png and veiled_test.png to a tests/fixtures/ folder.

🏃‍♂️ How to Run
Install dependencies: npm install

Create a .env file:

env
VITE_API_URL=http://127.0.0.1:8618
Start Vite: npm run dev

🤖 Instructions for AI Agents
Do not break 3D components: The Three.js scenes are highly optimized. Ensure you call .dispose() on geometries and materials if you refactor.

Preserve Layout Routing: The App.tsx uses lazy loading for 3D pages (CinematicIntro, Preview3D). Keep it this way to maintain fast initial load times.

Tailwind V4: The project uses standard Tailwind V4 syntax. Do not try to install Tailwind v3 plugins.