import React from "react";
import Link from "next/link";

export default function Logo(): React.JSX.Element {
  return (
    <Link href="/" className="flex items-center gap-4 group cursor-pointer select-none">
      {/* 3D Perspective Wrapper */}
      <div className="[perspective:1000px]">
        {/* Icon Badge - Spins 360 degrees on its Y-axis on hover */}
        <div className="relative w-14 h-14 bg-yellow-400 border-4 border-white shadow-[5px_5px_0px_#ec4899] transition-transform duration-700 ease-in-out [transform-style:preserve-3d] group-hover:[transform:rotateY(360deg)] flex items-center justify-center p-2 shrink-0">
          <svg
            viewBox="0 0 32 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full text-black"
          >
            {/* Stepped Ultrasonic Pulse Delta */}
            <path
              d="M2 4H8V10H14V16H18V10H24V4H30V10H24V16H18V22H14V16H8V10H2V4Z"
              fill="currentColor"
            />
            {/* Echo Wave Lines */}
            <rect x="6" y="24" width="20" height="3" fill="#06b6d4" stroke="#000" strokeWidth="1" />
            <rect x="10" y="28" width="12" height="2" fill="#ec4899" />
          </svg>

          {/* Tech Badge */}
          <span className="absolute -top-2 -right-2 bg-pink-500 text-black text-[9px] font-mono font-black px-1 border border-black uppercase transition-colors duration-300 group-hover:bg-cyan-400">
            IOT
          </span>
        </div>
      </div>

      {/* Animated Text Block */}
      <h1 className="text-5xl md:text-7xl font-black uppercase tracking-tighter text-white drop-shadow-[5px_5px_0px_#ec4899] transition-all duration-300 group-hover:-translate-y-1 group-hover:drop-shadow-[9px_9px_0px_#ec4899]">
        VALLEY<span className="text-yellow-400 transition-colors duration-300 group-hover:text-cyan-300">FLOW</span>
      </h1>
    </Link>
  );
}