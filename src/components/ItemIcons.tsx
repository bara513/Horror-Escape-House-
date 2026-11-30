import type { ItemId, LockId } from '../game/types';

export function ItemSvgIcon({
  itemId,
  className = 'w-7 h-7',
}: {
  itemId: ItemId;
  className?: string;
}) {
  switch (itemId) {
    case 'hammer':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M4 20L13.5 10.5"
            stroke="#1a120b"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M4 20L13.5 10.5"
            stroke="#9c6638"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M11 6L15 2L21 8L18 11L15.5 8.5L13 11L11 6Z"
            fill="#b7c0c9"
            stroke="#14171c"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M14.5 4L18.5 8" stroke="#eef2f6" strokeWidth="1" strokeLinecap="round" />
        </svg>
      );
    case 'wire_cutters':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M5 19L10.5 12M19 19L13.5 12"
            stroke="#190808"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <path
            d="M5 19L10.5 12M19 19L13.5 12"
            stroke="#b91c1c"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M10.5 12L8.5 4L12 8.5L15.5 4L13.5 12Z"
            fill="#c2cbd4"
            stroke="#14171c"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="11.5" r="1.4" fill="#475569" stroke="#14171c" strokeWidth="0.9" />
        </svg>
      );
    case 'padlock_key':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle
            cx="7.5"
            cy="12"
            r="4.2"
            fill="#d9a441"
            stroke="#1c1406"
            strokeWidth="1.5"
          />
          <circle cx="7.5" cy="12" r="1.5" fill="#1c1406" />
          <path
            d="M11.5 12H21M17 12V15.5M20 12V14.5"
            stroke="#1c1406"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M11.5 12H21M17 12V15.5M20 12V14.5"
            stroke="#eab95a"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'master_key':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle
            cx="7"
            cy="12"
            r="4.6"
            fill="#f4c44e"
            stroke="#241604"
            strokeWidth="1.5"
          />
          <polygon points="7,9.7 8.8,12 7,14.3 5.2,12" fill="#b91c1c" />
          <path
            d="M11.5 12H22M16 12V16M19 12V15M21.5 12V16"
            stroke="#241604"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M11.5 12H22M16 12V16M19 12V15M21.5 12V16"
            stroke="#fde08d"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'fuse':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="3" y="8" width="4" height="8" rx="1" fill="#d9a441" stroke="#1c1406" strokeWidth="1.4" />
          <rect x="17" y="8" width="4" height="8" rx="1" fill="#d9a441" stroke="#1c1406" strokeWidth="1.4" />
          <rect x="7" y="8.5" width="10" height="7" fill="#e2dcd0" stroke="#1c1406" strokeWidth="1.3" />
          <rect x="10.2" y="8.5" width="3.6" height="7" fill="#fb923c" />
          <path d="M12 10L10.5 12.2H13L11.5 14.5" stroke="#fff7ed" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'crowbar':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M4 19L15 8C16.5 6.5 18.8 6.8 19.5 8.5"
            stroke="#14171c"
            strokeWidth="4.4"
            strokeLinecap="round"
          />
          <path
            d="M4 19L15 8C16.5 6.5 18.8 6.8 19.5 8.5"
            stroke="#64748b"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path d="M7.5 15.5L11.5 11.5" stroke="#b91c1c" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'clock_cog':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="5.5" fill="#d9a441" stroke="#1c1406" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="2" fill="#1c1406" />
          <path
            d="M12 3V5.5M12 18.5V21M3 12H5.5M18.5 12H21M5.6 5.6L7.4 7.4M16.6 16.6L18.4 18.4M18.4 5.6L16.6 7.4M7.4 16.6L5.6 18.4"
            stroke="#f4c44e"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'stun_bow':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M4 12H20" stroke="#7c4f2b" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M13 4C16.5 7 16.5 17 13 20" stroke="#b7c0c9" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M13 4L8 12L13 20" stroke="#e2e8f0" strokeWidth="1" />
          <path d="M11 12H21" stroke="#22c55e" strokeWidth="1.8" strokeLinecap="round" />
          <polygon points="21,12 18,10.3 18,13.7" fill="#4ade80" />
        </svg>
      );
    case 'steam_valve':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="7" fill="none" stroke="#dc2626" strokeWidth="3" />
          <circle cx="12" cy="12" r="2.2" fill="#d9a441" stroke="#1c1406" strokeWidth="1" />
          <path d="M12 5V19M5.9 8.5L18.1 15.5M18.1 8.5L5.9 15.5" stroke="#ef4444" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'chemical_acid':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M10 4H14V7.5L18.5 16.5C19 17.6 18.2 19 17 19H7C5.8 19 5 17.6 5.5 16.5L10 7.5V4Z"
            fill="#16a34a"
            stroke="#052e16"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M9 4H15" stroke="#9c6638" strokeWidth="2" strokeLinecap="round" />
          <circle cx="10.5" cy="14" r="1.1" fill="#bbf7d0" />
          <circle cx="14" cy="15.5" r="0.9" fill="#bbf7d0" />
        </svg>
      );
    case 'decoy_vase':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M9 4H15L14 7.5C16.5 9.5 17.5 12.5 16.5 16C15.8 18.4 14.3 20 12 20C9.7 20 8.2 18.4 7.5 16C6.5 12.5 7.5 9.5 10 7.5L9 4Z"
            fill="#3b6e6c"
            stroke="#0e1c1b"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M9.5 4H14.5" stroke="#d9a441" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'car_battery':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="3" y="7" width="18" height="13" rx="2" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
          <rect x="6" y="4.5" width="3.5" height="2.5" rx="0.6" fill="#ef4444" />
          <rect x="14.5" y="4.5" width="3.5" height="2.5" rx="0.6" fill="#60a5fa" />
          <path d="M12.5 10L10 14H12.5L11.5 17.5L14.5 13H12L12.5 10Z" fill="#facc15" />
        </svg>
      );
    case 'car_fuel':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M7 6H15L18 9V19C18 19.6 17.6 20 17 20H7C6.4 20 6 19.6 6 19V7C6 6.4 6.4 6 7 6Z"
            fill="#b91c1c"
            stroke="#1f0808"
            strokeWidth="1.5"
          />
          <path d="M15 6L17.5 3.5" stroke="#eab308" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="8.5" y="8" width="4.5" height="2.2" rx="1" fill="#1f0808" />
          <path d="M8.5 13L15.5 17M15.5 13L8.5 17" stroke="#fca5a5" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'car_key':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="3.5" y="9" width="7" height="6" rx="2" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.4" />
          <circle cx="6.2" cy="12" r="1.1" fill="#60a5fa" />
          <path d="M10.5 12H21M16.5 12V15M19.5 12V15" stroke="#e2e8f0" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'cursed_idol':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M8 20L9 11L7 8L12 3.5L17 8L15 11L16 20H8Z"
            fill="#1f1624"
            stroke="#c084fc"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <polygon points="12,6.5 14,9.5 12,12.5 10,9.5" fill="#dc2626" />
          <circle cx="12" cy="9.5" r="1" fill="#fecaca" />
          <path d="M7 20H17" stroke="#d4a24c" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}

