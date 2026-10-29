"use client";

import Link from "next/link";
import Logo from "@/app/components/Logo";

export default function SuccessPage() {
  return (
    <main className="min-h-screen bg-[#09090b] bg-[linear-gradient(to_right,#333_1px,transparent_1px),linear-gradient(to_bottom,#333_1px,transparent_1px)] bg-[size:32px_32px] text-white p-4 md:p-8 font-sans selection:bg-green-400 selection:text-black flex flex-col justify-between">
      <div className="max-w-4xl mx-auto w-full space-y-12">
        
        {/* Header Section */}
        <header className="relative flex justify-between items-end pt-6 pb-8 border-b-4 border-white">
          <Logo />
          <div className="bg-black border-2 border-green-400 px-4 py-2 shadow-[4px_4px_0px_#4ade80]">
            <p className="font-mono text-green-400 text-xs md:text-sm font-bold uppercase tracking-widest">
              &gt; TRANSACTION_VERIFIED_
            </p>
          </div>
        </header>

        {/* Confirmation Card */}
        <div className="bg-black border-4 border-green-400 shadow-[16px_16px_0px_#4ade80] p-8 md:p-12 relative text-center">
          <div className="absolute top-0 right-0 bg-green-400 text-black px-3 py-1 font-mono font-bold text-sm uppercase border-b-4 border-l-4 border-black">
            SYS.CONFIRM
          </div>

          <div className="w-16 h-16 bg-green-400 text-black border-4 border-black mx-auto mb-6 flex items-center justify-center font-black text-3xl shadow-[4px_4px_0px_#ffffff]">
            ✓
          </div>

          <h1 className="text-4xl md:text-6xl font-black uppercase text-white mb-6">
            Contribution Received!
          </h1>

          <p className="text-lg md:text-xl text-gray-300 font-medium max-w-2xl mx-auto mb-10 leading-relaxed">
            Thank you for directly backing open-source infrastructure in the Rio Grande Valley. 
            Your funding helps manufacture and deploy solar-powered hardware nodes directly into flood-prone sectors.
          </p>

          <Link
            href="/"
            className="group relative inline-flex items-center justify-center px-10 py-5 font-black uppercase tracking-widest text-black bg-yellow-400 border-4 border-white transition-all shadow-[8px_8px_0px_#ffffff] hover:translate-x-1 hover:translate-y-1 hover:shadow-[2px_2px_0px_#ffffff] text-xl"
          >
            Return to Telemetry Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}