/* PERSON 4 - SVG drawing of the DFA (circular layout, no external libraries) */

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function drawGraph(dfa, container) {
  const W = 760, H = 540, cx = W / 2, cy = H / 2, r = 28;
  const n = dfa.states.length;
  const R = n === 1 ? 0 : 165;

  // node positions on a circle
  const pos = {};
  dfa.states.forEach((s, i) => {
    const ang = -Math.PI / 2 + (2 * Math.PI * i) / n;
    pos[s.name] = { x: cx + R * Math.cos(ang), y: cy + R * Math.sin(ang), ang };
  });

  // group parallel edges (same from -> to) so labels become "a,b"
  const edges = {};
  for (const from in dfa.transitions) {
    for (const sym in dfa.transitions[from]) {
      const to = dfa.transitions[from][sym];
      const key = from + ">" + to;
      (edges[key] = edges[key] || { from, to, syms: [] }).syms.push(sym);
    }
  }

  let svg = `<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"/></marker></defs>`;

  for (const key in edges) {
    const e = edges[key];
    const label = esc(e.syms.join(","));
    const p1 = pos[e.from], p2 = pos[e.to];

    if (e.from === e.to) {
      // self loop, bulging away from the circle centre
      const a = n === 1 ? -Math.PI / 2 : p1.ang;
      const pt = (ang, d) => [p1.x + d * Math.cos(ang), p1.y + d * Math.sin(ang)];
      const [sx, sy] = pt(a - 0.45, r), [ex, ey] = pt(a + 0.45, r);
      const [c1x, c1y] = pt(a - 0.6, r + 60), [c2x, c2y] = pt(a + 0.6, r + 60);
      const [lx, ly] = pt(a, r + 50);
      svg += `<path class="edge" d="M${sx},${sy} C${c1x},${c1y} ${c2x},${c2y} ${ex},${ey}" marker-end="url(#arr)"/>`;
      svg += `<text class="elabel" x="${lx}" y="${ly}">${label}</text>`;
    } else {
      const hasReverse = !!edges[e.to + ">" + e.from];
      const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
      const dx = p2.x - p1.x, dy = p2.y - p1.y, len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const off = hasReverse ? 45 : 0;
      const qx = mx + nx * off * 2, qy = my + ny * off * 2;
      const toward = (p, qx, qy, d) => {
        const vx = qx - p.x, vy = qy - p.y, l = Math.hypot(vx, vy) || 1;
        return [p.x + (vx / l) * d, p.y + (vy / l) * d];
      };
      const [sx, sy] = toward(p1, qx, qy, r);
      const [ex, ey] = toward(p2, qx, qy, r + 3);
      const lx = 0.25 * sx + 0.5 * qx + 0.25 * ex + nx * 12;
      const ly = 0.25 * sy + 0.5 * qy + 0.25 * ey + ny * 12;
      svg += `<path class="edge" d="M${sx},${sy} Q${qx},${qy} ${ex},${ey}" marker-end="url(#arr)"/>`;
      svg += `<text class="elabel" x="${lx}" y="${ly}">${label}</text>`;
    }
  }

  // nodes
  dfa.states.forEach(s => {
    const p = pos[s.name];
    if (s.start) {
      svg += `<path class="edge" d="M${p.x - r - 42},${p.y} L${p.x - r - 1},${p.y}" marker-end="url(#arr)"/>`;
    }
    svg += `<g class="node ${s.start ? "start" : ""}"><circle cx="${p.x}" cy="${p.y}" r="${r}"/>`;
    if (s.final) svg += `<circle cx="${p.x}" cy="${p.y}" r="${r - 5}"/>`;
    svg += `<text class="nlabel" x="${p.x}" y="${p.y}">${esc(s.name)}</text></g>`;
  });

  container.innerHTML = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${svg}</svg>`;
}
