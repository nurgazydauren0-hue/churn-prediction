'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'motion/react';
import { EASE, FadeIn, GrowBar, useRevealDelay } from './motion';

export function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

// Горизонтальные столбики: доля ушедших по значениям признака
export function HBarChart({ rows, max = 60, avg, avgLabel, format, compact = false }) {
  return (
    <div className={`hbars${compact ? ' hbars-compact' : ''}${avg != null ? ' has-avg' : ''}`}>
      {avg != null && (
        <FadeIn className="avg" after={1} style={{ '--avg': Math.min(1, avg / max) }} as="div">
          <span>{avgLabel}</span>
        </FadeIn>
      )}
      {rows.map((r, i) => (
        <div className="hbar" key={r.key}>
          <span className="hbar-name">
            {r.label}
            {r.note && <small>{r.note}</small>}
          </span>
          <span className="track">
            <GrowBar index={i} className={`fill${r.muted ? ' fill-muted' : ''}`} style={{ width: `${Math.min(100, (r.value / max) * 100)}%` }} />
          </span>
          <FadeIn className="hbar-val num" index={i}>{format(r.value)}</FadeIn>
        </div>
      ))}
    </div>
  );
}

// Вертикальные столбики
export function VBarChart({ columns, max = 60, avg, format, caption, height = 150 }) {
  return (
    <div className="vchart">
      <div className="vplot" style={{ height }}>
        {avg != null && <FadeIn className="vavg" after={1} style={{ bottom: `${(avg / max) * 100}%` }} as="div" />}
        {columns.map((c, i) => (
          <div className="vcol" key={c.key} style={{ height: `${(c.value / max) * 100}%` }}>
            <FadeIn className="vval num" index={i}>{format(c.value)}</FadeIn>
            <GrowBar axis="y" index={i} className="vfill" />
          </div>
        ))}
      </div>
      <div className="vlabels num" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}>
        {columns.map(c => <span key={c.key}>{c.label}</span>)}
      </div>
      {caption && <p className="vcaption">{caption}</p>}
    </div>
  );
}

// Гистограмма: в каждом столбике оставшиеся (серые) и ушедшие (оранжевые)
export function StackedHistogram({ bins, labelEvery = 1, caption, legend, height = 170 }) {
  const max = Math.max(...bins.map(b => b.stayed + b.churned));
  return (
    <div className="hist">
      {legend && (
        <div className="legend">
          <span><i className="dot dot-stayed" />{legend.stayed}</span>
          <span><i className="dot dot-churned" />{legend.churned}</span>
        </div>
      )}
      <div className="hist-plot" style={{ height }}>
        {bins.map((b, i) => (
          <GrowBar axis="y" index={i * 0.35} key={b.key} className="hist-col" style={{ height: `${((b.stayed + b.churned) / max) * 100}%` }}>
            <span className="hist-stayed" style={{ flexGrow: b.stayed }} />
            <span className="hist-churned" style={{ flexGrow: b.churned }} />
          </GrowBar>
        ))}
      </div>
      <div className="hist-labels num">
        {bins.map((b, i) => <span key={b.key}>{i % labelEvery === 0 ? b.label : ''}</span>)}
      </div>
      {caption && <p className="vcaption">{caption}</p>}
    </div>
  );
}

// Индикатор «сигнала»: чем больше полосок горит, тем выше риск
export function SignalIcon({ level, animated = false, size = 22, title }) {
  const delay = useRevealDelay();
  const bars = [0, 1, 2, 3, 4];
  return (
    <svg className="sig" width={size} height={(size * 16) / 22} viewBox="0 0 22 16" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {bars.map(i => {
        const h = 4 + i * 3;
        const props = { x: i * 4.5, y: 16 - h, width: 3, height: h, rx: 0.8, className: i < level ? 'on' : undefined };
        if (!animated || i >= level) return <rect key={i} {...props} />;
        return (
          <motion.rect
            key={i}
            {...props}
            variants={{ hidden: { opacity: 0.15 }, show: { opacity: 1, transition: { duration: 0.26, delay: delay + 0.45 + i * 0.11 } } }}
          />
        );
      })}
    </svg>
  );
}

export const riskLevel = p => Math.min(5, Math.floor(p * 5) + 1);

