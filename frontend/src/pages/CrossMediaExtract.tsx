import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, CheckCircle2, AlertCircle, Eye, EyeOff, Download, RefreshCw, X, KeyRound, FileText, ShieldCheck, ArrowLeft, Image as ImageIcon, Music, Video, FileBox } from 'lucide-react'
import { api, getApiErrorMessage } from '../lib/api'
import Loader from '../components/Loader'

type CarrierType = 'image' | 'audio' | 'video' | 'other'

export default function CrossMediaExtract() {
  const navigate = useNavigate()
  const [carrierType, setCarrierType] = useState<CarrierType>('image')
  const [stegoFile, setStegoFile] = useState<File | null>(null)
  const [usePassword, setUsePassword] = useState(false)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const [result, setResult] = useState<{ type: 'text', content: string } | { type: 'image', url: string, filename: string } | { type: 'file', url: string, filename: string } | null>(null)

  useEffect(() => {
    if (!result || result.type === 'text') return
    return () => URL.revokeObjectURL(result.url)
  }, [result])

  const handleFileUpload = (file: File) => {
    // If 'other', we accept ANY file. Otherwise, we check the specific type.
    if (carrierType !== 'other') {
      const expectedPrefix = `${carrierType}/`
      if (file.type && !file.type.startsWith(expectedPrefix)) {
        setError(`Please upload a valid ${carrierType} file.`)
        return
      }
    }
    setError(null); setResult(null); setStegoFile(file)
  }

  const handleExtract = async () => {
    if (!stegoFile) return setError('Please upload a file first.')
    if (usePassword && !password) return setError('Please enter the password.')

    setError(null); setResult(null); setLoading(true)

    try {
      const formData = new FormData()
      
      // Determine endpoint based on what the user selected.
      // If they select 'other', we default to the image endpoint.
      let endpoint = '/stego/extract'
      if (carrierType === 'audio') endpoint = '/stego/extract/audio'
      else if (carrierType === 'video') endpoint = '/stego/extract/video'

      // Backend expects 'stego' for images, 'stego_file' for others
      if (carrierType === 'image' || carrierType === 'other') {
        formData.append('stego', stegoFile)
      } else {
        formData.append('stego_file', stegoFile)
      }

      if (usePassword && password) formData.append('password', password)
      
      const res = await api.post(endpoint, formData, { responseType: 'blob' })
      const contentType = (res.headers['content-type'] || '').toString().toLowerCase()

      if (contentType.includes('application/json')) {
        const text = await (res.data as Blob).text()
        const data = JSON.parse(text)
        setResult({ type: 'text', content: String(data.secret ?? '') })
      } else if (contentType.includes('image/') && carrierType === 'image') {
        const blob = new Blob([res.data], { type: contentType })
        setResult({ type: 'image', url: URL.createObjectURL(blob), filename: `extracted_image_${Date.now()}.png` })
      } else {
        const blob = new Blob([res.data], { type: contentType || 'application/octet-stream' })
        setResult({ type: 'file', url: URL.createObjectURL(blob), filename: `extracted_file_${Date.now()}.bin` })
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Extraction failed. Wrong password or corrupted file.'))
    } finally {
      setLoading(false)
    }
  }

  // Dynamic text helper
  const getUploadText = () => {
    if (carrierType === 'other') return 'Carrier File (Any Type)'
    return carrierType.charAt(0).toUpperCase() + carrierType.slice(1)
  }

  return (
    <div className="max-w-[1200px] mx-auto space-y-6 pb-20">
      <Loader show={loading} title="Decoding File..." subtitle="Extracting generic payload" />
      
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-white">Cross-Media <span className="text-[#10B981]">Extract</span></h1>
        <button onClick={() => navigate('/stego/extract')} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold hover:bg-slate-700 flex items-center gap-1"><ArrowLeft size={12} /> Back to Hub</button>
      </div>

      {error && <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-2"><AlertCircle size={16} /> {error}</div>}

      <AnimatePresence mode="wait">
        {result ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <div className="text-center py-4"><CheckCircle2 size={48} className="text-[#10B981] mx-auto mb-3" /><h2 className="text-xl font-bold text-white">Extracted Successfully</h2></div>
            
            {result.type === 'text' && (
              <div className="rounded-2xl bg-[#131920] border border-slate-800 p-5 space-y-3">
                <h3 className="text-xs font-bold text-white flex items-center gap-1.5"><FileText size={14} className="text-[#10B981]" /> Hidden Text</h3>
                <pre className="text-xs text-slate-200 whitespace-pre-wrap font-mono bg-[#0B0F14] p-4 rounded-xl border border-slate-800">{result.content}</pre>
              </div>
            )}

            {result.type === 'image' && (
              <div className="rounded-2xl bg-[#131920] border border-slate-800 p-5 space-y-3">
                <h3 className="text-xs font-bold text-white flex items-center gap-1.5"><ImageIcon size={14} className="text-[#10B981]" /> Hidden Image</h3>
                <div className="bg-[#0B0F14] border border-slate-800 rounded-xl p-3 flex items-center justify-center">
                  <img src={result.url} alt="Extracted" className="max-h-[400px] rounded-lg object-contain" />
                </div>
                <a href={result.url} download={result.filename} className="w-full py-3 rounded-xl bg-[#10B981] text-black font-bold text-sm hover:bg-emerald-400 flex items-center justify-center gap-2"><Download size={16} /> DOWNLOAD IMAGE</a>
              </div>
            )}

            {result.type === 'file' && (
              <div className="rounded-2xl bg-[#131920] border border-slate-800 p-5 space-y-3 text-center">
                <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 mx-auto">
                  <FileBox size={32} />
                </div>
                <p className="text-sm font-bold text-white">Generic File Payload</p>
                <p className="text-xs text-slate-500">This file was extracted as a raw binary. Click below to download.</p>
                <a href={result.url} download={result.filename} className="w-full py-3 rounded-xl bg-[#10B981] text-black font-bold text-sm hover:bg-emerald-400 flex items-center justify-center gap-2"><Download size={16} /> DOWNLOAD EXTRACTED FILE</a>
              </div>
            )}

            <button onClick={() => { setResult(null); setStegoFile(null); setPassword('') }} className="w-full py-3 rounded-xl border border-slate-700 text-white text-sm font-bold hover:bg-slate-800 flex items-center justify-center gap-2"><RefreshCw size={14} /> Extract Another</button>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <div className="flex gap-2 p-1 bg-[#0B0F14] border border-slate-800 rounded-xl max-w-lg mb-4">
              {(['image', 'audio', 'video', 'other'] as const).map((type) => (
                <button key={type} onClick={() => { setCarrierType(type); setStegoFile(null); }} className={`flex-1 py-2 rounded-lg text-xs font-bold capitalize flex items-center justify-center gap-2 ${carrierType === type ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-white'}`}>
                  {type === 'image' ? <ImageIcon size={14} /> : type === 'audio' ? <Music size={14} /> : type === 'video' ? <Video size={14} /> : <FileBox size={14} />} {type}
                </button>
              ))}
            </div>

            <div className="rounded-2xl bg-[#131920] border border-slate-800 p-5">
              {!stegoFile ? (
                <div onClick={() => document.getElementById('c-in')?.click()} className="border-2 border-dashed border-slate-700 bg-[#0B0F14] rounded-xl p-8 text-center cursor-pointer h-[200px] flex flex-col items-center justify-center hover:border-[#10B981]/50">
                  <input id="c-in" type="file" accept={carrierType === 'other' ? '*/*' : `${carrierType}/*`} className="hidden" onChange={(e) => { if (e.target.files?.[0]) handleFileUpload(e.target.files[0]) }} />
                  <Upload size={32} className="text-[#10B981] mb-3" />
                  <p className="text-sm font-bold text-white">Upload Stego {getUploadText()}</p>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-[#0B0F14] border border-[#10B981]/50 flex items-center gap-4">
                  <div className="w-16 h-16 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400"><CheckCircle2 size={24} /></div>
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
            <button onClick={handleExtract} disabled={!stegoFile || loading} className="w-full py-4 rounded-xl bg-[#10B981] text-black font-extrabold text-base hover:bg-emerald-400 disabled:opacity-40 flex items-center justify-center gap-2"><ShieldCheck size={18} /> EXTRACT HIDDEN FILE</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}