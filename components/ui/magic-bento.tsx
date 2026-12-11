'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import './magic-bento.css';

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const THEMES = {
  dark: {
    '--mb-surface': 'linear-gradient(180deg, #1a1820 0%, #121116 100%)',
    '--mb-edge': 'rgba(255, 255, 255, 0.07)',
    '--mb-highlight': 'rgba(255, 255, 255, 0.06)',
    '--mb-shadow': '0 24px 48px -28px rgba(0, 0, 0, 0.85), 0 8px 18px -12px rgba(0, 0, 0, 0.6)',
    '--mb-ink': '#f4f4f5',
    '--mb-muted': 'rgba(244, 244, 245, 0.72)',
    '--mb-faint': 'rgba(244, 244, 245, 0.3)',
    '--mb-line': 'rgba(244, 244, 245, 0.1)',
    '--mb-focus': 'rgba(244, 244, 245, 0.5)',
    '--mb-glow-alpha': 0.85,
    '--mb-spot-alpha': 0.07,
  },
  light: {
    '--mb-surface': 'linear-gradient(180deg, #ffffff 0%, #f7f7f9 100%)',
    '--mb-edge': 'rgba(24, 24, 27, 0.08)',
    '--mb-highlight': 'rgba(255, 255, 255, 1)',
    '--mb-shadow': '0 24px 48px -30px rgba(24, 24, 27, 0.18), 0 8px 18px -14px rgba(24, 24, 27, 0.12)',
    '--mb-ink': '#18181b',
    '--mb-muted': 'rgba(24, 24, 27, 0.68)',
    '--mb-faint': 'rgba(24, 24, 27, 0.3)',
    '--mb-line': 'rgba(24, 24, 27, 0.08)',
    '--mb-focus': 'rgba(24, 24, 27, 0.4)',
    '--mb-glow-alpha': 0.55,
    '--mb-spot-alpha': 0.04,
  },
  /**
   * The warm palette used by the ROS landing page. The values read the
   * landing's own custom properties, so the cards stay in step with the
   * page they sit on. The fallbacks keep the theme usable on its own.
   */
  warm: {
    '--mb-surface':
      'linear-gradient(180deg, var(--color-surface, #fffcf7) 0%, var(--color-warm, #f4efe6) 100%)',
    '--mb-edge': 'var(--color-line, #e7e0d5)',
    '--mb-highlight': 'rgba(255, 255, 255, 0.85)',
    '--mb-shadow':
      '0 24px 48px -30px rgba(28, 30, 29, 0.16), 0 8px 18px -14px rgba(28, 30, 29, 0.10)',
    '--mb-ink': 'var(--color-ink, #1c1e1d)',
    '--mb-muted': 'rgba(86, 91, 88, 0.78)',
    '--mb-faint': 'rgba(86, 91, 88, 0.38)',
    '--mb-line': 'var(--color-line, #e7e0d5)',
    '--mb-focus': 'var(--color-forest, #22524c)',
    '--mb-glow-alpha': 0.5,
    '--mb-spot-alpha': 0.05,
  },
} as const;

const INK = { dark: [244, 244, 245], light: [24, 24, 27], warm: [34, 82, 76] } as const;
const MIN_CELL = 150;
const MIN_PAIR = 200;
const STAGGER = 80;
const TILT = 6;
const MAGNET = 6;

export type MagicBentoItem = {
  id?: string | number;
  label?: string;
  title?: string;
  description?: string;
  icon?: ReactNode;
  image?: string;
  content?: ReactNode;
  href?: string;
  target?: string;
  rel?: string;
  onClick?: () => void;
  colSpan?: number;
  rowSpan?: number;
};

