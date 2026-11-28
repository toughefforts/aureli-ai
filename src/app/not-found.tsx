import Link from 'next/link';
import { Sparkles, ArrowLeft, Home, Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#090D1C] text-[#F8F7FF] flex flex-col items-center justify-center p-6 text-center relative overflow-hidden">
      {/* Ambient Radial Lighting */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-gradient-to-tr from-[#783BFF]/20 via-[#A855F7]/10 to-transparent blur-[120px] rounded-full pointer-events-none" />

      <div className="relative z-10 max-w-md space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-[#783BFF]/20 border border-[#783BFF]/40 flex items-center justify-center mx-auto text-[#C4A3FF] shadow-glowPurple">
          <Sparkles size={28} />
        </div>

        <div className="space-y-2">
          <span className="text-6xl font-black font-mono text-[#783BFF]">404</span>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Page Not Found</h1>
          <p className="text-xs text-[#A6ADC5] leading-relaxed">
            The page or asset you requested does not exist or has been relocated within the Aureli AI workspace.
          </p>
        </div>

        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#783BFF] to-[#9250FF] hover:brightness-110 text-white text-xs font-bold flex items-center gap-2 shadow-glowPurple transition-all"
          >
            <Home size={14} />
            <span>Return Home</span>
          </Link>
          <Link
            href="/chat"
            className="px-5 py-2.5 rounded-xl bg-[#171E37] hover:bg-[#1C2548] border border-[#303858] text-white text-xs font-semibold flex items-center gap-2 transition-all"
          >
            <Compass size={14} />
            <span>Launch Chat</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
