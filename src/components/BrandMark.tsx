import React, { useState } from 'react';

export function PeerBridgeLogo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const boxClass = size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const iconClass = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  return (
    <span
      className={`${boxClass} rounded-DEFAULT bg-gradient-to-br from-royal-blue to-soft-violet flex items-center justify-center shadow-sm shrink-0`}
      aria-hidden="true"
    >
      <svg
        className={`${iconClass} text-on-primary`}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M9 17H7A5 5 0 0 1 7 7h2" />
        <path d="M15 7h2a5 5 0 1 1 0 10h-2" />
        <line x1="8" y1="12" x2="16" y2="12" />
      </svg>
    </span>
  );
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackName,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackName?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    const initials = (fallbackName || alt || 'PB')
      .split(' ')
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join('')
      .toUpperCase();

    return (
      <div
        role="img"
        aria-label={alt}
        className={`${className} bg-gradient-to-br from-primary-90 via-primary-95 to-tertiary-95 text-primary font-label font-semibold flex items-center justify-center select-none`}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function MaterialIcon({
  name,
  className = 'text-[20px]',
  ariaHidden = true,
  ariaLabel,
}: {
  name: string;
  className?: string;
  ariaHidden?: boolean;
  ariaLabel?: string;
}) {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      aria-hidden={ariaHidden}
      aria-label={ariaLabel}
    >
      {name}
    </span>
  );
}
