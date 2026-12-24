// 「什麼是無人機足球」場地側視圖：前鋒穿過對方球門環得分後退回半場的 7 秒循環。
// 畫布寬度＝容器實際寬度，1 單位＝1px：原本固定 640 寬再縮進手機，標籤只剩 5–6px 看不到。
// 橘隊進攻、藍隊防守，與圖說「藍、橘各為一隊」一致（原本 B 隊其實是綠色，跟圖說對不上）。
import * as d3 from 'd3';
import { bezPt, lerpPt, loop, goalRing, type Pt } from './_base';

const A = 'var(--color-ball)';
const B = 'oklch(52% 0.13 240)';
const INK = 'var(--color-text)';

export default function draw(mount: HTMLElement) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const W = Math.max(300, Math.round(mount.clientWidth));
  const narrow = W < 560;
  const m = { l: narrow ? 4 : 80, r: 4, t: 44, b: 44 };
  const cw = W - m.l - m.r;          // 6 公尺
  const ch = cw / 2;                 // 3 公尺，與長度同比例
  const H = m.t + ch + m.b;
  const X = (u: number) => m.l + (u / 6) * cw;
  const Y = (v: number) => m.t + ch - (v / 3) * ch;
  const r = narrow ? 11 : 18;
  mount.innerHTML = '';
  const svg = d3.select(mount).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%')
    .style('height', 'auto').style('display', 'block').style('font-family', 'inherit').attr('role', 'img') as any;

  const label = (x: number, y: number, t: string, anchor = 'middle', fill = INK, w = 700) =>
    svg.append('text').attr('x', x).attr('y', y).attr('text-anchor', anchor).attr('font-size', 18)
      .attr('font-weight', w).attr('fill', fill).text(t);

  svg.append('rect').attr('x', X(0)).attr('y', Y(3)).attr('width', cw / 2).attr('height', ch).attr('fill', 'oklch(95% 0.035 65)');
  svg.append('rect').attr('x', X(3)).attr('y', Y(3)).attr('width', cw / 2).attr('height', ch).attr('fill', 'oklch(95% 0.025 235)');
  for (let i = 0.5; i < 6; i += 0.5) svg.append('line').attr('x1', X(i)).attr('x2', X(i)).attr('y1', Y(0)).attr('y2', Y(3)).attr('stroke', INK).attr('opacity', 0.09);
  for (let i = 0.5; i < 3; i += 0.5) svg.append('line').attr('x1', X(0)).attr('x2', X(6)).attr('y1', Y(i)).attr('y2', Y(i)).attr('stroke', INK).attr('opacity', 0.09);
  svg.append('line').attr('x1', X(3)).attr('x2', X(3)).attr('y1', Y(0)).attr('y2', Y(3)).attr('stroke', INK).attr('stroke-width', 2).attr('stroke-dasharray', '7 7');
  svg.append('rect').attr('x', X(0)).attr('y', Y(3)).attr('width', cw).attr('height', ch).attr('fill', 'none').attr('stroke', INK).attr('stroke-width', 3);

  label(X(0), m.t - 16, '橘隊半場', 'start', 'oklch(50% 0.15 50)');
  label(X(3), m.t - 16, '中線');
  label(X(6), m.t - 16, '藍隊半場', 'end', B);
  label(X(3), H - 14, narrow ? '長 6 公尺，高 3 公尺' : '長 6 公尺');
  if (!narrow) label(m.l - 14, Y(1.5), '高', 'end'), label(m.l - 14, Y(1.5) + 24, '3 公尺', 'end').attr('font-size', 18);

  // 外徑 70 公分的環，側面看是窄橢圓；離地高度為示意
  const ringRy = (0.35 / 3) * ch, ring: Pt = { x: X(5), y: Y(2.05) };
  goalRing(svg, { cx: X(1), cy: ring.y, rx: ringRy * 0.32, ry: ringRy, color: A, width: narrow ? 5 : 8 });
  const right = goalRing(svg, { cx: ring.x, cy: ring.y, rx: ringRy * 0.32, ry: ringRy, color: B, width: narrow ? 5 : 8 });
  label(X(1), Y(2.05) + ringRy + 24, '球門環');

  const ball = (color: string, p: Pt) => {
    const g = svg.append('g').attr('transform', `translate(${p.x} ${p.y})`);
    g.append('circle').attr('r', r).attr('fill', 'var(--color-surface)').attr('stroke', color).attr('stroke-width', 3.5);
    const k = r * 0.5;
    g.append('path').attr('d', `M${-k} ${-k * 0.7}L${k} ${k * 0.7}M${k} ${-k * 0.7}L${-k} ${k * 0.7}`).attr('stroke', color).attr('stroke-width', 3).attr('stroke-linecap', 'round');
    return g;
  };
  const mates = [[1.7, 0.5, A], [2.4, 2.4, A], [4.3, 0.55, B], [4.2, 2.6, B], [5.5, 1.1, B]] as [number, number, string][];
  const mateG = mates.map(([u, v, c]) => ({ g: ball(c, { x: X(u), y: Y(v) }), x: X(u), y: Y(v) }));

  const start: Pt = { x: X(2), y: Y(1.3) }, ctrl: Pt = { x: X(3.6), y: Y(1.1) }, goal: Pt = { x: ring.x, y: ring.y };
  svg.append('path').attr('d', `M${start.x} ${start.y} Q${ctrl.x} ${ctrl.y} ${goal.x} ${goal.y}`).attr('fill', 'none')
    .attr('stroke', A).attr('stroke-width', 3).attr('stroke-dasharray', '1 8').attr('stroke-linecap', 'round');
  const striker = ball(A, start);
  striker.insert('circle', ':first-child').attr('r', r + 8).attr('fill', 'none').attr('stroke', INK).attr('stroke-width', 1.8).attr('stroke-dasharray', '4 4');
  const tag = label(0, r + 28, '前鋒');
  striker.node()!.appendChild(tag.node());
  const score = label(ring.x, ring.y - ringRy - 14, '得 1 分').attr('opacity', 0);
  const place = (p: Pt) => striker.attr('transform', `translate(${p.x} ${p.y})`);

  if (reduce) { place(bezPt(start, ctrl, goal, 0.55)); return; }
  const ease = d3.easeCubicInOut;
  loop(reduce, 7000, (t, elapsed) => {
    mateG.forEach((d) => d.g.attr('transform', `translate(${d.x} ${d.y + 4 * Math.sin(elapsed / 700 + d.x)})`));
    let hit = 0;
    if (t < 0.1) place(start);
    else if (t < 0.48) place(bezPt(start, ctrl, goal, ease((t - 0.1) / 0.38)));
    else if (t < 0.62) { place(goal); hit = Math.sin(((t - 0.48) / 0.14) * Math.PI); }
    else if (t < 0.9) place(lerpPt(goal, start, ease((t - 0.62) / 0.28)));
    else place(start);
    right.attr('stroke-width', (narrow ? 5 : 8) + hit * 5);
    score.attr('opacity', hit > 0 ? 1 : 0);
  });
}
