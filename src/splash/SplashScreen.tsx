'use client';

import React, { useState, useEffect } from 'react';
import { Dancing_Script, Quicksand } from 'next/font/google';
import { JYOTI_GREETINGS } from './greetings';

const romanticScript = Dancing_Script({
  subsets: ['latin'],
  weight: ['600', '700'],
});

const softSans = Quicksand({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
});

interface SplashScreenProps {
  onContinue: () => void;
}

const HEART_BALLOONS = [
  { left: '6%', size: 42, duration: '11s', delay: '0s', opacity: 0.75, color: '#fda4af' },
  { left: '14%', size: 28, duration: '14s', delay: '2s', opacity: 0.5, color: '#f9a8d4' },
  { left: '23%', size: 52, duration: '12.5s', delay: '0.8s', opacity: 0.85, color: '#fb7185' },
  { left: '34%', size: 32, duration: '15s', delay: '3.5s', opacity: 0.55, color: '#f472b6' },
  { left: '46%', size: 46, duration: '11.5s', delay: '1.2s', opacity: 0.8, color: '#fda4af' },
  { left: '57%', size: 30, duration: '13.5s', delay: '4.1s', opacity: 0.5, color: '#fbcfe8' },
  { left: '68%', size: 48, duration: '12s', delay: '0.4s', opacity: 0.85, color: '#fb7185' },
  { left: '79%', size: 34, duration: '14.5s', delay: '2.7s', opacity: 0.6, color: '#f9a8d4' },
  { left: '88%', size: 44, duration: '11.8s', delay: '1.6s', opacity: 0.75, color: '#fda4af' },
  { left: '94%', size: 26, duration: '13s', delay: '3.2s', opacity: 0.5, color: '#fbcfe8' },
];

const SPARKLES = [
  { top: '12%', left: '18%', delay: '0s', size: 'w-2 h-2' },
  { top: '22%', left: '78%', delay: '0.7s', size: 'w-2.5 h-2.5' },
  { top: '38%', left: '10%', delay: '1.4s', size: 'w-1.5 h-1.5' },
  { top: '45%', left: '88%', delay: '0.4s', size: 'w-2 h-2' },
  { top: '68%', left: '15%', delay: '1.1s', size: 'w-2.5 h-2.5' },
  { top: '76%', left: '82%', delay: '1.8s', size: 'w-2 h-2' },
  { top: '85%', left: '42%', delay: '0.9s', size: 'w-1.5 h-1.5' },
  { top: '16%', left: '52%', delay: '1.6s', size: 'w-2 h-2' },
];

