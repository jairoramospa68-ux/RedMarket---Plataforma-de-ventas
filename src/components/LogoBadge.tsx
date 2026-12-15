import React, { useState } from 'react';
import { ShoppingCart } from 'lucide-react';

interface LogoBadgeProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const REDMARKET_LOGO_SRC = '/assets/aistudio/Logo_futurista_con_carrito_de_compras_red_market_1d32b750.png';

export const LogoBadge: React.FC<LogoBadgeProps> = ({ className = '', size = 'md' }) => {
  const [imgError, setImgError] = useState(false);

  if (size === 'sm') {
    return (
      <div
        className={`relative rounded-xl overflow-hidden border border-white/10 bg-[#050507] px-2 sm:px-2.5 py-1 flex items-center gap-2 sm:gap-2.5 select-none shadow-md shrink-0 ${className}`}
      >
        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg overflow-hidden bg-[#050507] shrink-0 flex items-center justify-center">
          {!imgError ? (
            <img
              src={REDMARKET_LOGO_SRC}
              alt="RedMarket"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-contain scale-[1.22]"
            />
          ) : (
            <ShoppingCart className="w-5 h-5 text-[#d64552]" />
          )}
        </div>

        <div className="leading-none whitespace-nowrap">
          <div className="text-sm sm:text-base font-black tracking-tight flex items-baseline">
            <span className="text-[#d64552]">RED</span>
            <span className="text-[#f1f3f6]">MARKET</span>
          </div>
          <div className="hidden sm:block text-[7px] tracking-[0.2em] text-[#8d95a6] font-bold uppercase mt-0.5">
            CONECTA · COMPRA · AHORRA
          </div>
        </div>
      </div>
    );
  }

  const cardSizeClasses = {
    md: 'w-56 sm:w-64 p-2',
    lg: 'w-64 sm:w-72 p-2.5',
  };

  return (
    <div
      className={`relative rounded-2xl overflow-hidden border border-white/10 bg-[#050507] shadow-[0_14px_40px_rgba(180,43,56,0.12)] flex items-center justify-center select-none ${cardSizeClasses[size]} ${className}`}
    >
      {!imgError ? (
        <img
          src={REDMARKET_LOGO_SRC}
          alt="RedMarket — Conecta · Compra · Ahorra"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full aspect-square object-contain scale-[1.06] rounded-xl"
        />
      ) : (
        <div className="py-6 px-4 text-center space-y-1">
          <ShoppingCart className="w-8 h-8 text-[#d64552] mx-auto" />
          <div className="text-2xl font-black tracking-tight">
            <span className="text-[#d64552]">RED</span>
            <span className="text-[#f1f3f6]">MARKET</span>
          </div>
          <div className="text-[9px] tracking-[0.22em] text-[#8d95a6] font-bold uppercase">
            CONECTA · COMPRA · AHORRA
          </div>
        </div>
      )}
    </div>
  );
};
