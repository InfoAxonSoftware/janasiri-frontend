import { useEffect, useRef } from 'react';
import './NewYearDecor.css';

// 2027 January 31 න් පස්සේ auto හැංගෙනවා
export const showNewYear = () => new Date() < new Date(2027, 1, 1);

const palette = ['#ff4d6d', '#ffb703', '#ffe45e', '#4ade80', '#22d3ee', '#60a5fa', '#c084fc', '#ff7ad9', '#ff8a3d'];
const pick = () => palette[Math.floor(Math.random() * palette.length)];

type Point = { x: number; y: number };
type Spark = Point & { vx: number; vy: number; life: number; fade: number; color: string; trail: Point[]; len: number; drag: number; g: number; crackle: boolean };
type Flash = Point & { life: number; color: string };
type Rocket = Point & { vx: number; vy: number; target: number; text?: boolean };
type Dot = Point & { tx: number; ty: number; age: number; fall: number; color: string };
const gold = ['#ffb300', '#ffc83d', '#e89a00', '#ffdd75'];

export function NewYearFireworks() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let w = 0, h = 0, frame = 0, last = performance.now(), wait = 0.3, textWait = 3, lane = 0;
    let rockets: Rocket[] = [];
    let sparks: Spark[] = [];
    let dots: Dot[] = [];
    let flashes: Flash[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    // එක රේඛා කැබැල්ලක්
    const line = (a: Point, b: Point, width: number, color: string, alpha: number) => {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x + 0.1, b.y); // +0.1: දිග 0 නම් canvas එක තිත අඳින්නේ නෑ
      ctx.stroke();
    };

    const burst = ({ x, y }: Rocket) => {
      // ජාති 4ක්: peony (ගෝල), willow (රන් වැටෙන), ring (වළල්ල), crackle (පුපුරන)
      const kind = ['peony', 'peony', 'willow', 'ring', 'crackle'][Math.floor(Math.random() * 5)];
      const willow = kind === 'willow';
      const ring = kind === 'ring';
      const power = (170 + Math.random() * 140) * Math.min(1, Math.max(0.6, w / 700));
      const outer = willow ? '#ffc466' : pick();
      const inner = willow ? '#ffe2a8' : pick();
      // දුර්වල PC වල පුපුරු අඩු කරනවා; එකවර උපරිමයක් තියනවා
      const weak = (navigator.hardwareConcurrency || 4) <= 4;
      const count = sparks.length > 600 ? 50 : ring ? 60 : weak ? 90 : 140;
      flashes.push({ x, y, life: 1, color: outer });
      for (let i = 0; i < count; i++) {
        const angle = ring ? (i / count) * Math.PI * 2 : Math.random() * Math.PI * 2;
        const core = !ring && i % 4 === 0;
        const speed = power * (ring ? 0.85 : Math.pow(Math.random(), 0.3)) * (core ? 0.5 : 1);
        sparks.push({
          x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1,
          fade: (willow ? 0.28 : 0.45) + Math.random() * 0.25,
          color: core ? inner : outer, trail: [],
          len: willow ? 40 : 24, drag: willow ? 0.965 : 0.95, g: willow ? 55 : 75,
          crackle: kind === 'crackle',
        });
      }
    };

    // 2027 රන් කුඩු හැඩය
    const formText = ({ x, y }: Rocket) => {
      const off = document.createElement('canvas');
      const size = Math.min(w * 0.11, 72);
      off.width = Math.ceil(size * 2.8);
      off.height = Math.ceil(size);
      const o = off.getContext('2d')!;
      o.font = `800 ${size}px Georgia, serif`;
      o.textAlign = 'center';
      o.textBaseline = 'middle';
      o.fillText('2027', off.width / 2, off.height / 2);
      const data = o.getImageData(0, 0, off.width, off.height).data;
      for (let py = 0; py < off.height; py += 3) {
        for (let px = 0; px < off.width; px += 3) {
          if (data[(py * off.width + px) * 4 + 3] < 128 || Math.random() < 0.2) continue;
          dots.push({ x, y, tx: x + px - off.width / 2 + (Math.random() - 0.5) * 3, ty: y + py - off.height / 2 + (Math.random() - 0.5) * 3, age: 0, fall: 15 + Math.random() * 60, color: gold[Math.floor(Math.random() * gold.length)] });
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.033);
      last = now;
      // canvas එක හැංගිලා නම් (phone) මොකුත් කරන්නේ නෑ
      if (!w || !h) {
        frame = requestAnimationFrame(tick);
        return;
      }
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';

      textWait -= dt;
      if (textWait <= 0 && w > 0) {
        rockets.push({ x: w * 0.74, y: h, vx: 0, vy: -h * 0.8, target: h * 0.22, text: true });
        textWait = 9;
        wait = 2.2;
      }
      wait -= dt;
      if (wait <= 0 && w > 0) {
        lane = (lane + 1 + Math.floor(Math.random() * 4)) % 5;
        rockets.push({ x: w * (0.08 + ((lane + Math.random()) / 5) * 0.84), y: h, vx: (Math.random() - 0.5) * 60, vy: -h * (0.8 + Math.random() * 0.3), target: h * (0.12 + Math.random() * 0.45) });
        wait = 0.5 + Math.random() * 0.9;
      }

      rockets = rockets.filter((r) => {
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        line({ x: r.x - r.vx * 0.07, y: r.y - r.vy * 0.07 }, r, 1.8, '#ffdca0', 0.75);
        // rocket එකෙන් වැටෙන ගිනි පුපුරු
        sparks.push({ x: r.x, y: r.y, vx: (Math.random() - 0.5) * 40, vy: Math.random() * 40, life: 0.45, fade: 1.2, color: '#ffb347', trail: [], len: 4, drag: 0.95, g: 60, crackle: false });
        if (r.y > r.target) return true;
        if (r.text) formText(r);
        else burst(r);
        return false;
      });

      // පිපිරෙන මොහොතේ ආලෝකය
      flashes = flashes.filter((f) => {
        f.life -= dt * 3;
        if (f.life <= 0) return false;
        const glow = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 110);
        glow.addColorStop(0, f.color);
        glow.addColorStop(1, 'transparent');
        ctx.globalAlpha = f.life * 0.35;
        ctx.fillStyle = glow;
        ctx.fillRect(f.x - 110, f.y - 110, 220, 220);
        return true;
      });

      sparks = sparks.filter((s) => {
        const drag = Math.pow(s.drag, dt * 60);
        s.vx *= drag;
        s.vy = s.vy * drag + s.g * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= s.fade * dt;
        if (s.life <= 0) return false;
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > Math.max(4, s.len / (dt * 60 || 1))) s.trail.shift();
        // වලිගය: කොටස් 3කින් විතරක් අඳිනවා (lag අඩු කරන්න), ඉස්සරහට දීප්තිමත්
        const n = s.trail.length - 1;
        ctx.strokeStyle = s.color;
        for (let part = 0; part < 3 && n > 0; part++) {
          const from = Math.floor((n * part) / 3);
          const to = Math.floor((n * (part + 1)) / 3);
          ctx.globalAlpha = Math.min(1, ((part + 1) / 3) * s.life * 1.4);
          ctx.lineWidth = 0.7 + part * 0.6;
          ctx.beginPath();
          ctx.moveTo(s.trail[from].x, s.trail[from].y);
          for (let i = from + 1; i <= to; i++) ctx.lineTo(s.trail[i].x, s.trail[i].y);
          ctx.stroke();
        }
        // අන්තිමට දිලිසෙන තිතක්
        if (s.life > 0.45 || Math.random() < 0.5) line(s, s, 2.2, '#ffffff', s.life * 0.9);
        if (s.crackle && s.life < 0.4 && Math.random() < 0.06) {
          const p = { x: s.x + (Math.random() - 0.5) * 14, y: s.y + (Math.random() - 0.5) * 14 };
          line(p, p, 3, '#fff6d5', 1);
        }
        return true;
      });

      dots = dots.filter((d) => {
        d.age += dt;
        const e = 1 - Math.pow(1 - Math.min(d.age / 1.1, 1), 3);
        const out = Math.max(0, d.age - 3.6);
        const alpha = 1 - out / 1.4;
        if (alpha <= 0) return false;
        const p = {
          x: d.x + (d.tx - d.x) * e + (Math.random() - 0.5) * 0.8,
          y: d.y + (d.ty - d.y) * e + out * out * d.fall,
        };
        const flash = Math.random() < 0.03;
        line(p, p, flash ? 2.5 : 0.65 + Math.random() * 0.95, flash ? '#fff6d5' : d.color, alpha * 0.7 * (0.4 + Math.random() * 0.45));
        return true;
      });

      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return <canvas ref={ref} className="ny-canvas" aria-hidden="true" />;
}