export function LockSocketIcon({
  lockId,
  locked,
}: {
  lockId: LockId;
  locked: boolean;
}) {
  const accent = !locked
    ? '#4ade80'
    : lockId === 'plank'
      ? '#c0844d'
      : lockId === 'wire'
        ? '#ef4444'
        : lockId === 'padlock'
          ? '#eab308'
          : '#f59e0b';

  const label =
    lockId === 'plank'
      ? 'اللوح'
      : lockId === 'wire'
        ? 'الكهرباء'
        : lockId === 'padlock'
          ? 'النحاسي'
          : 'الرئيسي';

  return (
    <div
      className="flex flex-col items-center gap-0.5 px-1.5 py-1 rounded border transition-colors duration-150"
      style={{
        backgroundColor: locked ? 'rgba(20, 16, 14, 0.85)' : 'rgba(18, 42, 26, 0.85)',
        borderColor: locked ? 'rgba(130, 108, 86, 0.4)' : 'rgba(74, 222, 128, 0.55)',
      }}
      title={label}
    >
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" aria-hidden="true">
        {lockId === 'plank' && (
          <g>
            <rect
              x="2.5"
              y="8.5"
              width="19"
              height="7"
              rx="1"
              fill={locked ? accent : '#374151'}
              stroke="#111"
              strokeWidth="1.4"
            />
            <circle cx="5.5" cy="12" r="1.2" fill="#1f2937" />
            <circle cx="18.5" cy="12" r="1.2" fill="#1f2937" />
          </g>
        )}
        {lockId === 'wire' && (
          <g>
            <path
              d="M13 2L6 13H12L11 22L18 11H12L13 2Z"
              fill={locked ? accent : '#374151'}
              stroke="#111"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
          </g>
        )}
        {lockId === 'padlock' && (
          <g>
            <path
              d={locked ? 'M8 10V7a4 4 0 0 1 8 0v3' : 'M8 10V7a4 4 0 0 1 7.8-1'}
              stroke={locked ? '#cbd5e1' : accent}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <rect
              x="6"
              y="10"
              width="12"
              height="10"
              rx="2"
              fill={locked ? accent : '#374151'}
              stroke="#111"
              strokeWidth="1.3"
            />
          </g>
        )}
        {lockId === 'master' && (
          <g>
            <circle
              cx="12"
              cy="12"
              r="8.5"
              fill={locked ? '#292018' : '#14532d'}
              stroke={accent}
              strokeWidth="1.8"
            />
            <circle cx="12" cy="10.5" r="2" fill={accent} />
            <path d="M11 12L10.4 16.5H13.6L13 12Z" fill={accent} />
          </g>
        )}
      </svg>
      <span className="text-[10px] font-bold leading-none text-[#e7decb]">
        {label}
      </span>
    </div>
  );
}
