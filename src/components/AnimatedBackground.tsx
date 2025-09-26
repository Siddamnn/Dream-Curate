'use client';

import React from 'react';

/**
 * AnimatedBackground component creates a flowing, dynamic background
 * with floating shapes and particles for the DreamCurate interface
 */
export const AnimatedBackground: React.FC = () => {
  return (
    <div className="animated-bg" aria-hidden="true">
      {/* Minimal floating shapes for subtle visual interest */}
      <div className="floating-shapes">
        <div className="shape" />
        <div className="shape" />
        <div className="shape" />
      </div>
    </div>
  );
};

export default AnimatedBackground;