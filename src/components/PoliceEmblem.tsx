import React from 'react';

export const PoliceEmblem: React.FC<{ className?: string }> = ({ className = 'w-11 h-11' }) => (
  <img
    src="/images/rtp-emblem.png"
    alt="ตราสำนักงานตำรวจแห่งชาติ"
    draggable={false}
    className={`object-contain select-none drop-shadow-md ${className}`}
  />
);
