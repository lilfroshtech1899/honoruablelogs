import React from 'react';

interface LogoProps {
  className?: string;
}

export default function Logo({ className = '' }: LogoProps) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="relative flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-gold-600 to-gold-500 text-xl font-bold text-white shadow-lg shadow-gold-600/20">
        H
        <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[9px] font-black text-white">
          L
        </span>
      </div>
      <div>
        <div className="font-sans text-lg font-extrabold tracking-tight text-gray-900">
          Honorable <span className="bg-gradient-to-r from-gold-600 to-gold-700 bg-clip-text text-transparent">Logs</span>
        </div>
        <div className="text-[10px] uppercase tracking-wider text-gray-500 font-medium">
          Secure Clearinghouse
        </div>
      </div>
    </div>
  );
}
