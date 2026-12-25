import React from 'react';

interface Flake {
  left: string;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
  drift: number;
}

const FLAKES: Flake[] = [
  { left: '4%', size: 4, duration: 15, delay: -2, opacity: 0.65, drift: 18 },
  { left: '10%', size: 3, duration: 19, delay: -8, opacity: 0.45, drift: -14 },
  { left: '16%', size: 5, duration: 14, delay: -5, opacity: 0.7, drift: 22 },
  { left: '22%', size: 3, duration: 21, delay: -12, opacity: 0.4, drift: -16 },
  { left: '28%', size: 4, duration: 17, delay: -1, opacity: 0.55, drift: 14 },
  { left: '35%', size: 3, duration: 22, delay: -14, opacity: 0.45, drift: -20 },
  { left: '41%', size: 5, duration: 16, delay: -7, opacity: 0.65, drift: 16 },
  { left: '48%', size: 3, duration: 20, delay: -3, opacity: 0.4, drift: -12 },
  { left: '54%', size: 4, duration: 15, delay: -10, opacity: 0.6, drift: 20 },
  { left: '61%', size: 3, duration: 23, delay: -6, opacity: 0.45, drift: -18 },
  { left: '67%', size: 5, duration: 14, delay: -11, opacity: 0.7, drift: 15 },
  { left: '73%', size: 3, duration: 18, delay: -4, opacity: 0.45, drift: -14 },
  { left: '79%', size: 4, duration: 16, delay: -9, opacity: 0.6, drift: 18 },
  { left: '85%', size: 3, duration: 21, delay: -15, opacity: 0.4, drift: -16 },
  { left: '91%', size: 5, duration: 15, delay: -2, opacity: 0.65, drift: 12 },
  { left: '96%', size: 3, duration: 19, delay: -13, opacity: 0.5, drift: -18 },
];

export const WinterSnowfall: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="sofia-snow-layer absolute inset-0 pointer-events-none z-[5] overflow-hidden"
    >
      {FLAKES.map((flake, idx) => (
        <span
          key={idx}
          className="sofia-snowflake"
          style={
            {
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
              animationDuration: `${flake.duration}s`,
              animationDelay: `${flake.delay}s`,
              '--snow-drift': `${flake.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
