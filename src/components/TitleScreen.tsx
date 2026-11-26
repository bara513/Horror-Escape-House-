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

  const difficulties: Difficulty[] = ['easy', 'normal', 'hard'];

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10 pointer-events-none"
      style={{
        background:
          'radial-gradient(circle at 60% 45%, rgba(8,10,14,0.18) 0%, rgba(8,10,14,0.72) 70%, rgba(6,7,10,0.92) 100%)',
      }}
    >
      {/* Top Safe Space: Best Time Badge if achieved */}
      <div className="flex justify-between items-start">
        <div className="pointer-events-auto">
          {bestTimeSeconds !== null && (
            <div
              className="px-3.5 py-1.5 rounded border text-xs font-bold tabular-nums tracking-wide"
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

      {/* Main Asymmetric Focal Cluster over calm negative space */}
      <div className="max-w-lg self-start md:mr-8 my-auto pointer-events-auto">
        {/* Custom Inline SVG Horror Crest & Lockup */}
        <div className="mb-5">
          <svg
            viewBox="0 0 380 128"
            className="w-72 md:w-96 h-auto drop-shadow-[0_6px_18px_rgba(0,0,0,0.9)]"
            role="img"
            aria-label="بيت الجدة"
          >
            {/* Creepy key & house gable silhouette */}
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
            {/* Scratched divider */}
            <path
              d="M118 32 L118 98"
              stroke="#5c4935"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            {/* Arabic Horror Title */}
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
              fontSize="15"
              letterSpacing="1"
            >
              خمسة أيام للهروب · لا تُصدر ضجيجاً
            </text>
          </svg>
        </div>

        {/* Difficulty Selector */}
        <div className="mb-6">
          <div className="text-xs font-bold text-[#bfb29b] mb-2">
            مستوى الصعوبة
          </div>
          <div className="flex gap-2.5">
            {difficulties.map((d) => {
              const active = difficulty === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectDifficulty(d);
                  }}
                  className="px-4 py-2 rounded border text-sm font-bold transition-colors duration-150 cursor-pointer"
                  style={{
                    backgroundColor: active
                      ? 'rgba(138, 28, 28, 0.92)'
                      : 'rgba(20, 16, 14, 0.85)',
                    borderColor: active
                      ? '#d97757'
                      : 'rgba(130, 108, 86, 0.35)',
                    color: active ? '#fff5eb' : '#cfc3ae',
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
          className="px-8 py-3.5 rounded border text-lg font-extrabold tracking-wide transition-transform duration-150 active:scale-95 cursor-pointer shadow-[0_8px_24px_rgba(0,0,0,0.75)]"
          style={{
            backgroundColor: '#8a1c1c',
            borderColor: '#d4a24c',
            color: '#fdf6ea',
          }}
        >
          ابدأ الهروب
        </button>
      </div>

      {/* Bottom Safe Margin: Single flat borderless control-hint line */}
      <div className="text-center text-xs md:text-sm font-semibold text-[#c7baa3] tracking-wide">
        اسحب الشاشة للنظر · عصا التحكم أو الأسهم للحركة · اضغط تفاعل لفتح الأبواب والاختباء · انحناء لتخفيف الصوت
      </div>
    </div>
  );
}
