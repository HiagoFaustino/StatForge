import { useState } from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'h-7 w-7 rounded-[8px]',
  md: 'h-9 w-9 rounded-[10px]',
  lg: 'h-14 w-14 rounded-[16px]',
};

export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  const [src, setSrc] = useState('/icons/statforge-logo.png');

  return (
    <img
      src={src}
      alt="StatForge"
      data-testid="brand-logo"
      onError={() => {
        if (src !== '/icons/icon.svg') {
          setSrc('/icons/icon.svg');
        }
      }}
      className={`${SIZE_CLASSES[size]} shrink-0 border border-sf-inteligencia/30 bg-sf-void object-cover ${className}`}
    />
  );
}
