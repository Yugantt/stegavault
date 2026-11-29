import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Image as ImageIcon, Music, Video, Globe, ChevronRight, Shield } from 'lucide-react'

const OPERATIONS = [
  { id: 'image', title: 'Image Hide', desc: 'Hide data in PNG, JPG, BMP', icon: ImageIcon, to: '/stego/image', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  { id: 'audio', title: 'Audio Hide', desc: 'Hide data in WAV, MP3', icon: Music, to: '/stego/audio', color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
  { id: 'video', title: 'Video Hide', desc: 'Hide data in MP4, AVI', icon: Video, to: '/stego/video', color: 'text-purple-400', bg: 'bg-purple-500/10' },
  { id: 'cross', title: 'Cross Media', desc: 'Hide Any to Any', icon: Globe, to: '/stego/cross', color: 'text-amber-400', bg: 'bg-amber-500/10' },
] as const

export default function HideHub() {
  const navigate = useNavigate()

  return (
    <div className="max-w-[1200px] mx-auto space-y-6 pb-20 selection:bg-emerald-500 selection:text-black">
      <div className="rounded-2xl bg-[#131920] border border-slate-800 p-6 md:p-8 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono uppercase tracking-wider">
              Hide Secret
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white">
            Choose Your <span className="text-[#10B981]">Operation.</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">Select the type of media you want to hide your secret inside.</p>
        </div>
        <Shield size={48} className="text-emerald-500/20 hidden md:block" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {OPERATIONS.map((op, i) => (
          <motion.button
            key={op.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            onClick={() => navigate(op.to)}
            className="group p-6 rounded-2xl bg-[#131920] border border-slate-800 hover:border-[#10B981]/50 transition-all duration-300 text-left relative overflow-hidden flex flex-col h-[180px]"
          >
            <div className={`w-12 h-12 rounded-xl ${op.bg} ${op.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
              <op.icon size={22} />
            </div>
            <h3 className="text-lg font-bold text-white mb-1">{op.title}</h3>
            <p className="text-xs text-slate-400">{op.desc}</p>
            <div className="mt-auto flex items-center text-xs font-bold text-[#10B981] opacity-0 group-hover:opacity-100 transition-opacity">
              Open Studio <ChevronRight size={14} className="ml-1" />
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  )
}