import React, { useEffect, useState } from 'react';

interface TypewriterCursorTextProps {
  text: string;
  durationSec?: number;
  replayKey?: number | string;
  fontFamily?: string;
  fontSizePx: number;
  accentColor: string;
  color?: string;
  letterSpacingEm?: number;
  lineHeight?: number;
  maxWidthPct?: number;
  loop?: boolean;
  textShadow?: string;
}

export const TypewriterCursorText: React.FC<TypewriterCursorTextProps> = ({
  text,
  durationSec = 1.8,
  replayKey = 0,
  fontFamily,
  fontSizePx,
  accentColor,
  color = '#f8fafc',
  letterSpacingEm = 0.02,
  lineHeight = 1.18,
  maxWidthPct = 92,
  loop = false,
  textShadow = '0 2px 10px rgba(0,0,0,0.85)',
}) => {
  const fullText = text || '';
  const [visibleCount, setVisibleCount] = useState<number>(0);

  useEffect(() => {
    setVisibleCount(0);
    if (!fullText.length) return;
    const totalMs = loop
      ? Math.max(450, durationSec * 1000)
      : Math.max(600, Math.min(4500, durationSec * 1000 * 2.2));
    const stepMs = Math.max(24, Math.floor(totalMs / fullText.length));
    let idx = 0;
    let pauseTicks = 0;
    const timer = window.setInterval(() => {
      if (idx < fullText.length) {
        idx += 1;
        setVisibleCount(idx);
      } else if (loop) {
        pauseTicks += 1;
        if (pauseTicks >= 5) {
          idx = 0;
          pauseTicks = 0;
          setVisibleCount(0);
        }
      } else {
        window.clearInterval(timer);
      }
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [fullText, durationSec, replayKey, loop]);

  const displayed = fullText.slice(0, visibleCount);

  return (
    <span
      style={{
        display: 'inline',
        fontFamily,
        fontSize: `${fontSizePx}px`,
        fontWeight: 800,
        lineHeight,
        letterSpacing: `${letterSpacingEm}em`,
        color,
        textAlign: 'center',
        maxWidth: `${maxWidthPct}%`,
        textShadow,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}
    >
      {displayed}
      <i
        className="vc-block-cursor"
        style={{
          display: 'inline-block',
          verticalAlign: 'middle',
          marginLeft: '2px',
          height: `${Math.max(10, Math.round(fontSizePx * 1.05))}px`,
          width: `${Math.max(5, Math.round(fontSizePx * 0.36))}px`,
          background: accentColor,
        }}
      />
    </span>
  );
};