export default function SplashScreen({ onContinue }: SplashScreenProps) {
  const [index, setIndex] = useState(0);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    setIndex(Math.floor(Math.random() * JYOTI_GREETINGS.length));
  }, []);

  const current = JYOTI_GREETINGS[index];

  const handleEnter = () => {
    setExiting(true);
    setTimeout(() => {
      onContinue();
    }, 350);
  };

  const nextGreeting = () => {
    setIndex((prev) => (prev + 1) % JYOTI_GREETINGS.length);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br ${current.gradient} p-6 overflow-hidden transition-all duration-500 ${
        exiting ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      <style jsx>{`
        @keyframes romanticFloat {
          0% {
            transform: translateY(15vh) translateX(0px) rotate(-4deg) scale(0.85);
            opacity: 0;
          }
          12% {
            opacity: var(--balloon-opacity, 0.8);
          }
          35% {
            transform: translateY(-25vh) translateX(22px) rotate(5deg) scale(0.95);
          }
          65% {
            transform: translateY(-68vh) translateX(-18px) rotate(-5deg) scale(1.03);
          }
          88% {
            opacity: var(--balloon-opacity, 0.8);
          }
          100% {
            transform: translateY(-120vh) translateX(12px) rotate(4deg) scale(1.08);
            opacity: 0;
          }
        }
        @keyframes twinkle {
          0%, 100% {
            opacity: 0.2;
            transform: scale(0.7);
          }
          50% {
            opacity: 0.95;
            transform: scale(1.3);
          }
        }
        @keyframes heartbeatGlow {
          0%, 100% {
            transform: scale(1);
            opacity: 0.35;
          }
          50% {
            transform: scale(1.08);
            opacity: 0.55;
          }
        }
        .animate-romantic-float {
          animation-name: romanticFloat;
          animation-timing-function: ease-in-out;
          animation-iteration-count: infinite;
        }
        .animate-twinkle {
          animation: twinkle 3s ease-in-out infinite;
        }
        .animate-heartbeat-glow {
          animation: heartbeatGlow 3.2s ease-in-out infinite;
        }
      `}</style>

      {/* Dreamy twinkling stardust */}
      <div className="absolute inset-0 pointer-events-none select-none">
        {SPARKLES.map((s, i) => (
          <span
            key={i}
            className={`absolute rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.9)] animate-twinkle ${s.size}`}
            style={{ top: s.top, left: s.left, animationDelay: s.delay }}
          />
        ))}
      </div>

      {/* Glowing SVG Heart Balloons with delicate strings */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
        {HEART_BALLOONS.map((b, i) => (
          <div
            key={i}
            className="absolute -bottom-24 animate-romantic-float"
            style={
              {
                left: b.left,
                animationDuration: b.duration,
                animationDelay: b.delay,
                '--balloon-opacity': b.opacity,
              } as React.CSSProperties
            }
          >
            <svg
              width={b.size}
              height={b.size * 1.8}
              viewBox="0 0 64 115"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="drop-shadow-[0_0_14px_rgba(255,255,255,0.45)]"
            >
              {/* Heart Balloon */}
              <path
                d="M32 56C32 56 6 39 6 20C6 11.2 13 4 21.5 4C26.7 4 30.2 6.8 32 10.2C33.8 6.8 37.3 4 42.5 4C51 4 58 11.2 58 20C58 39 32 56 32 56Z"
                fill={b.color}
              />
              {/* Glossy highlight */}
              <ellipse
                cx="20"
                cy="18"
                rx="4.5"
                ry="8"
                transform="rotate(-25 20 18)"
                fill="white"
                fillOpacity="0.45"
              />
              {/* Balloon knot */}
              <path d="M29 56L35 56L32 61Z" fill={b.color} />
              {/* Delicate curved string */}
              <path
                d="M32 61C34 74 28 84 33 96C36 104 31 110 32 114"
                stroke="white"
                strokeOpacity="0.65"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        ))}
      </div>

      {/* Soft pulsing romantic aura behind the card */}
      <div className="relative max-w-lg w-full">
        <div className="absolute -inset-4 rounded-[2.2rem] bg-white/20 blur-2xl animate-heartbeat-glow pointer-events-none" />

        <div className={`${softSans.className} relative bg-white/15 backdrop-blur-xl border border-white/30 rounded-3xl p-8 md:p-10 text-center text-white shadow-2xl`}>
          <span className="inline-block px-3.5 py-1 rounded-full text-xs font-semibold tracking-wider uppercase bg-white/20 border border-white/30 mb-5">
            {current.badge}
          </span>

          <h1 className={`${romanticScript.className} text-4xl md:text-5xl font-bold tracking-wide leading-tight drop-shadow-xs`}>
            {current.headline}
          </h1>

          <p className={`mt-4 text-base md:text-lg leading-relaxed ${current.accentColor}`}>
            {current.subtext}
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={handleEnter}
              className={`w-full sm:w-auto px-7 py-3 rounded-xl font-bold text-sm shadow-lg transition transform hover:scale-105 cursor-pointer ${current.buttonClass}`}
            >
              Start Practice 💖
            </button>

            <button
              onClick={nextGreeting}
              className="w-full sm:w-auto px-5 py-3 rounded-xl font-semibold text-sm bg-white/15 hover:bg-white/25 border border-white/30 text-white transition cursor-pointer"
            >
              Another Note ✨
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
