import React from 'react';

/** Perfil de Manhattan simplificado: Empire State, Chrysler y One World Trade entre edificios. */
const FAR = 'M0 400V250h60v-40h50v70h40v-110h54v80h46v-50h60v90h36V170h48v90h60v-60h44v-60h50v120h60v-90h40v60h56v-120h44v150h62v-70h50v-50h46v110h60V150h52v110h48v-60h60v90h44v-130h50v100h60v-50h54v80h50v-110h46v130h60v-60h56v400z';
const NEAR = 'M0 400V310h70v-50h56v80h40V230h70v90h44v-60h30v-70h14v-34h12v-46h8V60h5v50h8v46h12v34h14v70h30v80h60v-80h64v60h50V200h16l10-50 12-40 8-60 8 60 12 40 10 50h16v110h70v-60h60v80h50v-100h70v70h60v-40h50v-70l18-150 14-50h4V10h4v30h4l14 50 18 150v90h60v-80h66v60h54v-100h60v110h70v-60h64v90h50v-70h60v170z';

export const Skyline: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 1900 400" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
    <defs>
      <pattern id="ventanas" width="18" height="24" patternUnits="userSpaceOnUse">
        <rect width="18" height="24" fill="#011657" />
        <rect x="4" y="6" width="3" height="5" fill="#f39a0b" opacity=".75" />
        <rect x="12" y="15" width="3" height="5" fill="#f6dbaf" opacity=".3" />
      </pattern>
    </defs>
    <path d={FAR} fill="#02207a" opacity=".55" />
    <path d={NEAR} fill="url(#ventanas)" />
  </svg>
);
