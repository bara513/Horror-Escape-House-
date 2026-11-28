import { useRef, useState } from 'react';
import type { ItemId } from '../game/types';

interface MobileControlsProps {
  interactPrompt: string | null;
  heldItem: ItemId | null;
  secondaryItem: ItemId | null;
  extraSlotEnabled: boolean;
  bowReady: boolean;
  bowCooldown: number;
  isCrouching: boolean;
  isHidden: boolean;
  flashlightOn: boolean;
  onVirtualMove: (forward: number, right: number) => void;
  onAction: (code: string) => void;
}

const JOYSTICK_MAX_RADIUS = 38;

export function MobileControls({
  interactPrompt,
  heldItem,
  secondaryItem,
  extraSlotEnabled,
  bowReady,
  bowCooldown,
  isCrouching,
  isHidden,
  flashlightOn,
  onVirtualMove,
  onAction,
}: MobileControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  const updateFromPointer = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > JOYSTICK_MAX_RADIUS) {
      dx = (dx / dist) * JOYSTICK_MAX_RADIUS;
      dy = (dy / dist) * JOYSTICK_MAX_RADIUS;
    }
    setKnobOffset({ x: dx, y: dy });

    const normRight = Math.abs(dx) < 6 ? 0 : dx / JOYSTICK_MAX_RADIUS;
    const normForward = Math.abs(dy) < 6 ? 0 : -dy / JOYSTICK_MAX_RADIUS;
    onVirtualMove(normForward, normRight);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onVirtualMove(0, 0);
  };

  const isHoldingBow = heldItem === 'stun_bow';

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-3 sm:px-5 pb-3 sm:pb-5 pt-1 pointer-events-none select-none"
      dir="ltr"
    >
      {/* Left Thumb: Smooth Analog Virtual Joystick */}
      <div
        ref={padRef}
        data-testid="mobile-joystick"
        aria-label="عصا التحكم بالحركة"
        onPointerDown={(e) => {
          e.stopPropagation();
          if (pointerIdRef.current !== null) return;
          pointerIdRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          resetStick();
        }}
        onPointerCancel={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          resetStick();
        }}
        className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full border-2 flex items-center justify-center pointer-events-auto touch-none"
        style={{
          backgroundColor: 'rgba(15, 12, 10, 0.72)',
          borderColor: 'rgba(212, 162, 76, 0.45)',
        }}
      >
        <span className="absolute top-1 text-[9px] text-[#9b8a74]">▲</span>
        <span className="absolute bottom-1 text-[9px] text-[#9b8a74]">▼</span>
        <span className="absolute left-1.5 text-[9px] text-[#9b8a74]">◀</span>
        <span className="absolute right-1.5 text-[9px] text-[#9b8a74]">▶</span>

        <div
          className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 shadow-[0_4px_12px_rgba(0,0,0,0.8)]"
          style={{
            backgroundColor: 'rgba(138, 28, 28, 0.92)',
            borderColor: '#e5c17b',
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
        />
      </div>

      {/* Right Thumb: Arabic Touch Action Cluster */}
      <div className="flex flex-col items-end gap-2 pointer-events-auto touch-none" dir="rtl">
        {/* Top Row: Swap, Flashlight & Drop / Stun Bow Fire */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {extraSlotEnabled && (heldItem || secondaryItem) && (
            <button
              type="button"
              data-testid="mobile-swap-btn"
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
                onAction('KeyQ');
              }}
              className="px-2.5 py-2 sm:px-3 sm:py-2.5 rounded-lg border text-[11px] sm:text-xs font-extrabold cursor-pointer active:scale-95"
              style={{
                backgroundColor: 'rgba(22, 34, 52, 0.92)',
                borderColor: 'rgba(147, 197, 253, 0.65)',
                color: '#e0f2fe',
              }}
            >
              تبديل
            </button>
          )}

          {heldItem && (
            <button
              type="button"
              data-testid="mobile-secondary-btn"
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
                onAction('KeyG');
              }}
              className="px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-lg border text-[11px] sm:text-xs font-extrabold cursor-pointer active:scale-95"
              style={{
                backgroundColor: isHoldingBow
                  ? bowReady
                    ? 'rgba(22, 101, 52, 0.92)'
                    : 'rgba(40, 32, 24, 0.88)'
                  : 'rgba(28, 21, 17, 0.9)',
                borderColor: isHoldingBow && bowReady
                  ? '#4ade80'
                  : 'rgba(212, 162, 76, 0.55)',
                color: '#f3e9d6',
              }}
            >
              {isHoldingBow
                ? bowReady
                  ? 'إطلاق السهم'
                  : `تلقيم (${Math.ceil(bowCooldown)}ث)`
                : 'إلقاء الأداة'}
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              onAction('KeyF');
            }}
            className="px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-lg border text-[11px] sm:text-xs font-extrabold cursor-pointer active:scale-95"
            style={{
              backgroundColor: flashlightOn
                ? 'rgba(146, 98, 22, 0.88)'
                : 'rgba(18, 14, 12, 0.85)',
              borderColor: flashlightOn
                ? '#f4c44e'
                : 'rgba(130, 108, 86, 0.45)',
              color: flashlightOn ? '#fff7e0' : '#bfb29b',
            }}
          >
            {flashlightOn ? 'كشاف: مضاء' : 'كشاف: مطفأ'}
          </button>
        </div>

        {/* Bottom Row: Crouch & Primary Interact */}
        <div className="flex items-center gap-2">
          {!isHidden && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
                onAction('KeyC');
              }}
              className="px-3.5 py-2.5 sm:px-4 sm:py-3.5 rounded-xl border text-xs sm:text-sm font-extrabold cursor-pointer active:scale-95"
              style={{
                backgroundColor: isCrouching
                  ? 'rgba(38, 68, 42, 0.92)'
                  : 'rgba(20, 16, 14, 0.88)',
                borderColor: isCrouching
                  ? '#4ade80'
                  : 'rgba(130, 108, 86, 0.5)',
                color: '#f3e9d6',
              }}
            >
              {isCrouching ? 'وقوف' : 'انحناء'}
            </button>
          )}

          <button
            type="button"
            data-testid="mobile-interact-btn"
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              onAction('KeyE');
            }}
            className="px-5 py-3 sm:px-6 sm:py-4 rounded-xl border-2 text-sm sm:text-base font-black cursor-pointer active:scale-95 shadow-[0_6px_18px_rgba(0,0,0,0.85)]"
            style={{
              backgroundColor: interactPrompt || isHidden
                ? '#9e1c1c'
                : 'rgba(72, 20, 20, 0.82)',
              borderColor: interactPrompt || isHidden
                ? '#f4c44e'
                : 'rgba(212, 162, 76, 0.45)',
              color: '#fdf6ea',
            }}
          >
            {isHidden ? 'خروج' : 'تفاعل'}
          </button>
        </div>
      </div>
    </div>
  );
}