export function NewYearGreeting() {
  return (
    <div className="ny-greeting" role="img" aria-label="Happy New Year 2027">
      <p aria-hidden="true">Happy New Year</p>
      <div aria-hidden="true">
        {['2', '0', '2', '7'].map((digit, i) => (
          <span key={i} style={{ animationDelay: `${0.25 + i * 0.12}s, ${1.6 + i * 0.18}s` }}>{digit}</span>
        ))}
      </div>
    </div>
  );
}

type Piece = { x: number; y: number; vx: number; vy: number; size: number; spin: number; angle: number; color: string; round: boolean };

// Page එක load වෙද්දී සහ 🎉 button එක එබුවම මුළු screen එකටම confetti
export function NewYearConfetti() {
  const ref = useRef<HTMLCanvasElement>(null);
  const fire = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let pieces: Piece[] = [];
    let frame = 0;
    let last = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.033);
      last = now;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, window.innerWidth, h);
      const drag = Math.pow(0.975, dt * 60);
      pieces = pieces.filter((p) => {
        p.vx *= drag;
        p.vy = p.vy * drag + 620 * dt;
        p.x += (p.vx + Math.sin(p.angle) * 35) * dt;
        p.y += p.vy * dt;
        p.angle += p.spin * dt;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.scale(1, Math.cos(p.angle * 1.7)); // කඩදාසි පෙරළෙන ගතිය
        ctx.fillStyle = p.color;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
        return p.y < h + 30;
      });
      if (pieces.length) frame = requestAnimationFrame(tick);
    };

    fire.current = () => {
      const w = window.innerWidth, h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // යට කොන් දෙකෙන් මැදට විදිනවා
      for (let i = 0; i < 260; i++) {
        const left = i % 2 === 0;
        const angle = ((left ? -65 : -115) + (Math.random() - 0.5) * 40) * (Math.PI / 180);
        const speed = h * (0.8 + Math.random() * 1.7);
        pieces.push({ x: left ? 0 : w, y: h, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, size: 7 + Math.random() * 8, spin: (Math.random() - 0.5) * 12, angle: Math.random() * 6, color: pick(), round: i % 5 === 0 });
      }
      cancelAnimationFrame(frame);
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const start = window.setTimeout(() => fire.current(), 400);
    return () => {
      window.clearTimeout(start);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <canvas ref={ref} className="ny-confetti" aria-hidden="true" />
      <button type="button" className="ny-popper" onClick={() => fire.current()} aria-label="Celebrate again">🎉</button>
    </>
  );
}
