{
  // ===== Settings =====
  const CONFIG = {
    text: "MERRY CHRISTMAS", // capital letters A-Z
    intro: true, // false = no animation when the page loads
    fps: 15,
    snow: [60, 150, 320], // light / medium / heavy
    twinkle: 1, // speed of the twinkling lights
    wave: 1, // speed of the waving arm
    leafDark: [16, 48, 34],
    leafLit: [226, 224, 62],
    garland: [214, 184, 246],
    bow: [240, 44, 62],
    star: [255, 158, 160],
    bulbs: [
      [255, 240, 190],
      [255, 190, 200],
      [255, 214, 120],
      [190, 225, 255],
    ],
  };
  const FONT = {
    A: "010101111101101",
    B: "110101110101110",
    C: "111100100100111",
    D: "110101101101110",
    E: "111100110100111",
    F: "111100110100100",
    G: "11111000101110011111",
    H: "101101111101101",
    I: "111010010010111",
    J: "001001001101111",
    K: "101110100110101",
    L: "100100100100111",
    M: "1000111011101011000110001",
    N: "10011101101110011001",
    O: "111101101101111",
    P: "111101111100100",
    Q: "01101001100110100101",
    R: "110101110101101",
    S: "111100111001111",
    T: "111010010010010",
    U: "101101101101111",
    V: "101101101101010",
    W: "1000110001101011101110001",
    X: "101101010101101",
    Y: "101101010010010",
    Z: "111001010100111",
  };

  // ===== Helpers =====
  const $ = (id) => document.getElementById(id),
    cv = $("c"),
    g = cv.getContext("2d");
  const hash = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const mix = (a, b, t) =>
    a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));
  const smooth = (x, a, b) => {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  const css = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  const pick = (s, n) => s[Math.min(s.length - 1, Math.floor(n * s.length))];
  const WHITE = [255, 255, 255],
    CORE_W = 78,
    CORE_H = 64,
    HORIZON = 45,
    TOP = 10,
    BASE = 51;

  let W,
    H,
    fs,
    cw,
    cols,
    rows,
    ox,
    oy,
    dpr,
    back,
    buf,
    flakes = [],
    level = 1,
    wind = 0,
    t = 0;

  // ===== Intro: same order and times as in the 3D version =====
  // it = clock in seconds, runs on real time so slow devices do not stretch it.
  // DONE makes every intro term exactly 0 or 1.
  const DONE = Infinity,
    DARK = [3, 5, 19],
    FLAKE = [204, 219, 255],
    EDGE = [219, 230, 255];
  let it =
      CONFIG.intro && !matchMedia("(prefers-reduced-motion:reduce)").matches
        ? 0
        : DONE,
    t0 = 0,
    warmSnow = []; // snow coloured by the tree lights: [cell, character, cold, warm]
  const lights = () => smooth(it, 1.35, 2.45);
  // How far the light in a row is on. Rows are turned into heights of the 3D tree
  const lit = (r) =>
    smooth(
      0.4 + lights() * 8.6 - 0.63 - ((BASE - r) / (BASE - TOP)) * 6.1,
      0,
      0.3,
    );
  // Cells settle from the bottom up, with a loose edge of snow characters
  function settle() {
    const rv = Math.min(1, it / 1.6) * 1.32;
    for (let r = 0; r < rows; r++)
      for (let x = 0; x < cols; x++) {
        const y = rows - 1 - r,
          u = x / cols,
          drift = 0.05 * Math.sin(u * 9) + 0.03 * Math.sin(u * 23 + 2),
          d = rv - y / rows - drift - hash(x, y) * 0.16,
          i = r * cols + x;
        if (d < 0) {
          const k = Math.floor(rv * 22),
            flake =
              d > -0.45 && hash(x + k, y + k) > 0.975 + 0.02 * (-d / 0.45);
          buf[i] = [flake ? "*" : " ", FLAKE, DARK];
        } else if (d < 0.07) {
          const k = Math.floor(rv * 40),
            q = buf[i];
          buf[i] = [
            String.fromCharCode(65 + Math.floor(hash(x + k, y + k) * 58)),
            mix(EDGE, q ? q[1] : [120, 135, 205], d / 0.07),
            q && q[2],
          ];
        }
      }
  }

  // ===== Christmas tree: computed once =====
  const half = (r) => {
    const d = r - TOP;
    return 1.5 + d * 0.54 + ((d % 8) / 8) * 5;
  };
  const bulbs = [],
    balls = [],
    bows = [
      [-7, 23],
      [9, 27],
      [-14, 35],
      [3, 37],
      [16, 44],
      [-18, 47],
    ];
  for (let r = TOP + 3, i = 0; r < BASE; r += 2, i++) {
    const w = half(r) - 2,
      n = Math.max(1, Math.round(w / 6));
    for (let k = 0; k < n; k++) {
      const x = Math.round(-w + ((k + 0.2 + hash(i, k) * 0.6) * 2 * w) / n);
      (hash(k + 9, i) < 0.7 ? bulbs : balls).push({
        x,
        r,
        c: CONFIG.bulbs[Math.floor(hash(i, k + 5) * 4)],
        p: hash(k, i) * 6.3,
        s: 1 + hash(i + 3, k) * 2.2,
      });
    }
  }
  const leaves = [];
  for (let r = TOP; r <= BASE; r++) {
    const w = half(r) + hash(r, 7) * 1.5;
    for (let x = -Math.floor(w); x <= w; x++) {
      const n = hash(x, r),
        u = x / w;
      let garland = false;
      for (const y0 of [17, 25, 34, 43])
        garland ||= Math.abs(r - (y0 + u * 2.6 + 2.2 * (1 - u * u))) < 0.95;
      const near = [];
      bulbs.forEach((b, i) => {
        const d = ((x - b.x) * 0.6) ** 2 + (r - b.r) ** 2;
        if (d < 20) near.push([i, Math.exp(-d / 5)]);
      });
      const edge = w - Math.abs(x) < 1.4;
      leaves.push({
        x,
        r,
        n,
        garland,
        near,
        ch: garland
          ? pick("@%&*#", n)
          : edge
            ? x < 0
              ? "/"
              : "\\"
            : pick(x < 0 ? "/;^/*%;" : "\\;^\\*%;", n),
      });
    }
  }

  // ===== Drawing into the buffer =====
  // bg = background colour of the cell. Without it, the cell keeps the one it has.
  const put = (x, y, ch, c, bg) => {
    x = Math.round(x) + ox;
    y = Math.round(y) + oy;
    if (x >= 0 && x < cols && y >= 0 && y < rows) {
      const i = y * cols + x;
      buf[i] = [ch, c, bg || buf[i]?.[2]];
    }
  };
  const str = (x, y, s, c, bg) => {
    [...s].forEach((ch, i) => ch !== " " && put(x + i, y, ch, c, bg));
  };

  function tree() {
    const glow = bulbs.map(
      (b) =>
        (0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * b.s * CONFIG.twinkle + b.p))) *
        lit(b.r),
    );
    for (let r = BASE + 1; r < BASE + 4; r++)
      for (let x = -3; x <= 3; x++)
        put(x, r, pick("|H#|", hash(x, r)), [168, 108, 68], [66, 38, 30]);
    for (const l of leaves) {
      let s = 0;
      for (const [i, k] of l.near) s += k * glow[i];
      if (l.garland) {
        const sh = 0.5 + 0.5 * Math.sin(l.x * 0.35 + l.r * 0.5 - t * 2.4);
        put(
          l.x,
          l.r,
          l.ch,
          mix(
            mix(CONFIG.garland, [118, 100, 190], 0.6 - s * 0.5),
            WHITE,
            sh * sh * 0.8,
          ),
          [84, 66, 140],
        );
      } else
        put(
          l.x,
          l.r,
          l.ch,
          mix([34, 92, 58], CONFIG.leafLit, l.n * 0.16 + s * 0.8),
          mix(CONFIG.leafDark, [112, 116, 26], s * 0.6 - 0.08),
        );
    }
    balls.forEach((b) => {
      put(b.x, b.r, "(", [205, 88, 110]);
      put(b.x + 1, b.r, "O", [255, 178, 186]);
      put(b.x + 2, b.r, ")", [205, 88, 110]);
    });
    bulbs.forEach((b, i) =>
      put(
        b.x,
        b.r,
        glow[i] > 0.75 ? "@" : glow[i] > 0.45 ? "o" : ".",
        mix(
          mix(b.c, [90, 70, 50], 0.5),
          WHITE.map((v, k) => (v + b.c[k]) / 2),
          glow[i],
        ),
      ),
    );
    for (const [x, r] of bows) {
      str(x - 3, r, "{#\\o/#}", [255, 120, 130], [176, 18, 42]);
      str(x - 2, r + 1, "// \\\\", CONFIG.bow, [110, 12, 34]);
    }
    // Eight-pointed star
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.6),
      starOn = smooth(it, 2.35, 2.6),
      flash = Math.exp(-Math.max(0, it - 2.6) * 3) * starOn,
      R = 4.6 + pulse * 1.1 + flash * 1.4;
    for (let y = -6; y <= 6; y++)
      for (let x = -10; x <= 10; x++) {
        const X = x * 0.6,
          d = Math.hypot(X, y),
          a = Math.atan2(y, X),
          ray = Math.abs(Math.cos(a * 4)),
          lim = R * (0.38 + 0.62 * ray ** 5);
        if (d > lim) continue;
        let c = mix(CONFIG.star, WHITE, pulse * 0.75 + (1.6 - d) * 0.3 + flash);
        if (starOn < 1) c = mix([74, 56, 92], c, starOn);
        put(x, TOP - 4 + y, d < 1.4 ? "@" : d < lim * 0.6 ? "#" : "*", c);
      }
  }

  function ball(cx, cy, R) {
    for (let y = -Math.ceil(R); y <= R; y++)
      for (let x = -Math.ceil(R / 0.6); x <= R / 0.6; x++) {
        const X = (x * 0.6) / R,
          Y = y / R,
          d = X * X + Y * Y;
        if (d > 1) continue;
        const l = Math.max(0, -X * 0.55 - Y * 0.5 + Math.sqrt(1 - d) * 0.67); // light comes from the tree on the left
        put(
          cx + x,
          cy + y,
          pick("+*%#@@", l * 0.92 + hash(x, y) * 0.1),
          mix([138, 146, 224], [255, 252, 246], l * 1.15),
          mix([70, 76, 156], [206, 204, 236], l * 1.05),
        );
      }
  }
  function line(x, y, a, len, c) {
    const ch =
      Math.abs(Math.sin(a)) > 0.85
        ? "|"
        : Math.abs(Math.sin(a)) < 0.3
          ? "-"
          : Math.sin(a) * Math.cos(a) < 0
            ? "/"
            : "\\";
    for (let i = 0; i <= len; i += 0.5)
      put(x + (Math.cos(a) * i) / 0.6, y + Math.sin(a) * i, ch, c);
    const ex = x + (Math.cos(a) * len) / 0.6,
      ey = y + Math.sin(a) * len;
    put(ex - 1, ey - 1, "\\", c);
    put(ex, ey - 1, "|", c);
    put(ex + 1, ey - 1, "/", c);
  }
  function snowman() {
    const x = 27,
      sway = Math.sin(t * 1.3) * 0.8,
      wood = [226, 160, 104],
      hx = x + sway;
    line(x + 6, 40, -0.95 + Math.sin(t * 6 * CONFIG.wave) * 0.42, 5.5, wood);
    ball(x, 50, 6.2);
    ball(x, 40.5, 4.7);
    line(x - 6, 41, 2.75, 3, wood);
    ball(hx, 33, 3.7);
    // Scarf
    const red = CONFIG.bow,
      dk = mix(red, [90, 0, 30], 0.35);
    for (let i = -6; i <= 6; i++) {
      put(x + i, 36.6, i % 3 ? "#" : "=", i % 3 ? red : WHITE, [140, 14, 40]);
      if (Math.abs(i) < 6) put(x + i, 37.6, "%", red, dk);
    }
    for (let i = 0; i < 6; i++) {
      const f = Math.sin(t * 5 - i * 0.8) * i * 0.28 + i * 0.35 * (1 + wind);
      for (let k = 0; k < 3; k++)
        put(
          x + 4 + f + k,
          38 + i,
          i === 5 ? '"' : i % 2 ? "#" : "=",
          i % 2 ? red : WHITE,
          [140, 14, 40],
        );
    }
    // Face
    const blink = t % 3.8 < 0.18,
      coal = [14, 14, 40];
    for (const e of [-3, 1]) {
      str(hx + e, 32, blink ? "--" : "@@", coal);
    }
    str(hx - 5, 33, "<===", [255, 140, 26]);
    str(hx - 3, 35, "\\____/", coal);
    for (const b of [39.6, 42]) str(x - 1, b, "()", coal);
    // Hat
    const hat = [98, 92, 158];
    str(hx - 7, 30, "===============", mix(hat, WHITE, 0.4), [52, 46, 104]);
    for (let r = 25; r < 30; r++)
      for (let i = -4; i <= 4; i++)
        put(
          hx + i,
          r,
          r === 29 ? "#" : pick("HM#", hash(i, r)),
          r === 29 ? red : mix(hat, WHITE, i < -2 ? 0.4 : 0.1),
          r === 29 ? [140, 14, 40] : [44, 38, 92],
        );
  }

  function banner() {
    const s = CONFIG.text,
      wid = (L) => (FONT[L] ? FONT[L].length / 5 : 2);
    let x0 = 1 - Math.floor([...s].reduce((a, L) => a + wid(L) + 1, 0) / 2);
    [...s].forEach((L, i) => {
      const f = FONT[L],
        w = wid(L),
        x = x0;
      x0 += w + 1;
      if (!f) return;
      const k = 0.5 + 0.5 * Math.sin(t * 2 - i * 0.55),
        c = mix(i % 2 ? [255, 196, 206] : [255, 224, 130], WHITE, k * 0.8);
      [...f].forEach(
        (b, j) =>
          b === "1" &&
          put(
            x + (j % w),
            58 + Math.floor(j / w),
            "#",
            c,
            mix(c, [70, 50, 120], 0.45),
          ),
      );
    });
  }

  // ===== Static backdrop: pine forest and snowy ground =====
  function backdrop() {
    buf = new Array(cols * rows);
    warmSnow = [];
    for (let y = -oy; y < HORIZON; y++)
      for (let x = -ox; x < cols - ox; x++)
        if (hash(x, y) > 0.993) put(x, y, ".", [120, 135, 205]);
    for (let layer = 0; layer < 2; layer++)
      for (let i = -8; i < 9; i++) {
        const cx = i * 15 + layer * 8 + hash(i, layer) * 6,
          h = 25 + hash(i, layer + 4) * 12,
          top = HORIZON + layer * 2 - h;
        for (let r = 0; r < h; r++) {
          const w = 1 + r * 0.3 + (r % 5) * 0.9;
          for (let x = -Math.floor(w); x <= w; x++) {
            const n = hash(x + cx, r),
              lit = r % 5 > 2 && n > 0.35;
            put(
              cx + x,
              top + r,
              lit ? pick('"*^', n) : pick(":;.", n),
              mix(
                lit ? [84, 104, 176] : [28, 42, 92],
                [16, 26, 74],
                layer ? 0 : 0.55,
              ),
            );
          }
        }
      }
    for (let y = HORIZON; y < rows - oy; y++)
      for (let x = -ox; x < cols - ox; x++) {
        const n = hash(x, y),
          warm = Math.exp(-(((x * 0.6) / 17) ** 2 + ((y - 53) / 5) ** 2)),
          wave = Math.sin(x * 0.09 + y * 0.8) * 0.5 + 0.5;
        if (n < 0.2) {
          put(x, y, " ", WHITE);
          continue;
        }
        const ch = pick(".,~-'_", n),
          cold = mix([70, 72, 160], [150, 148, 226], wave * 0.7),
          c = mix(cold, [255, 206, 140], warm * 0.8);
        put(x, y, ch, c);
        if (warm > 0.03) warmSnow.push([(y + oy) * cols + x + ox, ch, cold, c]);
      }
    // Leave gaps behind the tree, the snowman and the text
    const base = buf,
      clock = it;
    buf = new Array(cols * rows);
    t = 0;
    it = DONE;
    tree();
    snowman();
    banner();
    it = clock;
    for (let i = 0; i < base.length; i++) if (buf[i]) base[i] = null;
    warmSnow = warmSnow.filter(([i]) => base[i]);
    back = document.createElement("canvas");
    back.width = cv.width;
    back.height = cv.height;
    const b = back.getContext("2d"),
      hy = (HORIZON + oy) * fs,
      sky = b.createLinearGradient(0, 0, 0, H);
    b.scale(dpr, dpr);
    const q = Math.max(0.01, Math.min(0.98, hy / H));
    sky.addColorStop(0, "#050a24");
    sky.addColorStop(q, "#142058");
    sky.addColorStop(q + 0.01, "#262a6c");
    sky.addColorStop(1, "#3a3682");
    b.fillStyle = sky;
    b.fillRect(0, 0, W, H);
    paint(b, base);
  }
  function paint(c, a) {
    c.font = `700 ${fs}px "DejaVu Sans Mono",Menlo,Consolas,monospace`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (let i = 0; i < a.length; i++) {
      const q = a[i];
      if (!q) continue;
      if (q[2]) {
        c.fillStyle = css(q[2]);
        c.fillRect(
          (i % cols) * cw,
          Math.floor(i / cols) * fs,
          cw + 0.6,
          fs + 0.6,
        );
      }
      if (q[0] === " ") continue;
      c.fillStyle = css(q[1]);
      c.fillText(
        q[0],
        ((i % cols) + 0.5) * cw,
        (Math.floor(i / cols) + 0.5) * fs,
      );
    }
  }

  // ===== Snow =====
  function seed() {
    flakes = Array.from(
      {
        length: Math.round(
          CONFIG.snow[level] * Math.max(0.7, Math.min(2, cols / 110)),
        ),
      },
      () => ({
        x: Math.random() * cols,
        y: Math.random() * rows,
        z: Math.floor(Math.random() * 3),
        p: Math.random() * 6.3,
      }),
    );
  }
  function snowfall(front, dt) {
    for (const f of flakes) {
      if ((f.z === 2) !== front) continue;
      f.y += (3 + f.z * 3.5) * dt;
      f.x += (Math.sin(t * 1.4 + f.p) * 1.5 + wind * (14 + f.z * 12)) * dt;
      if (f.y >= rows) {
        f.y = 0;
        f.x = Math.random() * cols;
      }
      f.x = (f.x + cols) % cols;
      put(
        f.x - ox,
        f.y - oy,
        ".+*"[f.z],
        [[140, 155, 220], [205, 214, 250], WHITE][f.z],
      );
    }
  }
  function frame(dt) {
    t += dt;
    wind *= Math.exp(-dt * 0.9);
    buf = new Array(cols * rows);
    snowfall(false, dt);
    tree();
    snowman();
    banner();
    snowfall(true, dt);
    if (it < DONE) {
      // The snow around the tree turns warm together with the lights
      const k = lights();
      for (const [i, ch, cold, c] of warmSnow)
        if (!buf[i]) buf[i] = [ch, mix(cold, c, k)];
      settle();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(back, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint(g, buf);
  }
  function resize() {
    W = innerWidth;
    H = innerHeight;
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = W * dpr;
    cv.height = H * dpr;
    fs = Math.max(5, Math.min(W / (CORE_W * 0.6), H / CORE_H));
    cw = fs * 0.6;
    cols = Math.ceil(W / cw);
    rows = Math.ceil(H / fs);
    ox = Math.round(cols / 2) - 5;
    oy = Math.round((Math.floor(H / fs) - CORE_H) * 0.7);
    // Row 58 is the top row of the text
    const box = fitTag();
    autoOpen(box, box.bottom > (58 + oy) * fs);
    const keep = t;
    backdrop();
    t = keep;
    seed();
    frame(0);
  }

  // ===== Controls =====
  let on = !matchMedia("(prefers-reduced-motion:reduce)").matches,
    last = 0;
  // ===== Menu: a gift tag =====
  const menu = $("menu"),
    tag = menu.querySelector(".tag");
  const open = (v) => {
    menu.dataset.open = v;
    $("show").setAttribute("aria-expanded", v);
  };
  const swing = () => {
    menu.classList.remove("swing");
    void menu.offsetWidth;
    menu.classList.add("swing");
  };
  const hide = () => {
    open(false);
    $("show").focus({ preventScroll: true });
  };
  $("show").onclick = () => {
    open(true);
    swing();
    $("hide").focus({ preventScroll: true });
  };
  $("hide").onclick = hide;
  menu.onkeydown = (e) => {
    if (e.key === "Escape" && menu.dataset.open === "true") hide();
  };
  // Shrinks the whole open tag when the window is lower than the tag.
  // Returns the place the open tag takes on screen, also while it is folded.
  const fitTag = () => {
    const was = menu.dataset.open;
    menu.dataset.open = true;
    const w = tag.offsetWidth / 2,
      h = tag.offsetHeight,
      // 4px of room, because the tag hangs at a slight angle
      fit = Math.min(1, (innerHeight - 4) / h);
    tag.style.scale = fit;
    menu.dataset.open = was;
    // Worked out for the resting angle of 1.5deg, because the tag may be moving
    const s = Math.sin(Math.PI / 120),
      c = Math.cos(Math.PI / 120);
    return {
      right: menu.offsetLeft + w + (w * c + h * s) * fit,
      bottom: (h * c + w * s) * fit,
      tall: fit < 1,
    };
  };
  // The tag starts open from 640px up, unless it is taller than the window or
  // covers the text. Resizing only changes it when the answer changes.
  let auto;
  const autoOpen = (box, covers) => {
    const v = innerWidth >= 640 && !box.tall && !covers;
    if (v !== auto) open((auto = v));
  };
  // Intro: the tag waits above the window, then drops in and swings to rest
  const land = () => {
    delete menu.dataset.intro;
    menu.style.animationPlayState = "";
  };
  menu.onanimationend = (e) => {
    if (e.animationName === "drop") land();
  };
  // Ends the drop at once. A press on the moving tag itself only stops it until
  // the press is over, so that the button does not jump away from the pointer.
  const skipDrop = (e) => {
    if (e.type !== "pointerdown" || !menu.contains(e.target)) return land();
    menu.style.animationPlayState = "paused";
    const up = () => setTimeout(land, 300);
    addEventListener("click", land, { once: true });
    addEventListener("pointerup", up, { once: true });
    addEventListener("pointercancel", up, { once: true });
  };
  const options = (name, current, set) =>
    document.getElementsByName(name).forEach((r, i) => {
      r.checked = i === current;
      r.onchange = () => set(i);
    });

  const label = () => ($("play").textContent = on ? "Pause" : "Play");
  $("play").onclick = () => {
    on = !on;
    label();
  };
  options("snow", level, (i) => {
    level = i;
    seed();
    frame(0);
  });
  cv.onpointerdown = (e) => {
    wind = e.clientX < W / 2 ? 1.6 : -1.6;
  };
  const skip = (e) => {
    if (menu.dataset.intro) skipDrop(e);
    if (it === DONE) return;
    it = DONE;
    frame(0);
  };
  const loop = (n) => {
    requestAnimationFrame(loop);
    const d = n - last;
    if (d < 1000 / CONFIG.fps - 2) return;
    last = n;
    if (it < DONE) {
      t0 = t0 || n;
      it = (n - t0) / 1000;
      if (it >= 2.5 && menu.dataset.intro) menu.dataset.intro = "drop";
      if (it >= 4) it = DONE;
    }
    if (on) frame(Math.min(0.1, d / 1000));
  };
  const build = () => {
    label();
    resize();
    $("msg").remove();
    if (it === DONE) land();
    addEventListener("resize", resize);
    // Any press ends the intro and still does its own work
    for (const k of ["pointerdown", "keydown", "wheel"])
      addEventListener(k, skip, { capture: true, passive: true });
    requestAnimationFrame(loop);
  };
  // The second frame is the first moment when the loading star is sure to be
  // running. A tab in the background has no frames, so it builds right away.
  if (document.hidden) build();
  else requestAnimationFrame(() => requestAnimationFrame(build));
}
