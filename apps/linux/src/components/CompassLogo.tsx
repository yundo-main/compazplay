import React from 'react';
import compazIcon from '../assets/compaz-icon.png';

interface CompassLogoProps {
  className?: string;
}

export const CompassLogo: React.FC<CompassLogoProps> = ({ className = 'h-8 w-8' }) => {
  return (
    <span
      className={`${className} relative inline-flex shrink-0 overflow-hidden rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] shadow-sm`}
    >
      <img
        src={compazIcon}
        alt="compazplay 나침반 엠블럼"
        className="h-full w-full scale-[1.08] object-cover"
      />
    </span>
  );
};
