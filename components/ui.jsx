'use client';

import { motion } from 'motion/react';
import { Reveal } from './motion';

export function PageHead({ title, lead }) {
  return (
    <Reveal as="header" className="page-head" i={0}>
      <h1>{title}</h1>
      {lead && <p>{lead}</p>}
    </Reveal>
  );
}

export function Panel({ i = 1, title, sub, aside, className = '', children, as = 'section' }) {
  return (
    <Reveal as={as} i={i} className={`panel ${className}`}>
      {(title || sub || aside) && (
        <div className="panel-head">
          <div>
            {title && <h2>{title}</h2>}
            {sub && <p className="panel-sub">{sub}</p>}
          </div>
          {aside}
        </div>
      )}
      {children}
    </Reveal>
  );
}

export function Segmented({ name, label, options, value, onChange, disabled }) {
  return (
    <div className={`seg${disabled ? ' is-disabled' : ''}`} role="radiogroup" aria-label={label}>
      {options.map(o => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(o.value)}
          >
            {active && (
              <motion.span layoutId={`seg-${name}`} className="seg-pill" transition={{ type: 'spring', stiffness: 520, damping: 40 }} />
            )}
            <span className="seg-label">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Switch({ label, checked, onChange, disabled, hint }) {
  return (
    <label className={`switch-row${disabled ? ' is-disabled' : ''}`}>
      <span className="switch-text">
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <button type="button" role="switch" aria-checked={checked} disabled={disabled} className="switch" onClick={() => onChange(!checked)}>
        <span className="switch-knob" />
      </button>
    </label>
  );
}

export function Range({ label, value, min, max, step = 1, onChange, display, id }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="range">
      <div className="range-head">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="num">{display}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        style={{ '--pct': `${pct}%` }}
      />
    </div>
  );
}

export function Field({ label, children, htmlFor }) {
  return (
    <div className="field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
    </div>
  );
}

export function Kpi({ label, children, note, tone }) {
  return (
    <div className={`kpi${tone ? ` kpi-${tone}` : ''}`}>
      <span className="kpi-label">{label}</span>
      <strong className="num">{children}</strong>
      {note && <span className="kpi-note">{note}</span>}
    </div>
  );
}
