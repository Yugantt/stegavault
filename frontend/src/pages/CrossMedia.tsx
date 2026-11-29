import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Globe, Upload, FileText, CheckCircle2, AlertCircle,
  Eye, EyeOff, Download, RefreshCw, ShieldCheck, KeyRound, ArrowLeft, Image as ImageIcon, Music, Video
} from 'lucide-react'
import { api, getApiErrorMessage } from '../lib/api'
import Loader from '../components/Loader'

type CarrierType = 'image' | 'audio' | 'video'
type Step = 1 | 2 | 3 | 4

const STRENGTH_LABELS = ['Weak', 'Weak', 'Medium', 'Strong', 'Very Strong']
const STRENGTH_COLORS = ['bg-red-500', 'bg-red-500', 'bg-amber-500', 'bg-emerald-500', 'bg-emerald-400']
const STRENGTH_TEXT = ['text-red-500', 'text-red-500', 'text-amber-500', 'text-emerald-500', 'text-emerald-400']

const STEPS = [
  { num: 1, label: 'Carrier' },
  { num: 2, label: 'Payload' },
  { num: 3, label: 'Review' },
  { num: 4, label: 'Result' },
] as const

function getStrength(pass: string): number {
  let score = 0
  if (pass.length >= 8) score++
  if (/[A-Z]/.test(pass) && /[a-z]/.test(pass)) score++
  if (/\d/.test(pass)) score++
  if (/[^A-Za-z0-9]/.test(pass)) score++
  return score
}

