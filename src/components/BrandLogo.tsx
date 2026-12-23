interface BrandLogoProps {
  collapsed?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({ collapsed = false, size = 'md' }: BrandLogoProps) {
  const iconDim = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';

  return (
    <div className="flex items-center gap-3 min-w-0">
      <div
        className={`${iconDim} shrink-0 rounded-lg bg-[#064E3B] dark:bg-[#059669] flex items-center justify-center shadow-sm ring-1 ring-emerald-500/20`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 36 36" fill="none" className="w-6 h-6">
          {/* Outer turbo housing ring */}
          <circle cx="18" cy="18" r="13.5" stroke="#D1FAE5" strokeWidth="1.75" strokeOpacity="0.45" />
          {/* Variable geometry guide vanes */}
          <path
            d="M18 6.5L21 13.5M29.5 18L22.5 21M18 29.5L15 22.5M6.5 18L13.5 15"
            stroke="#10B981"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M26.1 9.9L21.5 14.5M26.1 26.1L21.5 21.5M9.9 26.1L14.5 21.5M9.9 9.9L14.5 14.5"
            stroke="#D1FAE5"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeOpacity="0.85"
          />
          {/* Rotor hub */}
          <circle cx="18" cy="18" r="4.2" fill="#FFFFFF" />
          <circle cx="18" cy="18" r="1.8" fill="#064E3B" />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <span className="block text-[15px] font-bold tracking-tight text-[#0F172A] dark:text-white whitespace-nowrap truncate">
            VGT ANALYTICS <span className="text-[#059669] dark:text-[#10B981]">PRO</span>
          </span>
        </div>
      )}
    </div>
  );
}
