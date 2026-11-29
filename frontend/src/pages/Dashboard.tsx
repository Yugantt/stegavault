import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Search, Image as ImageIcon, Music, Video, Globe,
  Lock, AlertTriangle, Zap, Clock, Calculator,
  ScanLine, ArrowRight, ChevronRight, CheckCircle2,
  MessageSquare, LifeBuoy, FileText, Send
} from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { api, getApiErrorMessage } from '../lib/api'
import type { HistoryStats, HistoryList, HistoryEntry } from '../types'
import CapacityModal from '../components/CapacityModal'

export default function Dashboard() {
  const user = useAuthStore((s) => s.user)
  const [stats, setStats] = useState<HistoryStats | null>(null)
  const [recent, setRecent] = useState<HistoryEntry[]>([])
  
  // Module-wise stats
  const [audioStats, setAudioStats] = useState({ h: 0, e: 0 })
  const [imageStats, setImageStats] = useState({ h: 0, e: 0 })
  
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isCalcOpen, setIsCalcOpen] = useState(false)

  useEffect(() => {
    let mounted = true
    const fetchData = async () => {
      try {
        const results = await Promise.allSettled([
          api.get<HistoryStats>('/history/stats'),
          api.get<HistoryList>('/history?limit=100&offset=0')
        ])
        
        if (mounted) {
          const [statsRes, historyRes] = results
          
          if (statsRes.status === 'fulfilled') setStats(statsRes.value.data)
          
          let items: HistoryEntry[] = []
          if (historyRes.status === 'fulfilled') {
            items = historyRes.value.data?.items || []
            setRecent(items.slice(0, 5))
          }

          const bothFailed = results.every(r => r.status === 'rejected')
          if (bothFailed) {
            setError('Failed to sync telemetry. Please check your connection.')
          }

          let aH = 0, aE = 0, iH = 0, iE = 0
          items.forEach((item) => {
            if (item.status !== 'success') return
            if (item.module === 'audio') {
              if (item.action === 'hide') aH++
              if (item.action === 'extract') aE++
            } else if (item.module === 'image') {
              if (item.action === 'hide') iH++
              if (item.action === 'extract') iE++
            }
            // Future: Add video stats logic here if needed
          })
          setAudioStats({ h: aH, e: aE })
          setImageStats({ h: iH, e: iE })
        }
      } catch (err) {
        if (mounted) setError(getApiErrorMessage(err, 'Failed to sync telemetry'))
      } finally {
        if (mounted) setLoading(false)
      }
    }
    fetchData()
    return () => { mounted = false }
  }, [])

  const totalOps = stats?.total_operations ?? 0
  const failures = Math.min(stats?.failures ?? 0, totalOps)
  const successRate = totalOps > 0 ? Math.round(((totalOps - failures) / totalOps) * 100) + '%' : '100%'

  return (
    <div className="space-y-10 max-w-[1400px] mx-auto pb-20 selection:bg-emerald-500 selection:text-black">
      
      <CapacityModal isOpen={isCalcOpen} onClose={() => setIsCalcOpen(false)} />

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-2">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {/* 1. WELCOME HERO */}
      <section className="relative rounded-2xl bg-[#131920] border border-slate-800 overflow-hidden min-h-[220px] flex items-center justify-between p-8 md:p-12">
        <div className="absolute inset-0 bg-gradient-to-r from-[#10B981]/5 to-transparent pointer-events-none" />
        <div className="relative z-10 max-w-xl">
          <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">
            Hello, <span className="text-[#10B981]">{user?.username || 'Operator'}</span>!
          </h1>
          <p className="text-slate-400 mt-3 text-lg">Ready to hide something today?</p>
          <div className="mt-6 flex gap-3">
            <Link to="/stego/image" className="px-6 py-3 rounded-xl bg-[#10B981] hover:bg-emerald-400 text-black font-bold text-sm transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] flex items-center gap-2">
              <Lock size={16} /> Hide New Secret
            </Link>
          </div>
        </div>
        <div className="absolute right-15 bottom-0 w-48 h-64 md:w-48 md:h-64 pointer-events-none">
          <motion.img 
            src="/poki.png" 
            alt="Poki"
            className="w-full h-full object-contain object-bottom drop-shadow-[0_0_30px_rgba(16,185,129,0.2)]"
            animate={{ y: [0, -15, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
          />
        </div>
      </section>

      {/* 2. MEDIA STUDIOS (VIDEO UNLOCKED) */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Zap className="text-[#10B981]" size={20} /> Media Studios
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { title: 'Image Studio', desc: 'Hide in PNG/JPG', icon: ImageIcon, to: '/stego/image', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
            { title: 'Audio Studio', desc: 'Hide in WAV/MP3', icon: Music, to: '/stego/audio', color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
            { title: 'Video Studio', desc: 'Hide in MP4/AVI', icon: Video, to: '/stego/video', color: 'text-purple-400', bg: 'bg-purple-500/10' },
            { title: 'Cross Media', desc: 'Hide Any → Any', icon: Globe, to: '/stego/cross', color: 'text-amber-400', bg: 'bg-amber-500/10' },
          ].map((studio) => (
            <Link key={studio.title} to={studio.to} className="group p-6 rounded-2xl bg-[#131920] border border-slate-800 hover:border-[#10B981]/50 transition-all duration-300">
              <div className={`w-12 h-12 rounded-xl ${studio.bg} ${studio.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                <studio.icon size={22} />
              </div>
              <h3 className="text-lg font-bold text-white">{studio.title}</h3>
              <p className="text-xs text-slate-400 mt-1">{studio.desc}</p>
              <div className="mt-4 flex items-center text-xs font-bold text-[#10B981]">
                Open Studio <ChevronRight size={14} className="ml-1" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. SECRET TRANSMISSION (STYLISH REDESIGN) */}
      <section className="rounded-2xl bg-[#0B0F14] border border-slate-800/80 p-8 md:p-12 relative overflow-hidden">
        {/* Ambient Background Elements */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full max-w-4xl bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.08),transparent_50%)] pointer-events-none" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-20 pointer-events-none" />
        
        <div className="text-center mb-16 relative z-10">
          <motion.h2 
            initial={{ opacity: 0, y: -10 }} 
            whileInView={{ opacity: 1, y: 0 }} 
            viewport={{ once: true }}
            className="text-3xl md:text-4xl font-extrabold text-white tracking-tight"
          >
            One file. <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#10B981] to-cyan-400">Another secret.</span>
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0 }} 
            whileInView={{ opacity: 1 }} 
            viewport={{ once: true }} 
            transition={{ delay: 0.1 }}
            className="text-slate-400 text-sm mt-3 max-w-md mx-auto"
          >
            Your secret travels invisibly inside an ordinary file.
          </motion.p>
        </div>
        
        <div className="flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-4 relative z-10 max-w-5xl mx-auto">
          
          {/* CARRIER CARD */}
          <motion.div 
            whileHover={{ y: -5, scale: 1.02 }}
            transition={{ type: "spring", stiffness: 300 }}
            className="w-full lg:w-72 p-8 rounded-2xl bg-white/[0.02] border border-white/10 backdrop-blur-md text-center relative group overflow-hidden shadow-2xl"
          >
            <div className="absolute inset-0 bg-gradient-to-b from-[#10B981]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="w-16 h-16 mx-auto mb-5 rounded-xl bg-slate-900 border border-slate-700/50 flex items-center justify-center text-slate-300 group-hover:text-[#10B981] group-hover:border-[#10B981]/50 transition-all duration-300 shadow-inner">
              <ImageIcon size={28} strokeWidth={1.5} />
            </div>
            {/* 👇 Changed h4 to h3 for accessibility */}
            <h3 className="text-base font-bold text-white relative z-10">Carrier File</h3>
            <p className="text-xs text-slate-500 mt-2 font-mono relative z-10 bg-slate-900/50 inline-block px-2 py-1 rounded-md border border-slate-800">image.png</p>
          </motion.div>

          {/* ANIMATED PIPELINE */}
          <div className="flex-1 flex flex-col items-center justify-center relative w-full lg:w-auto min-h-[100px]">
            {/* Background Line */}
            <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-slate-800 -translate-y-1/2 w-full overflow-hidden rounded-full hidden lg:block">
              {/* Moving Particle Line */}
              <motion.div 
                className="h-full w-1/3 bg-gradient-to-r from-transparent via-[#10B981] to-transparent" 
                animate={{ x: ['-100%', '300%'] }} 
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }} 
              />
            </div>

            {/* Central Processor Node */}
            <div className="relative z-10 flex flex-col items-center gap-4 bg-[#0B0F14] px-4 py-2 rounded-xl border border-slate-800/50">
               <div className="flex items-center gap-2">
                  {['ENCRYPT', 'EMBED', 'TRANSMIT'].map((step, i) => (
                    <div key={step} className="flex items-center gap-2">
                      <motion.div 
                        animate={{ 
                          boxShadow: ['0px 0px 0px rgba(16,185,129,0)', '0px 0px 10px rgba(16,185,129,0.2)', '0px 0px 0px rgba(16,185,129,0)'] 
                        }} 
                        transition={{ duration: 2, repeat: Infinity, delay: i * 0.4 }}
                        className="px-3 py-1.5 rounded-lg bg-[#10B981]/5 border border-[#10B981]/20 text-[11px] font-mono font-bold tracking-widest text-[#10B981] uppercase"
                      >
                        {step}
                      </motion.div>
                      {i < 2 && <ArrowRight size={12} className="text-slate-600" />}
                    </div>
                  ))}
                </div>
            </div>
          </div>

          {/* SECRET PAYLOAD CARD */}
          <motion.div 
            whileHover={{ y: -5, scale: 1.02 }}
            transition={{ type: "spring", stiffness: 300 }}
            className="w-full lg:w-72 p-8 rounded-2xl bg-white/[0.02] border border-white/10 backdrop-blur-md text-center relative group overflow-hidden shadow-2xl"
          >
            <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="w-16 h-16 mx-auto mb-5 rounded-xl bg-slate-900 border border-slate-700/50 flex items-center justify-center text-slate-300 group-hover:text-cyan-400 group-hover:border-cyan-400/50 transition-all duration-300 shadow-inner">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /><circle cx="12" cy="16" r="1" />
              </svg>
            </div>
            {/* 👇 Changed h4 to h3 for accessibility */}
            <h3 className="text-base font-bold text-white relative z-10">Secret Payload</h3>
            <p className="text-xs text-slate-500 mt-2 font-mono relative z-10 bg-slate-900/50 inline-block px-2 py-1 rounded-md border border-slate-800">hidden_text.txt</p>
          </motion.div>

        </div>

        {/* BOTTOM STATUS */}
        <div className="text-center mt-12 relative z-10">
          <motion.div 
            animate={{ 
              boxShadow: ['0px 0px 0px rgba(16,185,129,0)', '0px 0px 20px rgba(16,185,129,0.2)', '0px 0px 0px rgba(16,185,129,0)'] 
            }} 
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }} 
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#10B981]/10 text-[#10B981] text-xs font-bold border border-[#10B981]/30 backdrop-blur-sm"
          >
            <CheckCircle2 size={14} />
            Ready for Transmission
          </motion.div>
        </div>
      </section>

      {/* 4. HIDDEN MESSAGE DETECTOR */}
      <section>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-white">Is something hidden inside?</h2>
          <p className="text-sm text-slate-400">Explore files and inspect them for possible hidden data.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { title: 'Image Scanner', icon: ImageIcon, to: '/stego/extract/image' },
            { title: 'Audio Scanner', icon: Music, to: '/stego/extract/audio' },
            { title: 'Video Scanner', icon: Video, to: '/stego/extract/video' },
          ].map((scan) => (
            <Link key={scan.title} to={scan.to} className="group relative p-6 rounded-2xl bg-[#131920] border border-slate-800 overflow-hidden hover:border-[#10B981]/50 transition-colors">
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#10B981]/10 to-transparent h-[200%] -top-full animate-[scan_3s_ease-in-out_infinite] pointer-events-none" />
              <div className="flex items-center gap-4 relative z-10">
                <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center text-white"><scan.icon size={20} /></div>
                <div>
                  <h3 className="text-base font-bold text-white">{scan.title}</h3>
                  <p className="text-xs text-[#10B981] mt-1 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">Open Scanner <ArrowRight size={12} /></p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. RECENT HISTORY + STATS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-[#131920] border border-slate-800 p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2"><Clock size={16} className="text-[#10B981]" /> Recent History</h3>
            <Link to="/history" className="text-xs font-bold text-[#10B981] hover:underline">View All</Link>
          </div>
          <div className="flex-1 overflow-y-auto space-y-3">
            {loading ? (
              <div className="text-xs text-slate-500 animate-pulse">Fetching logs...</div>
            ) : recent.length === 0 ? (
              <div className="text-xs text-slate-500 py-4">No recent operations found.</div>
            ) : (
              recent.map(item => (
                <div key={item.id} className="flex items-center justify-between p-3 rounded-xl bg-[#0B0F14] border border-slate-800/50">
                  <div className="flex items-center gap-3">
                    <div className={`p-1.5 rounded-lg ${item.action === 'hide' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-cyan-500/10 text-cyan-400'}`}>
                      {item.action === 'hide' ? <Lock size={14} /> : <Search size={14} />}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">{item.filename}</p>
                      {/* 👇 Changed text-[10px] to text-xs for readability */}
                      <p className="text-xs text-slate-500 font-mono">{new Date(item.created_at).toLocaleString()}</p>
                    </div>
                  </div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded ${item.status === 'success' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>{item.status.toUpperCase()}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-[#131920] border border-slate-800 p-6">
          <h3 className="text-base font-bold text-white mb-4">Operation Statistics</h3>
          <div className="space-y-4">
            {[
              { label: 'Image', hide: imageStats.h, extract: imageStats.e, icon: ImageIcon },
              { label: 'Audio', hide: audioStats.h, extract: audioStats.e, icon: Music },
              { label: 'Video', hide: 0, extract: 0, icon: Video },
            ].map((stat) => (
              <div key={stat.label} className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-slate-400"><stat.icon size={14} /> {stat.label}</div>
                <div className="text-xs font-mono text-white">{stat.hide} H / {stat.extract} E</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 6. PAYLOAD CALC + QUICK COMMAND */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-[#131920] border border-slate-800 flex items-start gap-4">
          <div className="p-3 rounded-xl bg-[#10B981]/10 text-[#10B981]"><Calculator size={24} /></div>
          <div className="flex-1">
            <h3 className="text-base font-bold text-white">Payload Capacity Calculator</h3>
            <p className="text-sm text-slate-400 mt-1 mb-3">Estimate how much secret data your file can hold.</p>
            {/* 👇 Added border to match other buttons */}
            <button type="button" onClick={() => setIsCalcOpen(true)} className="px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700 text-white text-xs font-bold transition-colors">Open Calculator</button>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-[#131920] border border-slate-800">
          <h3 className="text-base font-bold text-white mb-4">Quick Commands</h3>
          <div className="grid grid-cols-2 gap-2">
            <Link to="/stego/image" className="p-3 rounded-xl bg-[#0B0F14] border border-slate-800 text-xs font-bold text-white hover:border-[#10B981]/50 transition-colors flex items-center gap-2"><Lock size={12} className="text-[#10B981]"/> Hide</Link>
            <Link to="/stego/extract" className="p-3 rounded-xl bg-[#0B0F14] border border-slate-800 text-xs font-bold text-white hover:border-[#10B981]/50 transition-colors flex items-center gap-2"><Search size={12} className="text-[#10B981]"/> Extract</Link>
            <Link to="/stego/scan" className="p-3 rounded-xl bg-[#0B0F14] border border-slate-800 text-xs font-bold text-white hover:border-[#10B981]/50 transition-colors flex items-center gap-2"><ScanLine size={12} className="text-[#10B981]"/> Scan</Link>
            <button type="button" disabled className="p-3 rounded-xl bg-[#0B0F14] border border-slate-800 text-xs font-bold text-white hover:border-[#10B981]/50 transition-colors flex items-center gap-2 opacity-50 cursor-not-allowed"><FileText size={12}/> Verify</button>
          </div>
        </div>
      </div>

      {/* 7. STEGO ANALYTICS */}
      <section className="rounded-2xl bg-[#131920] border border-slate-800 p-8">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-xl font-bold text-white">Stego Analytics</h2>
          <button type="button" disabled className="text-xs font-bold text-[#10B981] flex items-center gap-1 opacity-50 cursor-not-allowed">View Full Analytics <ArrowRight size={14} /></button>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Ops', val: totalOps },
            { label: 'Success', val: (stats?.hides || 0) + (stats?.extracts || 0) },
            { label: 'Failed', val: failures },
            { label: 'Success Rate', val: successRate },
          ].map((item) => (
            <div key={item.label} className="p-4 rounded-xl bg-[#0B0F14] border border-slate-800 text-center">
              <p className="text-xs text-slate-400 uppercase tracking-wider">{item.label}</p>
              <p className="text-2xl font-bold text-white mt-1">{item.val}</p>
            </div>
          ))}
        </div>

        <div className="h-32 flex items-end gap-2 px-2">
          {[40, 70, 45, 90, 65, 85, 100].map((h, i) => (
            <div key={i} className="flex-1 bg-[#10B981]/20 rounded-t-sm relative group hover:bg-[#10B981]/40 transition-colors" style={{ height: `${h}%` }}>
               <div className="absolute bottom-0 w-full bg-[#10B981] rounded-t-sm" style={{ height: '4px' }} />
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs text-slate-500 mt-2 font-mono px-2">
          <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
        </div>
      </section>

      {/* 8. HELP & SUPPORT */}
      <section className="rounded-2xl bg-[#131920] border border-slate-800 p-8">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-white">We're here to help.</h2>
          <p className="text-sm text-slate-400 mt-1">Facing an issue? Let us know and we'll help you out.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-5 rounded-2xl bg-[#0B0F14] border border-slate-800">
            <MessageSquare size={20} className="text-[#10B981] mb-3" />
            <h3 className="text-sm font-bold text-white mb-2">Report an Issue</h3>
            <p className="text-xs text-slate-400 mb-4">Bugs, technical problems, or feature requests.</p>
            <Link to="/help" className="w-full flex items-center justify-center py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-colors">Submit Report</Link>
          </div>

          <div className="p-5 rounded-2xl bg-[#0B0F14] border border-slate-800">
            <LifeBuoy size={20} className="text-cyan-400 mb-3" />
            <h3 className="text-sm font-bold text-white mb-2">Contact Support</h3>
            <p className="text-xs text-slate-400 mb-4">Direct email support for critical issues.</p>
            <a href="mailto:support@stegavault.io" className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-colors"><Send size={12} /> Email Support</a>
          </div>

          <div className="p-5 rounded-2xl bg-[#0B0F14] border border-slate-800">
            <FileText size={20} className="text-purple-400 mb-3" />
            <h3 className="text-sm font-bold text-white mb-2">Help Center & FAQs</h3>
            <p className="text-xs text-slate-400 mb-4">Guides, usage instructions, and troubleshooting.</p>
            <Link to="/help" className="w-full flex items-center justify-center py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-colors">Open Knowledge Base</Link>
          </div>
        </div>
      </section>

    </div>
  )
}