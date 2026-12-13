import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BrandLogoMarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoMarkProps['size']>, string> = {
  sm: 'h-8 w-8 rounded-lg',
  md: 'h-9 w-9 rounded-lg',
  lg: 'h-11 w-11 rounded-xl',
};

/**
 * Eirady geometric architectural emblem:
 * Deep Nile spruce (#0F2D27) field, warm alabaster gabled roofline,
 * three rising luminous emerald financial ledger bars, and integrated doorway arch.
 */
export function BrandLogoMark({
  size = 'md',
  className,
}: BrandLogoMarkProps) {
  return (
    <div
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden bg-[#0F2D27] ring-1 ring-emerald-400/40 shadow-[0_4px_14px_-3px_rgba(16,185,129,0.35),inset_0_1px_0_0_rgba(255,255,255,0.18)]',
        SIZE_CLASSES[size],
        className,
      )}
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className="h-full w-full"
        aria-hidden="true"
      >
        <rect width="64" height="64" fill="#0F2D27" />
        <path
          d="M12.5 24.5L32 12.5L51.5 24.5V28.6L32 16.6L12.5 28.6V24.5Z"
          fill="#F4F7F6"
        />
        <rect x="15.5" y="38" width="9.2" height="13.5" rx="1" fill="#10B981" />
        <rect x="27.4" y="33.5" width="9.2" height="18" rx="1" fill="#10B981" />
        <rect x="39.3" y="29" width="9.2" height="22.5" rx="1" fill="#10B981" />
        <path
          d="M29.7 51.5V46.6C29.7 45.3 30.73 44.3 32 44.3C33.27 44.3 34.3 45.3 34.3 46.6V51.5H29.7Z"
          fill="#0F2D27"
          stroke="#34D399"
          strokeWidth="0.9"
        />
      </svg>
    </div>
  );
}
