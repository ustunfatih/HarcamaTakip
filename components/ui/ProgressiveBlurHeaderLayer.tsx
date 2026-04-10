import React from 'react';
import { motion, useMotionTemplate, useReducedMotion, useTransform, type MotionValue } from 'framer-motion';

interface ProgressiveBlurHeaderLayerProps {
  progress: MotionValue<number>;
  isActive: boolean;
  isLiteMode: boolean;
}

const clamp01 = (value: number): number => Math.max(0, Math.min(1, value));

/**
 * Web approximation of iOS progressive header blur:
 * stacked blur/tint layers that intensify with scroll progress.
 */
export const ProgressiveBlurHeaderLayer: React.FC<ProgressiveBlurHeaderLayerProps> = ({
  progress,
  isActive,
  isLiteMode,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const shouldFreeze = isLiteMode || prefersReducedMotion;
  const normalized = useTransform(progress, (value) => (shouldFreeze ? (isActive ? 1 : 0) : clamp01(value)));

  const blurStrong = useTransform(normalized, (value) => `${(value * 22).toFixed(2)}px`);
  const blurMid = useTransform(normalized, (value) => `${(value * 14).toFixed(2)}px`);
  const strongFilter = useMotionTemplate`blur(${blurStrong}) saturate(170%)`;
  const midFilter = useMotionTemplate`blur(${blurMid}) saturate(165%)`;
  const strongOpacity = useTransform(normalized, (value) => value * 0.92);
  const midOpacity = useTransform(normalized, (value) => value * 0.78);
  const tintOpacity = useTransform(normalized, (value) => value * 0.95);

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-[7.5rem] overflow-hidden progressive-blur-header">
      <motion.div
        className="absolute inset-0 progressive-blur-header__layer progressive-blur-header__layer--strong"
        style={{
          opacity: strongOpacity,
          backdropFilter: strongFilter,
        }}
      />
      <motion.div
        className="absolute inset-0 progressive-blur-header__layer progressive-blur-header__layer--mid"
        style={{
          opacity: midOpacity,
          backdropFilter: midFilter,
        }}
      />
      <motion.div
        className="absolute inset-0 progressive-blur-header__tint"
        style={{ opacity: tintOpacity }}
      />
      <div className="absolute inset-x-0 top-0 h-[1px] bg-white/60 dark:bg-white/12" />
    </div>
  );
};

export default ProgressiveBlurHeaderLayer;
