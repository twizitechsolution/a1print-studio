import React from 'react';

interface A1PrintLogoProps {
  /** 'dark' for light backgrounds (white header, cards); 'light' for dark purple/indigo backgrounds (footer, dark admin) */
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  layout?: 'full' | 'compact' | 'icon';
  subtitle?: string;
  className?: string;
}

/**
 * Official A1 Print brand logo combining our folded-paper geometric A1 emblem
 * with a clean, balanced wordmark.
 */
export const A1PrintLogo: React.FC<A1PrintLogoProps> = ({
  variant = 'dark',
  size = 'md',
  layout = 'full',
  subtitle = 'Print & Gifting',
  className = '',
}) => {
  const isLight = variant === 'light';

  const markBoxSizes = {
    sm: 'w-9 h-9',
    md: 'w-11 h-11',
    lg: 'w-14 h-14',
  };

  const titleSizes = {
    sm: 'text-[19px]',
    md: 'text-[24px]',
    lg: 'text-[30px]',
  };

  const subtitleSizes = {
    sm: 'text-[8.5px]',
    md: 'text-[9.5px]',
    lg: 'text-[10.5px]',
  };

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div
        className={`${markBoxSizes[size]} shrink-0 flex items-center justify-center ${
          isLight ? 'bg-white rounded-xl p-1.5 shadow-sm' : ''
        }`}
      >
        <img
          src="/a1-print-mark.png"
          alt="A1 Print Logo"
          className="w-full h-full object-contain"
        />
      </div>

      {layout !== 'icon' && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-playfair font-extrabold tracking-tight leading-none ${titleSizes[size]}`}
          >
            <span className="text-[#F82BA9]">A1</span>
            <span className={isLight ? 'text-white' : 'text-[#160E4B]'}> Print</span>
          </span>

          {layout === 'full' && (
            <div className="flex items-center gap-1.5 mt-1">
              <span
                className={`h-[1px] w-3 ${isLight ? 'bg-pink-300/60' : 'bg-[#F82BA9]/60'}`}
              />
              <span
                className={`${subtitleSizes[size]} font-jost font-semibold uppercase tracking-[0.18em] ${
                  isLight ? 'text-pink-100/90' : 'text-[#3C187B]'
                }`}
              >
                {subtitle}
              </span>
              <span
                className={`h-[1px] w-3 ${isLight ? 'bg-pink-300/60' : 'bg-[#F82BA9]/60'}`}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