// Линейный график на SVG: ROC-кривые, калибровка, precision/recall
export function LineChart({
  series, height = 280, xLabel, yLabel, formatX, formatY, diagonal, diagonalLabel,
  marker, onPick, ticks = [0, 0.25, 0.5, 0.75, 1], yTicks, yDomain = [0, 1], ariaLabel,
}) {
  const [ref, width] = useWidth();
  const delay = useRevealDelay();
  // линии рисуются по своей видимости: svg появляется только после замера ширины,
  // а к этому времени родительский блок мог уже проявиться и не передаст команду новым линиям
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const m = { l: 48, r: 16, t: 14, b: 44 };
  const W = Math.max(0, width - m.l - m.r);
  const H = height - m.t - m.b;
  const sx = x => m.l + x * W;
  const sy = y => m.t + (1 - (y - yDomain[0]) / (yDomain[1] - yDomain[0])) * H;
  const path = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join('');
  const yt = yTicks ?? ticks;

  const pick = e => {
    if (!onPick || W <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left - m.l) / W;
    onPick(Math.min(1, Math.max(0, x)));
  };

  return (
    <div ref={ref} className={`linechart${onPick ? ' is-pickable' : ''}`} style={{ height }}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={ariaLabel}
          onPointerDown={onPick ? e => { e.currentTarget.setPointerCapture(e.pointerId); pick(e); } : undefined}
          onPointerMove={onPick ? e => { if (e.buttons) pick(e); } : undefined}
        >
          {yt.map(v => (
            <g key={`y${v}`}>
              <line className="grid" x1={m.l} x2={m.l + W} y1={sy(v)} y2={sy(v)} />
              <text className="tick" x={m.l - 8} y={sy(v)} dy="0.32em" textAnchor="end">{formatY(v)}</text>
            </g>
          ))}
          {ticks.map(v => (
            <text key={`x${v}`} className="tick" x={sx(v)} y={m.t + H + 18} textAnchor="middle">{formatX(v)}</text>
          ))}
          <line className="axis" x1={m.l} x2={m.l + W} y1={m.t + H} y2={m.t + H} />
          {xLabel && <text className="axis-label" x={m.l + W / 2} y={height - 4} textAnchor="middle">{xLabel}</text>}
          {yLabel && (
            <text className="axis-label" transform={`translate(12 ${m.t + H / 2}) rotate(-90)`} textAnchor="middle">{yLabel}</text>
          )}
          {diagonal && (
            <g>
              <line className="diagonal" x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(1)} />
              {diagonalLabel && (
                <text className="tick" x={sx(0.62)} y={sy(0.62)} dx="6" dy="18" transform={`rotate(${-Math.atan2(H, W) * 180 / Math.PI} ${sx(0.62)} ${sy(0.62)})`}>
                  {diagonalLabel}
                </text>
              )}
            </g>
          )}
          <motion.g initial="hidden" animate={inView ? 'show' : 'hidden'}>
          {series.map((s, i) => (
            <g key={s.id} className={s.hidden ? 'is-hidden' : undefined}>
              {s.points.length > 1 && !s.dotsOnly && (
                <motion.path
                  d={path(s.points)}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={s.width ?? 1.6}
                  strokeDasharray={s.dash}
                  strokeLinejoin="round"
                  variants={{
                    hidden: { pathLength: 0 },
                    show: { pathLength: 1, transition: { duration: 1.1, delay: delay + 0.3 + i * 0.12, ease: EASE } },
                  }}
                />
              )}
              {s.dots && s.points.map((p, j) => (
                <motion.circle
                  key={j}
                  cx={sx(p[0])}
                  cy={sy(p[1])}
                  r={4}
                  fill={s.color}
                  variants={{ hidden: { opacity: 0, scale: 0 }, show: { opacity: 1, scale: 1, transition: { delay: delay + 0.5 + j * 0.06 } } }}
                />
              ))}
            </g>
          ))}
          </motion.g>
          {marker && (
            <g className="marker" style={{ transform: `translateX(${sx(marker.x)}px)` }}>
              <line x1={0} x2={0} y1={m.t} y2={m.t + H} />
              {marker.label && <text x={6} y={m.t + 10}>{marker.label}</text>}
            </g>
          )}
          {marker?.points?.map(p => (
            <circle key={p.id} className="marker-dot" cx={sx(marker.x)} cy={sy(p.y)} r={4.5} fill={p.color} />
          ))}
        </svg>
      )}
    </div>
  );
}
