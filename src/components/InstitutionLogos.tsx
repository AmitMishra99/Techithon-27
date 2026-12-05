import { useState } from 'react';
import techithonLogoImg from '../assets/images/techithon_27_logo_1796498153405.jpg';

interface CircleLogoProps {
  className?: string;
}

interface TechithonLogoProps extends CircleLogoProps {
  shape?: 'square' | 'circle';
}

export const LOGO_PATHS = {
  atharvaCollege: '/assets/aistudio/image_8d3da17c.png',
  naacAPlus: '/assets/aistudio/image_3f9524a4.png',
  atharva25Years: '/assets/aistudio/image_6993e956.png',
  atharvaUniversity: '/assets/aistudio/image_3293ddb9.png',
  mumbaiUniversity: '/assets/aistudio/image_96f50ec4.png',
} as const;

export function TechithonLogo({ className = 'w-12 h-12', shape = 'square' }: TechithonLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const radiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-lg';

  return (
    <div
      className={`relative ${radiusClass} bg-[#0C0E15] border border-primary/45 overflow-hidden flex items-center justify-center shrink-0 ${className}`}
    >
      {!imgFailed ? (
        <img
          src={techithonLogoImg}
          alt="Techithon '27 official logo"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover scale-110"
        />
      ) : (
        <span className="font-display font-extrabold text-sm text-primary tracking-tight">
          T27
        </span>
      )}
    </div>
  );
}

export function AtharvaCollegeLogo({ className = 'w-14 h-14' }: CircleLogoProps) {
  return (
    <div
      className={`relative rounded-full bg-[#f4f4f4] border border-outline-variant/70 overflow-hidden flex items-center justify-center p-2 shrink-0 ${className}`}
    >
      <img
        src={LOGO_PATHS.atharvaCollege}
        alt="Atharva College of Engineering"
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain"
      />
    </div>
  );
}

export function NaacBadgeLogo({ className = 'w-14 h-14' }: CircleLogoProps) {
  return (
    <div
      className={`relative rounded-full bg-[#f4f4f4] border border-outline-variant/70 overflow-hidden shrink-0 ${className}`}
    >
      <img
        src={LOGO_PATHS.naacAPlus}
        alt="NAAC Accredited Grade A+"
        referrerPolicy="no-referrer"
        className="absolute max-w-none w-[124%] h-auto left-[58.5%] top-[47%] -translate-x-1/2 -translate-y-1/2"
      />
    </div>
  );
}

export function Atharva25YearsLogo({ className = 'w-14 h-14' }: CircleLogoProps) {
  return (
    <div
      className={`relative rounded-full bg-[#f4f4f4] border border-outline-variant/70 overflow-hidden flex items-center justify-center p-2 shrink-0 ${className}`}
    >
      <img
        src={LOGO_PATHS.atharva25Years}
        alt="Atharva 25 Years of Futuristic Technology in Education"
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain"
      />
    </div>
  );
}

export function AtharvaUniversityLogo({ className = 'w-14 h-14' }: CircleLogoProps) {
  return (
    <div
      className={`relative rounded-full bg-white border border-outline-variant/70 overflow-hidden flex items-center justify-center p-1.5 shrink-0 ${className}`}
    >
      <img
        src={LOGO_PATHS.atharvaUniversity}
        alt="Atharva University Mumbai"
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain"
      />
    </div>
  );
}

export function MumbaiUniversityLogo({ className = 'w-14 h-14' }: CircleLogoProps) {
  return (
    <div
      className={`relative rounded-full bg-white border border-outline-variant/70 overflow-hidden flex items-center justify-center p-2 shrink-0 ${className}`}
    >
      <img
        src={LOGO_PATHS.mumbaiUniversity}
        alt="University of Mumbai"
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain"
      />
    </div>
  );
}
