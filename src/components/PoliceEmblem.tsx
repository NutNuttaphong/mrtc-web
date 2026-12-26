import React from 'react';

export const PoliceEmblem: React.FC<{ className?: string }> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <path
      d="M32 4L54 12V30C54 44.5 44.8 54.6 32 60C19.2 54.6 10 44.5 10 30V12L32 4Z"
      fill="#7A1221"
      stroke="#C99A2E"
      strokeWidth="3"
    />
    <path
      d="M32 10L48 16V30C48 41.2 41.2 49.2 32 53.6C22.8 49.2 16 41.2 16 30V16L32 10Z"
      fill="#5A0C18"
      stroke="#E5C36A"
      strokeWidth="1.5"
    />
    {/* Radio Waves */}
    <path
      d="M23 26C25.4 23.6 28.5 22.3 32 22.3C35.5 22.3 38.6 23.6 41 26"
      stroke="#E5C36A"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M26.5 30.5C28 29 29.9 28.2 32 28.2C34.1 28.2 36 29 37.5 30.5"
      stroke="#E5C36A"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    {/* Antenna Tower */}
    <circle cx="32" cy="34.5" r="2.8" fill="#E5C36A" />
    <path d="M32 37.3L27.5 46H36.5L32 37.3Z" fill="#C99A2E" />
  </svg>
);
