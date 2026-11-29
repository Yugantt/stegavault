import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, AlertCircle, Eye, EyeOff, Download, RefreshCw, X, KeyRound, FileText, Music, ShieldCheck, ArrowLeft } from 'lucide-react'
import { api, getApiErrorMessage } from '../lib/api'
import Loader from '../components/Loader'

export default function AudioExtract() {
  const navigate = useNavigate()
  const [stegoFile, setStegoFile] = useState<File | null>(null)
  const [usePassword, setUsePassword] = useState(false)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ type: 'text', content: string } | { type: 'file', url: string, filename: string } | null>(null)

  useEffect(() => {
    if (!result || result.type === 'text') return
    return () => URL.revokeObjectURL(result.url)
  }, [result])

  const handleFileUpload = (file: File) => {
    if (!file.type.startsWith('audio/')) return setError('Please upload a valid audio file.')
    setError(null); setResult(null); setStegoFile(file)
  }

  const handleExtract = async () => {
    if (!stegoFile) return setError('Please upload a file first.')
    if (usePassword && !password) return setError('Please enter the password.')

    setError(null); setResult(null); setLoading(true)

    try {
      const formData = new FormData()
      formData.append('stego_file', stegoFile)
      if (usePassword && password) formData.append('password', password)
      
      const res = await api.post('/stego/extract/audio', formData, { responseType: 'blob' })
      const contentType = (res.headers['content-type'] || '').toString().toLowerCase()

      if (contentType.includes('application/json')) {
        const text = await (res.data as Blob).text()
        const data = JSON.parse(text)
        setResult({ type: 'text', content: String(data.secret ?? '') })
      } else {
        const blob = new Blob([res.data], { type: contentType || 'application/octet-stream' })
        setResult({ type: 'file', url: URL.createObjectURL(blob), filename: `extracted_audio_${Date.now()}.bin` })
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Extraction failed. Wrong password or corrupted file.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto space-y-6 pb-20">
      <Loader show={loading} title="Decoding Audio..." subtitle="Extracting hidden payload" />
      
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-white">Extract from <span className="text-[#10B981]">Audio</span></h1>
        <button onClick={() => navigate('/stego/extract')} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold hover:bg-slate-700 flex items-center gap-1"><ArrowLeft size={12} /> Back to Hub</button>
      </div>

      {error && <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-2"><AlertCircle size={16} /> {error}</div>}

      <AnimatePresence mode="wait">
        {result ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <div className="text-center py-4"><CheckCircle2 size={48} className="text-[#10B981] mx-auto mb-3" /><h2 className="text-xl font-bold text-white">Extracted Successfully</h2></div>
            {result.type === 'text' ? (
              <div className="rounded-2xl bg-[#131920] border border-slate-800 p-5 space-y-3">
                <h3 className="text-xs font-bold text-white flex items-center gap-1.5"><FileText size={14} className="text-[#10B981]" /> Hidden Text</h3>
                <pre className="text-xs text-slate-200 whitespace-pre-wrap font-mono bg-[#0B0F14] p-4 rounded-xl border border-slate-800">{result.content}</pre>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#131920] border border-slate-800 p-5 space-y-3 text-center">
                <FileText size={32} className="text-slate-400 mx-auto" />
                <a href={result.url} download={result.filename} className="w-full py-3 rounded-xl bg-[#10B981] text-black font-bold text-sm hover:bg-emerald-400 flex items-center justify-center gap-2"><Download size={16} /> DOWNLOAD FILE</a>
              </div>
            )}
            <button onClick={() => { setResult(null); setStegoFile(null); setPassword('') }} className="w-full py-3 rounded-xl border border-slate-700 text-white text-sm font-bold hover:bg-slate-800 flex items-center justify-center gap-2"><RefreshCw size={14} /> Extract Another</button>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <div className="rounded-2xl bg-[#131920] border border-slate-800 p-5">
              {!stegoFile ? (
                <div onClick={() => document.getElementById('a-in')?.click()} className="border-2 border-dashed border-slate-700 bg-[#0B0F14] rounded-xl p-8 text-center cursor-pointer h-[200px] flex flex-col items-center justify-center hover:border-[#10B981]/50">
                  <input id="a-in" type="file" accept="audio/*" className="hidden" onChange={(e) => { if (e.target.files?.[0]) handleFileUpload(e.target.files[0]) }} />
                  <Music size={32} className="text-[#10B981] mb-3" /><p className="text-sm font-bold text-white">Upload Stego Audio</p>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-[#0B0F14] border border-[#10B981]/50 flex items-center gap-4">
                  <div className="w-16 h-16 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400"><Music size={24} /></div>
                  <div className="flex-1"><p className="text-sm font-bold text-white">{stegoFile.name}</p></div>
                  <button onClick={() => setStegoFile(null)} className="p-1.5 text-slate-400 hover:text-red-400 bg-slate-800 rounded-lg"><X size={14} /></button>
                </div>
              )}
            </div>
            <div className="rounded-2xl bg-[#131920] border border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5"><KeyRound size={14} className="text-[#10B981]" /> Password Required?</h3>
                <button onClick={() => setUsePassword(v => !v)} className={`w-8 h-4 rounded-full relative transition-colors ${usePassword ? 'bg-[#10B981]' : 'bg-slate-700'}`}><div className={`w-3 h-3 rounded-full bg-white absolute transition-transform ${usePassword ? 'translate-x-4' : 'translate-x-0.5'}`} style={{ top: '2px' }} /></button>
              </div>
              {usePassword && (
                <div className="relative">
                  <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" className="w-full bg-[#0B0F14] border border-slate-800 rounded-lg px-3 py-2.5 text-xs text-white focus:border-[#10B981] outline-none" />
                  <button onClick={() => setShowPassword(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500">{showPassword ? <EyeOff size={14} /> : <Eye size={14} />}</button>
                </div>
              )}
            </div>
            <button onClick={handleExtract} disabled={!stegoFile || loading} className="w-full py-4 rounded-xl bg-[#10B981] text-black font-extrabold text-base hover:bg-emerald-400 disabled:opacity-40 flex items-center justify-center gap-2"><ShieldCheck size={18} /> EXTRACT AUDIO SECRET</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}