export default function CrossMedia() {
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>(1)
  
  const [carrierType, setCarrierType] = useState<CarrierType>('image')
  const [carrier, setCarrier] = useState<File | null>(null)
  const [capacity, setCapacity] = useState<number>(0)
  
  const [payloadFile, setPayloadFile] = useState<File | null>(null)
  
  const [usePassword, setUsePassword] = useState(true)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  
  const [loading, setLoading] = useState(false)
  const [loaderTitle, setLoaderTitle] = useState('Processing...')
  const [loaderSubtitle, setLoaderSubtitle] = useState('Please wait.')
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ url: string; name: string } | null>(null)

  const strength = getStrength(password)

  useEffect(() => {
    return () => { if (result) URL.revokeObjectURL(result.url) }
  }, [result])

  const handleCarrierUpload = async (file: File) => {
    setError(null)
    setLoaderTitle('Analyzing Carrier...')
    setLoaderSubtitle('Checking capacity limits')
    setCarrier(file)
    setLoading(true)
    
    const endpoint = carrierType === 'image' ? '/stego/capacity' : carrierType === 'audio' ? '/stego/capacity/audio' : '/stego/capacity/video'
    
    try {
      const formData = new FormData()
      formData.append('cover', file)
      const res = await api.post(endpoint, formData)
      setCapacity(res.data.max_payload_bytes)
      setStep(2)
    } catch (err) {
      setError(getApiErrorMessage(err, `Failed to analyze ${carrierType} capacity`))
      setCarrier(null)
    } finally {
      setLoading(false)
    }
  }

  const handleEmbed = async () => {
    if (!carrier || !payloadFile) return
    setError(null)
    setLoaderTitle(usePassword ? 'Encrypting & Hiding...' : 'Hiding File...')
    setLoaderSubtitle(`Embedding payload into ${carrierType} carrier`)
    setLoading(true)

    const endpoint = carrierType === 'image' ? '/stego/hide' : carrierType === 'audio' ? '/stego/hide/audio' : '/stego/hide/video'

    try {
      const formData = new FormData()
      formData.append('cover', carrier)
      formData.append('secret_image', payloadFile) 
      
      if (usePassword) formData.append('password', password)

      const res = await api.post(endpoint, formData, { responseType: 'blob' })
      
      let outExt = carrier.name.split('.').pop() || 'png'
      if (carrierType === 'video') outExt = 'avi'
      
      const outName = usePassword ? `secure_cross_${carrier.name.replace(/\.[^/.]+$/, "")}.${outExt}` : `raw_cross.${outExt}`
      
      const url = URL.createObjectURL(new Blob([res.data]))
      setResult({ url, name: outName })
      setStep(4)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Embedding failed.'))
    } finally {
      setLoading(false)
    }
  }

  const resetAll = () => {
    setStep(1)
    setCarrier(null)
    setPayloadFile(null)
    setPassword('')
    setConfirmPassword('')
    setResult(null)
    setError(null)
  }

  const isPayloadValid = payloadFile !== null
  const isCapacityOk = payloadFile ? payloadFile.size <= capacity : false
  const isPasswordValid = !usePassword || (password.length >= 8 && password === confirmPassword)
  const canEmbed = isPayloadValid && isCapacityOk && isPasswordValid && !loading

  return (
    <div className="max-w-[1200px] mx-auto space-y-6 pb-20 selection:bg-emerald-500 selection:text-black">
      <Loader show={loading} title={loaderTitle} subtitle={loaderSubtitle} />

      {/* HERO */}
      <div className="rounded-2xl bg-[#131920] border border-slate-800 p-6 md:p-8 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-mono uppercase tracking-wider">
              Cross-Media Studio
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white">
            Hide Anything. <span className="text-[#10B981]">Inside Anything.</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">Embed any file type (PDF, ZIP, Audio) into Image, Audio, or Video carriers.</p>
        </div>
        <Globe size={48} className="text-emerald-500/20 hidden md:block" />
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-2">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* STEPS INDICATOR */}
      <div className="flex bg-[#131920] border border-slate-800 rounded-2xl p-2">
        {STEPS.map((s, i) => (
          <div key={s.num} className="flex-1 flex items-center">
            <button
              type="button"
              onClick={() => { if (s.num < step) setStep(s.num as Step) }}
              disabled={s.num >= step}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl w-full text-left transition-all ${
                step === s.num ? 'bg-[#0B0F14] border border-slate-700' : s.num < step ? 'hover:bg-[#0B0F14] cursor-pointer' : 'cursor-not-allowed'
              }`}
            >
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                step > s.num ? 'bg-[#10B981] text-black' : step === s.num ? 'bg-[#10B981]/20 text-[#10B981]' : 'bg-slate-800 text-slate-500'
              }`}>
                {step > s.num ? <CheckCircle2 size={12} /> : s.num}
              </div>
              <span className={`text-xs font-bold ${step >= s.num ? 'text-white' : 'text-slate-500'} hidden sm:block`}>
                {s.label}
              </span>
            </button>
            {i < STEPS.length - 1 && <div className="w-full h-px bg-slate-800 mx-2" />}
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* STEP 1: CARRIER */}
        {step === 1 && (
          <motion.div key="s1" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Select Carrier Type & Upload</h2>
              <button type="button" onClick={() => navigate('/stego/hide')} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold hover:bg-slate-700 flex items-center gap-1"><ArrowLeft size={12} /> Back</button>
            </div>

            <div className="flex gap-2 p-1 bg-[#0B0F14] border border-slate-800 rounded-xl max-w-md">
              {(['image', 'audio', 'video'] as const).map((type) => (
                <button key={type} onClick={() => setCarrierType(type)} className={`flex-1 py-2 rounded-lg text-xs font-bold capitalize flex items-center justify-center gap-2 ${carrierType === type ? 'bg-slate-800 text-white' : 'text-slate-500'}`}>
                  {type === 'image' ? <ImageIcon size={14} /> : type === 'audio' ? <Music size={14} /> : <Video size={14} />} {type}
                </button>
              ))}
            </div>

            {!carrier ? (
              <div 
                onClick={() => document.getElementById('c-in')?.click()} 
                className="border-2 border-dashed border-slate-700 bg-[#131920] rounded-2xl p-8 text-center cursor-pointer hover:border-[#10B981]/50 transition-all h-[220px] flex flex-col items-center justify-center"
              >
                <input id="c-in" type="file" accept={`${carrierType}/*`} className="hidden" onChange={(e) => { if (e.target.files?.[0]) handleCarrierUpload(e.target.files[0]) }} />
                <Upload size={32} className="text-[#10B981] mb-3" />
                <p className="text-sm font-bold text-white">Upload {carrierType} Carrier</p>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-[#131920] border border-[#10B981]/50 flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400"><CheckCircle2 size={20} /></div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-white">{carrier.name}</p>
                  <p className="text-xs text-slate-400">{(carrier.size / 1024).toFixed(1)} KB • Capacity: {(capacity / 1024).toFixed(1)} KB</p>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* STEP 2: PAYLOAD */}
        {step === 2 && (
          <motion.div key="s2" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Upload Secret Payload (Any File)</h2>
              <button type="button" onClick={() => setStep(1)} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold hover:bg-slate-700 flex items-center gap-1"><ArrowLeft size={12} /> Back</button>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-[#131920] border border-slate-800 p-5 space-y-3">
                <div className="border-2 border-dashed border-slate-700 bg-[#0B0F14] rounded-xl p-6 text-center cursor-pointer hover:border-[#10B981]/50" onClick={() => document.getElementById('p-in')?.click()}>
                  <input id="p-in" type="file" className="hidden" onChange={(e) => { if (e.target.files?.[0]) setPayloadFile(e.target.files[0]) }} />
                  <FileText size={24} className="mx-auto text-slate-500 mb-2" />
                  <p className="text-xs font-bold text-white">{payloadFile ? payloadFile.name : 'Upload Any File (PDF, ZIP, IMG, etc.)'}</p>
                  {payloadFile && <p className={`text-[10px] mt-2 ${payloadFile.size > capacity ? 'text-red-400' : 'text-emerald-400'}`}>{(payloadFile.size / 1024).toFixed(1)} KB / {(capacity / 1024).toFixed(1)} KB Capacity</p>}
                </div>
              </div>

              <div className="rounded-2xl bg-[#131920] border border-slate-800 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-white flex items-center gap-1.5"><KeyRound size={14} className="text-[#10B981]"/> Password</h3>
                  <button type="button" role="switch" aria-checked={usePassword} onClick={() => setUsePassword(v => !v)} className={`w-8 h-4 rounded-full relative transition-colors ${usePassword ? 'bg-[#10B981]' : 'bg-slate-700'}`}>
                    <div className={`w-3 h-3 rounded-full bg-white absolute transition-transform ${usePassword ? 'translate-x-4' : 'translate-x-0.5'}`} style={{ top: '2px' }} />
                  </button>
                </div>
                {usePassword && (
                  <div className="space-y-3">
                    <div className="relative">
                      <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full bg-[#0B0F14] border border-slate-800 rounded-lg px-3 py-2 pr-10 text-xs text-white focus:border-[#10B981] outline-none" />
                      <button type="button" onClick={() => setShowPassword(v => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500">
                        {showPassword ? <EyeOff size={12} /> : <Eye size={12} />}
                      </button>
                    </div>
                    <input type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm Password" className="w-full bg-[#0B0F14] border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:border-[#10B981] outline-none" />
                    <div className="flex gap-1 h-1 rounded-full overflow-hidden">{[0, 1, 2, 3].map((i) => <div key={i} className={`flex-1 ${i < strength ? STRENGTH_COLORS[strength] : 'bg-slate-800'}`} />)}</div>
                    <p className={`text-[10px] font-bold ${STRENGTH_TEXT[strength]}`}>{STRENGTH_LABELS[strength]}</p>
                  </div>
                )}
              </div>
            </div>

            <button type="button" onClick={() => setStep(3)} disabled={!canEmbed} className="w-full py-3 rounded-xl bg-[#10B981] text-black font-bold text-sm hover:bg-emerald-400 disabled:opacity-50">
              Continue to Review
            </button>
          </motion.div>
        )}

        {/* STEP 3: REVIEW */}
        {step === 3 && (
          <motion.div key="s3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Review & Embed</h2>
              <button type="button" onClick={() => setStep(2)} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold hover:bg-slate-700 flex items-center gap-1"><ArrowLeft size={12} /> Back</button>
            </div>

            <div className="rounded-2xl bg-[#131920] border border-slate-800 p-5 space-y-3 text-xs">
              <div className="flex justify-between border-b border-slate-800 pb-2"><span className="text-slate-400">Carrier Type</span><span className="text-white font-bold capitalize">{carrierType}</span></div>
              <div className="flex justify-between border-b border-slate-800 pb-2"><span className="text-slate-400">Payload File</span><span className="text-white font-mono">{payloadFile?.name}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Encryption</span><span className={usePassword ? 'text-[#10B981] font-bold' : 'text-amber-500 font-bold'}>{usePassword ? 'Enabled' : 'Disabled'}</span></div>
            </div>

            <button type="button" onClick={handleEmbed} disabled={loading} className="w-full py-4 rounded-xl bg-[#10B981] text-black font-extrabold text-base hover:bg-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.3)] flex items-center justify-center gap-2">
              {loading ? <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" /> : <><ShieldCheck size={18} /> ENCRYPT & HIDE FILE</>}
            </button>
          </motion.div>
        )}

        {/* STEP 4: RESULT */}
        {step === 4 && result && (
          <motion.div key="s4" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
            <div className="text-center py-4">
              <CheckCircle2 size={48} className="text-[#10B981] mx-auto mb-3" />
              <h2 className="text-xl font-bold text-white">File Embedded Successfully</h2>
              <p className="text-xs text-slate-400">Your cross-media carrier is ready.</p>
            </div>
            <div className="flex justify-center">
              <a href={result.url} download={result.name} className="px-6 py-3 rounded-xl bg-[#10B981] text-black font-bold text-sm hover:bg-emerald-400 flex items-center gap-2">
                <Download size={16} /> DOWNLOAD {result.name.split('.').pop()?.toUpperCase()}
              </a>
            </div>
            <button type="button" onClick={resetAll} className="w-full py-2 rounded-xl border border-slate-700 text-white text-xs font-bold hover:bg-slate-800 flex items-center justify-center gap-1.5"><RefreshCw size={12} /> Start New Operation</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}