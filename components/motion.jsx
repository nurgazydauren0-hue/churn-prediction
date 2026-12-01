'use client';

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { animate, motion, useInView, useReducedMotion } from 'motion/react';

export const EASE = [0.2, 0.75, 0.25, 1];
const RevealDelay = createContext(0);
export const useRevealDelay = () => useContext(RevealDelay);

const revealVariants = delay => ({
  hidden: { opacity: 0, filter: 'blur(8px)', y: 10 },
  show: { opacity: 1, filter: 'blur(0px)', y: 0, transition: { duration: 0.65, delay, ease: EASE } },
});

// Блок проявляется из размытия, когда попадает на экран. `i` — место в очереди появления.
export function Reveal({ i = 0, as = 'div', className, children, ...rest }) {
  const delay = 0.04 + i * 0.075;
  const Tag = motion[as];
  return (
    <RevealDelay.Provider value={delay}>
      <Tag
        className={className}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.12 }}
        variants={revealVariants(delay)}
        {...rest}
      >
        {children}
      </Tag>
    </RevealDelay.Provider>
  );
}

// Полоса графика вырастает после появления своего блока
export function GrowBar({ axis = 'x', index = 0, className, style, children }) {
  const delay = useRevealDelay();
  const key = axis === 'x' ? 'scaleX' : 'scaleY';
  return (
    <motion.span
      className={className}
      style={{ ...style, originX: 0, originY: 1 }}
      variants={{
        hidden: { [key]: 0 },
        show: { [key]: 1, transition: { duration: 0.8, delay: delay + 0.25 + index * 0.08, ease: EASE } },
      }}
    >
      {children}
    </motion.span>
  );
}

// Появляется чуть позже полос: подписи, линии среднего
export function FadeIn({ index = 0, after = 0.7, className, style, children, as = 'span' }) {
  const delay = useRevealDelay();
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      style={style}
      variants={{
        hidden: { opacity: 0 },
        show: { opacity: 1, transition: { duration: 0.4, delay: delay + after + index * 0.06 } },
      }}
    >
      {children}
    </Tag>
  );
}

// Число «досчитывается» до значения. При смене значения плавно переходит к новому.
export function CountUp({ value, format, className, duration = 1.1 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const reduce = useReducedMotion();
  const delay = useRevealDelay();
  const [shown, setShown] = useState(value);
  const current = useRef(null);
  const started = useRef(false);

  useEffect(() => {
    if (reduce) {
      setShown(value);
      current.current = value;
      return undefined;
    }
    if (!inView) {
      // блок ещё не на экране: показываем актуальное значение без анимации,
      // чтобы число никогда не «застревало» на старом
      setShown(value);
      current.current = value;
      return undefined;
    }
    const first = !started.current;
    started.current = true;
    const from = first ? 0 : current.current ?? value;
    if (first) setShown(0);
    const finish = () => {
      current.current = value;
      setShown(value);
    };
    const total = first ? delay + 0.15 + duration : 0.45;
    const controls = animate(from, value, {
      duration: first ? duration : 0.45,
      delay: first ? delay + 0.15 : 0,
      ease: [0.2, 0.7, 0.2, 1],
      onUpdate: v => {
        current.current = v;
        setShown(v);
      },
      onComplete: finish,
    });
    // страховка: если браузер притормозил анимацию (вкладка в фоне), число всё равно станет точным
    const timer = setTimeout(() => {
      controls.stop();
      finish();
    }, total * 1000 + 400);
    return () => {
      clearTimeout(timer);
      controls.stop();
    };
  }, [inView, value, reduce]); // eslint-disable-line react-hooks/exhaustive-deps

  return <span ref={ref} className={className}>{format(shown)}</span>;
}
