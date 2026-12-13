"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";

export interface TactileSliderProps {
  label?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  helperText?: string;
  onChange: (val: number) => void;
  className?: string;
  formatValue?: (val: number) => string;
}

export function TactileSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  helperText,
  onChange,
  className = "",
  formatValue,
}: TactileSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  // Clamp value within bounds
  const clampedValue = Math.min(max, Math.max(min, value));
  const percentage = Math.min(100, Math.max(0, ((clampedValue - min) / (max - min)) * 100));

  // Determine decimal precision based on step
  const precision = step < 1 ? (step.toString().split(".")[1]?.length || 1) : 0;
  const formattedDisplay = formatValue
    ? formatValue(clampedValue)
    : `${clampedValue.toFixed(precision)}${unit ? ` ${unit}` : ""}`;

  // Calculate value from mouse/touch clientX
  const updateValueFromPosition = useCallback(
    (clientX: number) => {
      const track = trackRef.current;
      if (!track) return;

      const rect = track.getBoundingClientRect();
      const trackWidth = rect.width;
      if (trackWidth <= 0) return;

      const clickX = Math.min(trackWidth, Math.max(0, clientX - rect.left));
      const ratio = clickX / trackWidth;
      const rawVal = min + ratio * (max - min);

      // Snap to step
      const stepsCount = Math.round((rawVal - min) / step);
      const steppedVal = Number((min + stepsCount * step).toFixed(precision));
      const finalVal = Math.min(max, Math.max(min, steppedVal));

      if (finalVal !== value) {
        onChange(finalVal);
      }
    },
    [min, max, step, precision, value, onChange]
  );

  // Drag listeners
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
    updateValueFromPosition(e.clientX);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateValueFromPosition(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      setIsDragging(false);
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }
    }
  };

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    let nextVal = clampedValue;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      nextVal = Math.max(min, clampedValue - step);
    } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      nextVal = Math.min(max, clampedValue + step);
    } else if (e.key === "Home") {
      nextVal = min;
    } else if (e.key === "End") {
      nextVal = max;
    } else if (e.key === "PageDown") {
      nextVal = Math.max(min, clampedValue - step * 5);
    } else if (e.key === "PageUp") {
      nextVal = Math.min(max, clampedValue + step * 5);
    } else {
      return;
    }
    e.preventDefault();
    onChange(Number(nextVal.toFixed(precision)));
  };

  return (
    <div className={`space-y-1.5 select-none ${className}`}>
      {/* Label and Formatted Numeric Value Badge */}
      {label !== undefined && (
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-gray-700 dark:text-gray-300 tracking-tight">
            {label}
          </span>
          <div
            className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-md border transition-all tabular-nums ${
              isDragging
                ? "bg-orange-500 text-white border-orange-500 shadow-xs scale-105"
                : "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/25"
            }`}
          >
            {formattedDisplay}
          </div>
        </div>
      )}

      {/* Interactive Track Container */}
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => setIsDragging(false)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="slider"
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={clampedValue}
        aria-valuetext={formattedDisplay}
        className="relative py-2.5 flex items-center cursor-grab active:cursor-grabbing outline-none group touch-none"
      >
        {/* Recessed Track Background */}
        <div className="w-full h-2 rounded-full bg-gray-200/90 dark:bg-gray-800/90 border border-gray-300/40 dark:border-gray-700/60 overflow-hidden relative shadow-inner">
          {/* Animated Filled Gradient Track */}
          <div
            style={{ width: `${percentage}%` }}
            className={`h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 transition-all ${
              isDragging ? "duration-0 brightness-110 shadow-[0_0_12px_rgba(249,115,22,0.6)]" : "duration-75"
            }`}
          />
        </div>

        {/* Floating Tooltip Bubble Above Thumb */}
        <div
          style={{
            left: `${percentage}%`,
            transform: `translate(-50%, ${isDragging ? "-38px" : isHovered ? "-34px" : "-24px"}) scale(${
              isDragging ? 1.05 : isHovered ? 1 : 0.8
            })`,
            opacity: isDragging || isHovered ? 1 : 0,
          }}
          className="absolute pointer-events-none transition-all duration-150 ease-out z-30 flex flex-col items-center"
        >
          <div className="px-2 py-0.5 rounded-md bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-[10px] font-mono font-bold shadow-lg border border-white/10 dark:border-slate-800 whitespace-nowrap">
            {formattedDisplay}
          </div>
          {/* Downward triangle pointer */}
          <div className="w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-slate-900 dark:border-t-white" />
        </div>

        {/* Tactile Glowing Thumb */}
        <div
          style={{ left: `${percentage}%` }}
          className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-4.5 h-4.5 rounded-full bg-white dark:bg-gray-900 border-2 border-orange-500 shadow-md transition-transform flex items-center justify-center ${
            isDragging
              ? "scale-130 ring-4 ring-orange-500/35 shadow-[0_0_16px_rgba(249,115,22,0.7)]"
              : isHovered
              ? "scale-115 ring-2 ring-orange-500/25"
              : "scale-100"
          }`}
        >
          {/* Inner orange core */}
          <div
            className={`w-2 h-2 rounded-full bg-orange-500 transition-all ${
              isDragging ? "scale-125 bg-amber-400" : ""
            }`}
          />
        </div>
      </div>

      {/* Helper text or Min/Max indicators */}
      <div className="flex items-center justify-between text-[10px] font-mono text-gray-400 dark:text-gray-500 leading-tight">
        {helperText ? (
          <span className="font-sans text-[10px] text-gray-500 dark:text-gray-400">
            {helperText}
          </span>
        ) : (
          <>
            <span>{min}{unit}</span>
            <span>{max}{unit}</span>
          </>
        )}
      </div>
    </div>
  );
}
