import React from 'react';
import schoolLogo from '../../assets/school-logo.png';

interface JuliTolaLogoProps {
  className?: string;
  size?: number;
}

export const JuliTolaLogo: React.FC<JuliTolaLogoProps> = ({ className = '', size = 40 }) => {
  return (
    <img
      src="/src/assets/school-logo.png"
      onError={(e) => {
        e.currentTarget.src = schoolLogo;
      }}
      alt="Julitola International Schools Official Logo Crest"
      width={size}
      height={size}
      style={{ width: `${size}px`, height: `${size}px` }}
      className={`shrink-0 object-contain ${className}`}
    />
  );
};

export default JuliTolaLogo;
