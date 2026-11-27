import { useEffect } from 'react';
import { DIFFICULTY_CONFIGS } from '../game/houseLayout';
import type { Difficulty } from '../game/types';

interface TitleScreenProps {
  difficulty: Difficulty;
  bestTimeSeconds: number | null;
  onSelectDifficulty: (d: Difficulty) => void;
  onStart: () => void;
}

export function TitleScreen({
  difficulty,
  bestTimeSeconds,
  onSelectDifficulty,
  onStart,
}: TitleScreenProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStart]);

  const difficulties: Difficulty[] = ['easy', 'normal', 'hard', 'nightmare'];

  return (
    <div
      className="fixed inset-0 z-20 overflow-y-auto pointer-events-auto"
      style={{
        background:
          'radial-gradient(circle at 60% 45%, rgba(8,10,14,0.18) 0%, rgba(8,10,14,0.72) 70%, rgba(6,7,10,0.92) 100%)',
      }}
    >
      <div className="min-h-full flex flex-col justify-between gap-4 p-4 sm:p-6 md:p-10 max-w-6xl mx-auto">
        {/* Top Safe Space: Best Time Badge if achieved */}
        <div className="flex justify-between items-start shrink-0">
          <div>
            {bestTimeSeconds !== null && (
              <div
                className="px-3 py-1 rounded border text-xs font-bold tabular-nums tracking-wide"
                style={{
                  backgroundColor: 'rgba(20, 15, 12, 0.82)',
                  borderColor: 'rgba(212, 162, 76, 0.45)',
                  color: '#e5c17b',
                }}
              >
                أفضل زمن هروب: {bestTimeSeconds} ثانية
              </div>
            )}
          </div>
        </div>

        {/* Main Focal Cluster (adapts smoothly to short landscape & tall portrait) */}
        <div className="w-full max-w-lg self-start md:mr-6 my-auto">
          <div className="mb-3 sm:mb-5">
            <svg
              viewBox="0 0 380 128"
              className="w-60 sm:w-72 md:w-96 max-w-full h-auto drop-shadow-[0_6px_18px_rgba(0,0,0,0.9)]"
              role="img"
              aria-label="بيت الجدة"
            >
              <path
                d="M28 54 L64 20 L100 54"
                fill="none"
                stroke="#8c2626"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect
                x="44"
                y="52"
                width="40"
                height="44"
                fill="#191310"
                stroke="#c9a567"
                strokeWidth="2"
              />
              <circle cx="64" cy="68" r="5" fill="#b91c1c" />
              <path d="M61 72 L59 86 H69 L67 72 Z" fill="#b91c1c" />
              <path
                d="M118 32 L118 98"
                stroke="#5c4935"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <text
                x="252"
                y="66"
                textAnchor="middle"
                fill="#efe4d2"
                stroke="#120907"
                strokeWidth="5"
                paintOrder="stroke fill"
                fontFamily="Amiri, Cairo, serif"
                fontWeight="700"
                fontSize="52"
              >
                بيت الجدة
              </text>
              <text
                x="252"
                y="98"
                textAnchor="middle"
                fill="#c9a567"
                fontFamily="Cairo, sans-serif"
                fontWeight="700"
                fontSize="14.5"
              >
                ٣ طوابق · مهام سرية · خمسة أيام للهروب
              </text>
            </svg>
          </div>

          <div className="flex flex-wrap items-end gap-3 sm:gap-5">
            {/* Difficulty Selector */}
            <div>
              <div className="text-[11px] sm:text-xs font-bold text-[#bfb29b] mb-1.5">
                مستوى الصعوبة
              </div>
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {difficulties.map((d) => {
                  const active = difficulty === d;
                  const isNightmare = d === 'nightmare';
                  return (
                    <button
                      key={d}
                      type="button"
                      data-testid={`diff-${d}`}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSelectDifficulty(d);
                      }}
                      className="px-3 sm:px-4 py-1.5 sm:py-2 rounded border text-xs sm:text-sm font-bold transition-colors duration-150 cursor-pointer"
                      style={{
                        backgroundColor: active
                          ? isNightmare
                            ? 'rgba(102, 16, 48, 0.96)'
                            : 'rgba(138, 28, 28, 0.92)'
                          : 'rgba(20, 16, 14, 0.85)',
                        borderColor: active
                          ? isNightmare
                            ? '#f43f5e'
                            : '#d97757'
                          : isNightmare
                            ? 'rgba(190, 18, 60, 0.45)'
                            : 'rgba(130, 108, 86, 0.35)',
                        color: active ? '#fff5eb' : isNightmare ? '#fda4af' : '#cfc3ae',
                      }}
                    >
                      {DIFFICULTY_CONFIGS[d].labelAr}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary Start CTA */}
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStart();
              }}
              className="px-7 sm:px-8 py-2.5 sm:py-3.5 rounded border text-base sm:text-lg font-extrabold tracking-wide transition-transform duration-150 active:scale-95 cursor-pointer shadow-[0_8px_24px_rgba(0,0,0,0.75)]"
              style={{
                backgroundColor: '#8a1c1c',
                borderColor: '#d4a24c',
                color: '#fdf6ea',
              }}
            >
              ابدأ الهروب
            </button>
          </div>
        </div>

        {/* Bottom Safe Margin: Single flat borderless control-hint line */}
        <div className="text-center text-[11px] sm:text-xs md:text-sm font-semibold text-[#c7baa3] shrink-0">
          اسحب الشاشة للنظر · استكشف القبو السفلي والطابقين · وأنجز المهام السرية للهروب
        </div>
      </div>
    </div>
  );
}
