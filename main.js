(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let still = motionQuery.matches;

  const G = (v, s) => Math.exp(-((v / s) * (v / s)));
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function fit(c) {
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (w <= 0 || h <= 0) return null;
    const d = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(w * d);
    const ph = Math.round(h * d);
    if (c.width !== pw || c.height !== ph) {
      c.width = pw;
      c.height = ph;
    }
    const ctx = c.getContext('2d');
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return [ctx, w, h];
  }

  // Head surface: a = angle around, y = height
  function surf(a, y) {
    let w;
    let d;
    if (y >= 0) {
      const k = Math.sqrt(Math.max(0, 1 - (y / 1.28) ** 2));
      w = 0.83 * k ** 0.85;
      d = 0.98 * k ** 0.85;
    } else {
      const t = Math.min(1, -y / 1.2);
      const e = Math.sqrt(Math.max(0, 1 - t ** 7));
      w = 0.83 * (1 - 0.46 * t ** 1.9) * e;
      d = 0.98 * (1 - 0.2 * t ** 2) * e;
    }
    let x = w * Math.sin(a);
    let z = d * Math.cos(a);
    if (z > 0) {
      const s = (0.24 - y) / 0.5;
      const n = s > 0 && s < 1 ? s ** 1.25 : s >= 1 ? G(s - 1, 0.09) : 0;
      const m = Math.abs(x);
      z +=
        0.34 * G(x, 0.075 + 0.05 * Math.max(0, Math.min(1, s))) * n -
        0.2 * G(m - 0.31, 0.16) * G(y - 0.14, 0.1) +
        0.09 * G(m - 0.3, 0.2) * G(y - 0.33, 0.065) +
        0.05 * G(m - 0.42, 0.16) * G(y + 0.2, 0.18) +
        0.11 * G(x, 0.19) * (G(y + 0.51, 0.045) + G(y + 0.65, 0.055)) -
        0.05 * G(x, 0.24) * G(y + 0.575, 0.022) +
        0.12 * G(x, 0.22) * G(y + 0.98, 0.12);
    }
    x += Math.sign(x) * 0.1 * G(z, 0.13) * G(y, 0.2);
    return [x, y, z];
  }

  const neck = (a, y) => {
    const t = Math.max(0, (-1.45 - y) / 0.55);
    const r = 0.43 + 1.15 * t ** 1.7;
    return [r * Math.sin(a), y, (0.4 + 0.18 * t) * Math.cos(a) - 0.12];
  };

  const P = [];
  function add(f, a, y, m) {
    const e = 0.012;
    const p = f(a, y);
    const q = f(a + e, y);
    const r = f(a, y + e);
    const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    const n = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    const l = Math.hypot(...n) || 1;
    P.push([...p, n[0] / l, n[1] / l, n[2] / l, m, f === neck]);
  }

  for (let i = 0; i < 112; i++) {
    const y = -1.19 + i * (2.45 / 111);
    for (let j = 0; j < 150; j++) {
      const a = -1.95 + j * (3.9 / 149);
      if (a < 0) {
        add(
          surf,
          a + (rnd() - 0.5) * 0.03,
          Math.max(-1.19, Math.min(1.26, y + (rnd() - 0.5) * 0.025)),
          0
        );
      } else if (i % 2 === 0) {
        add(surf, a, y, 1);
      }
    }
  }

  for (let i = 0; i < 40; i++) {
    for (let j = 0; j < 90; j++) {
      const a = -1.6 + j * (3.2 / 89);
      const y = -0.98 - i * 0.026;
      if (a < 0) {
        add(neck, a + (rnd() - 0.5) * 0.04, y + (rnd() - 0.5) * 0.02, 0);
      } else if (i % 2 === 0) {
        add(neck, a, y, 1);
      }
    }
  }

  const Q = [...P].sort((a, b) => b[7] - a[7]);
  let tx = -0.22;
  let ty = 0;
  let yaw = -0.22;
  let pit = 0;

  function drawHead(_t, dt) {
    const fitted = fit($('head'));
    if (!fitted) return;
    const [x, w, h] = fitted;
    const small = w < 600;
    const mid = w < 900;
    const cx = w * (small ? 0.5 : mid ? 0.7 : 0.55);
    const cy = h * (small ? 0.54 : 0.5);
    const S = Math.min(h * 0.29, w * (small ? 0.36 : 0.25));

    if (!still) {
      const ease = dt ? Math.min(1, 1 - Math.pow(0.93, dt / 16.67)) : 0.07;
      yaw += (tx - yaw) * ease;
      pit += (ty - pit) * ease;
    } else {
      yaw = -0.22;
      pit = 0;
    }

    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const C = Math.cos(pit);
    const D = Math.sin(pit);
    const T = (X, Y, Z) => {
      const A = X * c + Z * s;
      const B = -X * s + Z * c;
      return [A, Y * C + B * D, -Y * D + B * C];
    };

    let cut = false;
    for (const p of Q) {
      if (!cut && !p[7]) {
        cut = true;
        x.fillStyle = '#0b0b0d';
        const L = [];
        const R = [];
        for (let y = -1.19; y <= 1.27; y += 0.06) {
          let a = 1e9;
          let b = -1e9;
          let Y = 0;
          for (let g = -1.9; g <= 1.9; g += 0.2) {
            const f = surf(g, y);
            const q = T(...f);
            const k = 4.6 / (4.6 - q[2]);
            const X = cx + q[0] * S * k;
            if (X < a) a = X;
            if (X > b) b = X;
            Y = cy - q[1] * S * k;
          }
          L.push([a, Y]);
          R.unshift([b, Y]);
        }
        x.beginPath();
        L.concat(R).forEach((v, idx) => (idx ? x.lineTo(...v) : x.moveTo(...v)));
        x.fill();
      }

      const n = T(p[3], p[4], p[5]);
      if (n[2] <= 0.03) continue;
      const q = T(p[0], p[1], p[2]);
      const k = 4.6 / (4.6 - q[2]);
      let b =
        Math.max(0, (p[6] ? 0.34 : -0.34) * n[0] + 0.6 * n[1] + 0.72 * n[2]) **
          2.3 *
          1.05 +
        0.32 * (1 - n[2]) ** 2 +
        0.05;
      if (p[1] < -1.2) b *= Math.max(0, 1 - (-1.2 - p[1]) / 0.85);
      b = Math.min(1, b);
      if (b < 0.04) continue;

      x.fillStyle = p[6]
        ? `rgba(170,255,0,${b})`
        : `rgba(${(190 + 55 * b) | 0},${(160 + 75 * b) | 0},255,${b})`;
      const z = ((p[6] ? 1.45 : 1.5) * k * S) / 190;
      x.fillRect(cx + q[0] * S * k, cy - q[1] * S * k, z * (p[6] ? 1.5 : 1), z);
    }

    for (const m of [-1, 1]) {
      const q = T(m * 0.31, 0.14, 0.86);
      const k = 4.6 / (4.6 - q[2]);
      const ex = cx + (q[0] + yaw * 0.07) * S * k;
      const ey = cy - (q[1] - pit * 0.07) * S * k;
      x.beginPath();
      x.ellipse(ex, ey, S * 0.115, S * 0.052, 0, 0, Math.PI * 2);
      x.fillStyle = '#0b0b0d';
      x.fill();
      x.beginPath();
      x.arc(ex, ey, S * 0.046, 0, Math.PI * 2);
      x.fillStyle = m < 0 ? '#d9c6ff' : '#aaff00';
      x.fill();
      x.beginPath();
      x.arc(ex, ey, S * 0.018, 0, Math.PI * 2);
      x.fillStyle = '#0b0b0d';
      x.fill();
    }
  }

  // Step point-cloud shapes
  const N = 1300;
  const shapeGenerators = [
    (i) => {
      const c = i % 5;
      const r = ((i / 5) | 0) % 7;
      const e = (rnd() * 4) | 0;
      const t = rnd();
      return [
        -1 + c * 0.4 + (e < 2 ? t * 0.36 : e === 2 ? 0 : 0.36),
        -0.8 + r * 0.23 + (e > 1 ? t * 0.19 : e ? 0 : 0.19),
        0,
      ];
    },
    (i) => {
      const nodes = [
        [-0.85, 0],
        [-0.1, -0.65],
        [-0.1, 0.6],
        [0.8, -0.3],
        [0.8, 0.5],
      ];
      const edges = [
        [0, 1],
        [0, 2],
        [1, 3],
        [2, 3],
        [2, 4],
      ];
      if (i % 2) {
        const p = nodes[i % 5];
        const a = rnd() * 6.283;
        return [p[0] + 0.15 * Math.cos(a), p[1] + 0.15 * Math.sin(a), 0];
      }
      const l = edges[((i / 2) | 0) % 5];
      const t = rnd();
      return [
        nodes[l[0]][0] + (nodes[l[1]][0] - nodes[l[0]][0]) * t,
        nodes[l[0]][1] + (nodes[l[1]][1] - nodes[l[0]][1]) * t,
        0,
      ];
    },
    (i) => {
      const r = i % 8;
      const W = [1.1, 1.6, 1.3, 0.8, 1.5, 1.2, 1.7, 0.6][r];
      const o = [0, 0.2, 0.2, 0, 0.2, 0.2, 0.2, 0][r];
      return [-0.95 + o + rnd() * W, -0.77 + r * 0.22 + rnd() * 0.07, 0];
    },
    (i) => {
      if (i % 4 === 1) return [rnd() * 1.6 - 0.8, -0.9 + rnd() * 0.05, 0];
      if (i % 4 === 0) {
        const t = rnd();
        return t < 0.35
          ? [-0.35 + t, 0 + t * 0.9, 0]
          : [(t - 0.35) * 0.75, 0.32 - (t - 0.35) * 1.15, 0];
      }
      const t = rnd() * 2 - 1;
      const y = -0.9 + (1 - Math.abs(t)) * 1.85;
      const q = 1 - Math.abs(t);
      return [Math.sign(t) * 0.8 * Math.sqrt(Math.max(0, 1 - q ** 2.4)), y, 0];
    },
    (i) => {
      const b = i % 5;
      const H = [0.6, 1, 0.8, 1.35, 1.7][b];
      return [-0.95 + b * 0.4 + rnd() * 0.27, 0.85 - rnd() * H, 0];
    },
  ];

  const shapes = shapeGenerators.map((f) =>
    Array.from({ length: N }, (_, i) => {
      const p = f(i);
      p[2] = (rnd() - 0.5) * 0.22;
      return p;
    })
  );

  const steps = [
    ['Find', 'Looks up related table descriptions.'],
    ['Plan', 'Works out which tables to use and how they join.'],
    ['Write', 'Turns the plan into a PostgreSQL query.'],
    [
      'Check',
      'Blocks common write commands such as INSERT, UPDATE and DELETE, checks the syntax and estimates the cost. If the safety, syntax or cost check fails, it tries writing the query again.',
    ],
    ['Answer', 'Tests the query on a small sample, runs it, then explains the result.'],
  ];

  let on = 3;
  const cur = shapes[on].map((p) => [...p]);

  function drawObj(t, dt) {
    const fitted = fit($('obj'));
    if (!fitted) return;
    const [x, w, h] = fitted;
    const S = Math.min(w * 0.4, h * 0.42);
    const a = still ? 0.3 : Math.sin(t / 1700) * 0.45;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const morph = still
      ? 1
      : dt
        ? Math.min(1, 1 - Math.pow(0.91, dt / 16.67))
        : 0.09;

    x.fillStyle = '#aaff00';
    cur.forEach((p, i) => {
      const g = shapes[on][i];
      for (let k = 0; k < 3; k++) {
        p[k] += (g[k] - p[k]) * morph;
      }
      x.globalAlpha = 0.55 + 0.45 * (((i * 37) % 100) / 100);
      x.fillRect(w / 2 + (p[0] * c + p[2] * s) * S, h / 2 + p[1] * S, 2, 2);
    });
    x.globalAlpha = 1;
  }

  // Fibonacci sphere globe with orbital ring
  const O = Array.from({ length: 1500 }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / 1500;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    return [r * Math.cos(a), y, r * Math.sin(a)];
  });

  function drawOrb(t) {
    const fitted = fit($('orb'));
    if (!fitted) return;
    const [x, w, h] = fitted;
    const R = Math.min(w, h) * 0.36;
    const cx = w / 2;
    const cy = h / 2;
    const a = still ? 0 : t / 5200;
    const c = Math.cos(a);
    const s = Math.sin(a);

    const ring = (start, end) => {
      x.beginPath();
      x.ellipse(cx, cy, R * 1.28, R * 0.34, -0.22, start, end);
      x.strokeStyle = '#aaff00';
      x.lineWidth = 2;
      x.stroke();
    };

    ring(Math.PI, Math.PI * 2);
    for (const p of O) {
      const X = p[0] * c + p[2] * s;
      const Z = -p[0] * s + p[2] * c;
      x.fillStyle = `rgba(160,107,255,${0.18 + 0.41 * (Z + 1)})`;
      const z = 1.2 + 0.8 * (Z + 1);
      x.fillRect(cx + X * R, cy + p[1] * R, z, z);
    }
    ring(0, Math.PI);
  }

  // Wire up step buttons (mouse, touch/pointer, Enter, Space, Tab, Arrow keys, Home/End)
  const bigEl = $('big');
  const descEl = $('desc');
  const buttons = Array.from(bigEl.querySelectorAll('button'));

  function pick(i) {
    on = i;
    buttons.forEach((btn, idx) => {
      btn.setAttribute('aria-pressed', String(idx === i));
    });
    descEl.textContent = steps[i][1];
    if (still) {
      shapes[i].forEach((p, idx) => {
        cur[idx] = [...p];
      });
      drawObj(0, 0);
    }
  }

  buttons.forEach((btn, idx) => {
    btn.addEventListener('click', () => pick(idx));
    btn.addEventListener('keydown', (e) => {
      let next = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        next = (idx + 1) % buttons.length;
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        next = (idx - 1 + buttons.length) % buttons.length;
      } else if (e.key === 'Home') {
        next = 0;
      } else if (e.key === 'End') {
        next = buttons.length - 1;
      }
      if (next !== null) {
        e.preventDefault();
        buttons[next].focus();
        pick(next);
      }
    });
  });

  // Pointer tracking for the face
  function updateTargetFromPointer(e) {
    if (still) return;
    const headCanvas = $('head');
    const r = headCanvas.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    tx = Math.max(-0.6, Math.min(0.6, ((e.clientX - r.left - r.width * 0.53) / r.width) * 1.3));
    ty = Math.max(-0.3, Math.min(0.3, -((e.clientY - r.top - r.height * 0.45) / r.height) * 0.6));
  }

  window.addEventListener('pointermove', updateTargetFromPointer, { passive: true });
  $('head').addEventListener('pointerdown', updateTargetFromPointer, { passive: true });

  // Visibility-aware animation loop (pauses off-screen and when document is hidden)
  const drawers = [
    ['head', drawHead],
    ['obj', drawObj],
    ['orb', drawOrb],
  ];
  const vis = { head: false, obj: false, orb: false };
  let rafId = null;
  let lastTs = 0;
  let elapsed = 0;

  function drawAllStatic() {
    drawers.forEach(([, fn]) => fn(elapsed, 0));
  }

  function hasVisibleCanvas() {
    return vis.head || vis.obj || vis.orb;
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastTs = 0;
  }

  function tick(ts) {
    if (still || document.hidden || !hasVisibleCanvas()) {
      stopLoop();
      return;
    }
    const dt = lastTs ? Math.min(50, Math.max(0, ts - lastTs)) : 16.67;
    lastTs = ts;
    elapsed += dt;
    drawers.forEach(([id, fn]) => {
      if (vis[id]) fn(elapsed, dt);
    });
    rafId = requestAnimationFrame(tick);
  }

  function syncLoop() {
    if (still || document.hidden || !hasVisibleCanvas()) {
      stopLoop();
      if (still) drawAllStatic();
      return;
    }
    if (rafId === null) {
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      vis[entry.target.id] = entry.isIntersecting;
    });
    syncLoop();
  });

  drawers.forEach(([id]) => io.observe($(id)));

  document.addEventListener('visibilitychange', syncLoop);

  let resizeRaf = null;
  window.addEventListener('resize', () => {
    if (resizeRaf !== null) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = null;
      drawAllStatic();
    });
  });

  const handleMotionChange = (e) => {
    still = e.matches;
    if (still) {
      shapes[on].forEach((p, idx) => {
        cur[idx] = [...p];
      });
    }
    syncLoop();
  };

  if (typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', handleMotionChange);
  }

  // Initial render
  pick(3);
  drawAllStatic();
  syncLoop();
})();