type Props = {
  items: MagicBentoItem[];
  columns?: number;
  rowHeight?: number;
  gap?: number;
  radius?: number;
  theme?: 'dark' | 'light' | 'warm';
  glowColor?: string;
  textAutoHide?: boolean;
  enableBorderGlow?: boolean;
  enableSpotlight?: boolean;
  spotlightRadius?: number;
  enableTilt?: boolean;
  enableMagnetism?: boolean;
  clickEffect?: boolean;
  intro?: boolean;
  disableAnimations?: boolean;
  onItemClick?: (item: MagicBentoItem, index: number) => void;
  className?: string;
  style?: CSSProperties;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const vars = (values: Record<string, string | number>) => values as CSSProperties;

const parseRgb = (value?: string) => {
  if (!value) return null;
  const text = String(value).trim();
  const hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text);
  if (hex) {
    const full = hex[1].length === 3 ? hex[1].replace(/./g, d => d + d) : hex[1];
    return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16));
  }
  const numbers = text.match(/[\d.]+/g);
  if (numbers && numbers.length >= 3 && /^(rgba?\(|[\d.\s,]+$)/i.test(text)) {
    return numbers.slice(0, 3).map(c => clamp(Math.round(parseFloat(c)), 0, 255));
  }
  return null;
};

const inkFor = (rgb: number[]) => {
  const [r, g, b] = rgb.map(c => c / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55 ? '#121016' : '#ffffff';
};

export default function MagicBento({
  items,
  columns = 4,
  rowHeight = 200,
  gap = 12,
  radius = 20,
  theme = 'dark',
  glowColor,
  textAutoHide = true,
  enableBorderGlow = true,
  enableSpotlight = true,
  spotlightRadius = 300,
  enableTilt = false,
  enableMagnetism = false,
  clickEffect = true,
  intro = true,
  disableAnimations = false,
  onItemClick,
  className = '',
  style,
}: Props) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const [cols, setCols] = useState(Math.max(1, Math.round(columns)));

  const palette = theme === 'light' || theme === 'warm' ? theme : 'dark';
  const glow = parseRgb(glowColor) ?? [...INK[palette]];
  const settingsRef = useRef({
    columns: Math.max(1, Math.round(columns)),
    gap: Math.max(0, gap),
    enableBorderGlow,
    enableSpotlight,
    spotlightRadius: Math.max(40, spotlightRadius),
    enableTilt,
    enableMagnetism,
    clickEffect,
    intro,
    disableAnimations,
    glow: glow as number[],
  });
  // eslint-disable-next-line react-hooks/refs -- intentional latest-props ref pattern
  settingsRef.current = {
    columns: Math.max(1, Math.round(columns)),
    gap: Math.max(0, gap),
    enableBorderGlow,
    enableSpotlight,
    spotlightRadius: Math.max(40, spotlightRadius),
    enableTilt,
    enableMagnetism,
    clickEffect,
    intro,
    disableAnimations,
    glow: glow as number[],
  };

  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const motion = !settingsRef.current.disableAnimations && !reduced;
    const playIntro = motion && settingsRef.current.intro;
    if (motion) root.dataset.motion = '';
    else delete root.dataset.motion;
    if (playIntro) root.dataset.intro = '';
    else delete root.dataset.intro;

    const pointer = { x: -1e5, y: -1e5, inside: false, down: -1 };
    const light = { x: -1e5, y: -1e5, near: 0, ready: false };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const states: any[] = [];
    const wave = { x: 0, y: 0, t: -1, duration: 1.1, reach: 800 };
    let rects: (DOMRect | null)[] = [];
    let bounds: DOMRect | null = null;
    let dirty = true;
    let raf = 0;
    let last = 0;
    let visible = true;
    let entered = !playIntro;
    let settleTimer = 0;
    let introTimer = 0;

    const stateFor = (index: number) => {
      if (!states[index]) states[index] = { hot: 0, rx: 0, ry: 0, tx: 0, ty: 0, vrx: 0, vry: 0, vtx: 0, vty: 0, press: 1, vpress: 0, active: false, written: {} };
      return states[index];
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const write = (el: HTMLElement, state: any, name: string, value: string) => {
      if (state.written[name] === value) return;
      state.written[name] = value;
      el.style.setProperty(name, value);
    };
    const measure = () => {
      dirty = false;
      bounds = root.getBoundingClientRect();
      rects = cellRefs.current.map(cell => (cell ? cell.getBoundingClientRect() : null));
    };
    const startWave = (x: number, y: number, duration: number) => {
      if (!motion || !bounds) return;
      wave.x = x; wave.y = y; wave.t = 0; wave.duration = duration;
      wave.reach = Math.max(Math.hypot(x - bounds.left, y - bounds.top), Math.hypot(x - bounds.right, y - bounds.top), Math.hypot(x - bounds.left, y - bounds.bottom), Math.hypot(x - bounds.right, y - bounds.bottom)) + 140;
    };
    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      if (dirty) measure();
      const s = settingsRef.current;
      const cards = cardRefs.current;
      let busy = false;
      const margin = s.spotlightRadius * 0.5;
      const near = pointer.inside && bounds && pointer.x > bounds.left - margin && pointer.x < bounds.right + margin && pointer.y > bounds.top - margin && pointer.y < bounds.bottom + margin ? 1 : 0;
      if (!light.ready && near) { light.x = pointer.x; light.y = pointer.y; light.ready = true; }
      const follow = 1 - Math.exp(-dt / 0.05);
      light.x += (pointer.x - light.x) * follow;
      light.y += (pointer.y - light.y) * follow;
      const fade = 1 - Math.exp(-dt / (near > light.near ? 0.12 : 0.4));
      light.near += (near - light.near) * fade;
      if (Math.abs(near - light.near) < 0.002) light.near = near; else busy = true;
      if (Math.abs(pointer.x - light.x) + Math.abs(pointer.y - light.y) > 0.3) busy = true;
      let waveRadius = 0; let waveAlpha = 0;
      if (wave.t >= 0) {
        wave.t += dt;
        const progress = Math.min(1, wave.t / wave.duration);
        waveRadius = wave.reach * (1 - Math.pow(1 - progress, 2.2));
        waveAlpha = Math.pow(1 - progress, 1.3);
        if (progress >= 1) { wave.t = -1; waveAlpha = 0; } else busy = true;
      }
      cards.forEach((card, index) => {
        const rect = rects[index];
        if (!card || !rect) return;
        const state = stateFor(index);
        const lx = light.x - rect.left;
        const ly = light.y - rect.top;
        const px = pointer.x - rect.left;
        const py = pointer.y - rect.top;
        const inside = pointer.inside && entered && px >= 0 && py >= 0 && px <= rect.width && py <= rect.height;
        if (inside !== state.active) { state.active = inside; if (inside) (card as HTMLElement).dataset.active = ''; else delete (card as HTMLElement).dataset.active; }
        const hotTarget = inside && s.enableSpotlight ? 1 : 0;
        state.hot += (hotTarget - state.hot) * (1 - Math.exp(-dt / (hotTarget > state.hot ? 0.14 : 0.32)));
        if (Math.abs(hotTarget - state.hot) < 0.002) state.hot = hotTarget; else busy = true;
        const u = clamp(px / Math.max(1, rect.width), 0, 1) - 0.5;
        const v = clamp(py / Math.max(1, rect.height), 0, 1) - 0.5;
        const tilt = inside && s.enableTilt && motion;
        const magnet = inside && s.enableMagnetism && motion;
        const targets = [tilt ? -v * 2 * TILT : 0, tilt ? u * 2 * TILT : 0, magnet ? u * 2 * MAGNET : 0, magnet ? v * 2 * MAGNET : 0];
        const keys: [string, string][] = [['rx','vrx'],['ry','vry'],['tx','vtx'],['ty','vty']];
        const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
        const h = dt / steps;
        keys.forEach(([key, velocity], k) => {
          for (let step = 0; step < steps; step++) { state[velocity] += (170 * (targets[k] - state[key]) - 20 * state[velocity]) * h; state[key] += state[velocity] * h; }
          if (Math.abs(targets[k] - state[key]) < 0.002 && Math.abs(state[velocity]) < 0.01) { state[key] = targets[k]; state[velocity] = 0; } else busy = true;
        });
        const pressTarget = pointer.down === index && s.clickEffect && motion ? 0.985 : 1;
        for (let step = 0; step < steps; step++) { state.vpress += (420 * (pressTarget - state.press) - 28 * state.vpress) * h; state.press += state.vpress * h; }
        if (Math.abs(pressTarget - state.press) < 0.0002 && Math.abs(state.vpress) < 0.001) { state.press = pressTarget; state.vpress = 0; } else busy = true;
        const el = card as HTMLElement;
        write(el, state, '--mb-x', `${lx.toFixed(1)}px`);
        write(el, state, '--mb-y', `${ly.toFixed(1)}px`);
        write(el, state, '--mb-near', (s.enableBorderGlow ? light.near : 0).toFixed(3));
        write(el, state, '--mb-hot', state.hot.toFixed(3));
        write(el, state, '--mb-rx', `${state.rx.toFixed(3)}deg`);
        write(el, state, '--mb-ry', `${state.ry.toFixed(3)}deg`);
        write(el, state, '--mb-tx', `${state.tx.toFixed(2)}px`);
        write(el, state, '--mb-ty', `${state.ty.toFixed(2)}px`);
        write(el, state, '--mb-press', state.press.toFixed(4));
        write(el, state, '--mb-wx', `${(wave.x - rect.left).toFixed(1)}px`);
        write(el, state, '--mb-wy', `${(wave.y - rect.top).toFixed(1)}px`);
        write(el, state, '--mb-wr', `${waveRadius.toFixed(1)}px`);
        write(el, state, '--mb-wa', waveAlpha.toFixed(3));
      });
      if (busy && visible) raf = requestAnimationFrame(frame);
    };
    const wake = () => { if (raf || !visible) return; last = performance.now(); raf = requestAnimationFrame(frame); };
    const cardIndex = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return -1;
      const card = target.closest('.magic-bento__card');
      return card instanceof HTMLElement ? cardRefs.current.indexOf(card) : -1;
    };
    const onPointerMove = (e: PointerEvent) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.inside = true; wake(); };
    const onPointerOut = (e: PointerEvent) => { if (e.relatedTarget) return; pointer.inside = false; pointer.down = -1; wake(); };
    const onPointerDown = (e: PointerEvent) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.inside = true; pointer.down = cardIndex(e.target); wake(); };
    const release = () => { if (pointer.down < 0) return; pointer.down = -1; wake(); };
    const activate = (index: number, x: number, y: number) => {
      const s = settingsRef.current;
      if (!cardRefs.current[index]) return;
      if (s.clickEffect) { if (dirty) measure(); startWave(x, y, 1.1); }
      wake();
    };
    const onClick = (e: MouseEvent) => {
      const index = cardIndex(e.target);
      const card = cardRefs.current[index] as HTMLElement | null;
      if (!card) return;
      if (e.detail === 0) { const rect = card.getBoundingClientRect(); activate(index, rect.left + rect.width / 2, rect.top + rect.height / 2); }
      else activate(index, e.clientX, e.clientY);
    };
    const onScroll = () => { dirty = true; wake(); };
    const resizeObserver = new ResizeObserver(() => {
      const s = settingsRef.current;
      const width = root.clientWidth;
      const cell = (count: number) => (width - s.gap * (count - 1)) / count;
      const next = cell(s.columns) >= MIN_CELL ? s.columns : s.columns >= 2 && cell(2) >= MIN_PAIR ? 2 : 1;
      setCols(next); dirty = true; wake();
    });
    resizeObserver.observe(root);
    const enter = () => {
      entered = true;
      let order = 0;
      cellRefs.current.forEach(cell => { if (!cell) return; cell.style.setProperty('--mb-delay', `${order++ * STAGGER}ms`); cell.dataset.state = 'in'; });
      if (dirty) measure();
      introTimer = window.setTimeout(() => { if (bounds) startWave(bounds.left, bounds.top, 1.7); wake(); }, 260);
      settleTimer = window.setTimeout(() => { cellRefs.current.forEach(cell => cell?.style.setProperty('--mb-delay', '0ms')); }, order * STAGGER + 2600);
      wake();
    };
    let gate: IntersectionObserver | null = null;
    if (playIntro && typeof IntersectionObserver !== 'undefined') {
      gate = new IntersectionObserver((entries, observer) => { if (!entries.some(entry => entry.isIntersecting)) return; observer.disconnect(); enter(); }, { threshold: 0.15 });
      gate.observe(root);
    } else {
      cellRefs.current.forEach(cell => { if (!cell) return; cell.style.setProperty('--mb-delay', '0ms'); cell.dataset.state = 'in'; });
    }
    const visibility = new IntersectionObserver(entries => { visible = entries.some(entry => entry.isIntersecting); if (visible) { dirty = true; wake(); } });
    visibility.observe(root);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', release, { passive: true });
    window.addEventListener('pointercancel', release, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('resize', onScroll, { passive: true });
    document.addEventListener('pointerout', onPointerOut);
    root.addEventListener('click', onClick);
    return () => {
      cancelAnimationFrame(raf); window.clearTimeout(settleTimer); window.clearTimeout(introTimer);
      gate?.disconnect(); visibility.disconnect(); resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove); window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', release); window.removeEventListener('pointercancel', release);
      window.removeEventListener('scroll', onScroll, { capture: true }); window.removeEventListener('resize', onScroll);
      document.removeEventListener('pointerout', onPointerOut); root.removeEventListener('click', onClick);
    };
  }, []);

  const accent = parseRgb(glowColor) ?? [...INK[palette]];
  const corner = Math.max(0, radius);
  const span = Math.max(1, cols);

  return (
    <div
      ref={rootRef}
      className={`magic-bento ${className}`.trim()}
      data-autohide={textAutoHide ? '' : undefined}
      data-motion={disableAnimations ? undefined : ''}
      data-intro={intro && !disableAnimations ? '' : undefined}
      style={{
        ...vars({
          ...THEMES[palette],
          '--mb-glow-rgb': glow.join(', '),
          '--mb-accent-rgb': accent.join(', '),
          '--mb-accent-ink': inkFor(accent),
          '--mb-radius': `${corner}px`,
          '--mb-pad': `${Math.round(clamp(corner * 0.85, 16, 24))}px`,
          '--mb-spot-size': `${Math.max(40, spotlightRadius)}px`,
          '--mb-border-size': `${Math.round(Math.max(40, spotlightRadius) * 0.75)}px`,
        }),
        gridTemplateColumns: `repeat(${span}, minmax(0, 1fr))`,
        gridAutoRows: span === 1 ? `minmax(${rowHeight}px, auto)` : `${rowHeight}px`,
        gap: `${Math.max(0, gap)}px`,
        ...style,
      } as CSSProperties}
    >
      {items.map((item, index) => {
        const clickable = Boolean(item.href || item.onClick || onItemClick);
        const handleClick = () => { item.onClick?.(); onItemClick?.(item, index); };
        const body = (
          <>
            {item.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="magic-bento__image" src={item.image} alt="" draggable={false} />
            )}
            {item.image && <span className="magic-bento__scrim" />}
            {enableSpotlight && <span className="magic-bento__light" />}
            <div className="magic-bento__content">
              {item.content ?? (
                <>
                  {(item.icon || item.label) && (
                    <div className="magic-bento__header">
                      {item.icon && <span className="magic-bento__icon">{item.icon}</span>}
                      {item.label && <span className="magic-bento__label">{item.label}</span>}
                    </div>
                  )}
                  {(item.title || item.description) && (
                    <div className="magic-bento__text">
                      {item.title && <h3 className="magic-bento__title">{item.title}</h3>}
                      {item.description && <p className="magic-bento__description">{item.description}</p>}
                    </div>
                  )}
                </>
              )}
            </div>
            <span className="magic-bento__rim" />
            <span className="magic-bento__border" />
          </>
        );
        return (
          <div
            key={item.id ?? index}
            ref={el => { cellRefs.current[index] = el; }}
            className="magic-bento__cell"
            style={{ gridColumn: `span ${Math.min(span, Math.max(1, Math.round(item.colSpan ?? 1)))}`, gridRow: `span ${Math.max(1, Math.round(item.rowSpan ?? 1))}` }}
          >
            {item.href ? (
              <a ref={el => { cardRefs.current[index] = el; }} className="magic-bento__card" data-clickable={clickable ? '' : undefined} data-image={item.image ? '' : undefined} href={item.href} target={item.target} rel={item.rel} onClick={clickable ? handleClick : undefined}>{body}</a>
            ) : (
              <div ref={el => { cardRefs.current[index] = el; }} className="magic-bento__card" data-clickable={clickable ? '' : undefined} data-image={item.image ? '' : undefined} role={clickable ? 'button' : undefined} tabIndex={clickable ? 0 : undefined} aria-label={clickable ? item.title : undefined} onClick={clickable ? handleClick : undefined}>{body}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
