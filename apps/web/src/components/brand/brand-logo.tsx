import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BrandLogoMarkProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'badge' | 'mark';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoMarkProps['size']>, string> = {
  sm: 'h-8 w-8 rounded-lg',
  md: 'h-9 w-9 rounded-lg',
  lg: 'h-11 w-11 rounded-xl',
};

/**
 * Eirady geometric architectural emblem:
 * Deep Nile Spruce (#0F2D27) field with subtle top-left luminance,
 * precision warm alabaster gabled roofline, and three ascending
 * luminous emerald financial ledger bars.
 */
export function BrandLogoMark({
  size = 'md',
  variant = 'badge',
  className,
}: BrandLogoMarkProps) {
  const uid = React.useId().replace(/:/g, '');
  const isBadge = variant === 'badge';

  return (
    <div
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden',
        isBadge &&
          'bg-[#0F2D27] ring-1 ring-emerald-400/35 shadow-[0_4px_14px_-3px_rgba(16,185,129,0.35),inset_0_1px_0_0_rgba(255,255,255,0.18)]',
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
        <defs>
          {isBadge ? (
            <>
              <linearGradient
                id={`${uid}-bg`}
                x1="8"
                y1="4"
                x2="56"
                y2="60"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#154238" />
                <stop offset="52%" stopColor="#0F2D27" />
                <stop offset="100%" stopColor="#091E1A" />
              </linearGradient>
              <radialGradient
                id={`${uid}-glow`}
                cx="32"
                cy="14"
                r="36"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#34D399" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
              </radialGradient>
            </>
          ) : null}
          <linearGradient
            id={`${uid}-roof`}
            x1="32"
            y1="11"
            x2="32"
            y2="27"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#DCEAE5" />
          </linearGradient>
          <linearGradient
            id={`${uid}-bar1`}
            x1="19"
            y1="40.5"
            x2="19"
            y2="52"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
          <linearGradient
            id={`${uid}-bar2`}
            x1="32"
            y1="35"
            x2="32"
            y2="52"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#0D9F6E" />
          </linearGradient>
          <linearGradient
            id={`${uid}-bar3`}
            x1="45"
            y1="29.5"
            x2="45"
            y2="52"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
        </defs>

        {isBadge ? (
          <>
            <rect width="64" height="64" fill={`url(#${uid}-bg)`} />
            <rect width="64" height="64" fill={`url(#${uid}-glow)`} />
          </>
        ) : null}

        <path
          d="M12 25.5L32 13L52 25.5"
          stroke={`url(#${uid}-roof)`}
          strokeWidth="4.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect
          x="14.5"
          y="40.5"
          width="9"
          height="11.5"
          rx="2.5"
          fill={`url(#${uid}-bar1)`}
        />
        <rect
          x="27.5"
          y="35"
          width="9"
          height="17"
          rx="2.5"
          fill={`url(#${uid}-bar2)`}
        />
        <rect
          x="40.5"
          y="29.5"
          width="9"
          height="22.5"
          rx="2.5"
          fill={`url(#${uid}-bar3)`}
        />
      </svg>
    </div>
  );
}
