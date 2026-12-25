{
  // ===== Settings =====
  const CONFIG = {
    text: "MERRY CHRISTMAS",
    intro: true, // false = no animation when the page loads
    detail: 2, // detail level at the start: 0 = Normal, 1 = High, 2 = Ultra
    cell: [7, 4, 3], // character width (px): normal / high / ultra
    snow: [500, 1600, 4000],
    fps: 30,
    bulbs: 230,
    ornaments: 70,
    bows: 15,
    bulbColors: ["#ffd27a", "#ffe9c0", "#ff9fb0", "#ffc24a"],
    ornamentColors: ["#e8364f", "#ffb7c6", "#f4c04e", "#b48cf0"],
  };
  // Block letters for the sign, A-Z. Each string is 5 rows of 0/1, top row first.
  const FONT = {
    A: "01101001111110011001",
    B: "11101001111010011110",
    C: "01111000100010000111",
    D: "11101001100110011110",
    E: "11111000111010001111",
    F: "11111000111010001000",
    G: "01111000101110010111",
    H: "10011001111110011001",
    I: "11111",
    J: "00110001000110010110",
    K: "10011010110010101001",
    L: "10001000100010001111",
    M: "1000111011101011000110001",
    N: "1000111001101011001110001",
    O: "01101001100110010110",
    P: "11101001111010001000",
    Q: "01101001100110110111",
    R: "11101001111010101001",
    S: "01111000011000011110",
    T: "1111100100001000010000100",
    U: "10011001100110010110",
    V: "1000110001100010101000100",
    W: "1000110001101011101110001",
    X: "1000101010001000101010001",
    Y: "1000101010001000010000100",
    Z: "11110001011010001111",
  };
  const $ = (id) => document.getElementById(id),
    cv = $("c");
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

  const start = () => {
    const T = THREE,
      PI = Math.PI,
      V = (x, y, z) => new T.Vector3(x, y, z),
      C = (c) => new T.Color(c).convertSRGBToLinear();
    let sd = 7;
    const rnd = () => {
        sd = (sd * 16807) % 2147483647;
        return sd / 2147483647;
      },
      rr = (a, b) => a + rnd() * (b - a);
    const renderer = new T.WebGLRenderer({
      canvas: cv,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    const scene = new T.Scene(),
      // near = 1: the ASCII pass has a 16-bit depth buffer, and a smaller value
      // makes the thin layers of the sign flicker through each other
      cam = new T.PerspectiveCamera(35, 1, 1, 200);
    scene.fog = new T.Fog("#101b52", 18, 50);
    const U = {
      t: { value: 0 },
      ph: { value: V(1, 1, 1) },
      wind: { value: 0 },
      px: { value: 1 },
      lit: { value: 9 }, // height up to which the tree lights are on
    };

    // Adds a glow term to the standard material
    let key = 0;
    const patch = (m, decl, vert, emit) => {
      const k = "p" + key++;
      m.customProgramCacheKey = () => k;
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, { uT: U.t, uPh: U.ph, uLit: U.lit });
        s.vertexShader =
          "uniform float uT,uLit;uniform vec3 uPh;varying vec3 vE;\n" +
          decl +
          s.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\n" + vert,
          );
        s.fragmentShader =
          "varying vec3 vE;\n" +
          s.fragmentShader.replace(
            "#include <emissivemap_fragment>",
            "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=" +
              emit +
              ";",
          );
      };
      return m;
    };
    const add = (o, x = 0, y = 0, z = 0, p = scene) => {
      o.position.set(x, y, z);
      p.add(o);
      return o;
    };
    const mesh = (geo, mat, x, y, z, p) => {
      const m = new T.Mesh(geo, mat);
      m.castShadow = m.receiveShadow = true;
      return add(m, x, y, z, p);
    };
    const std = (color, o = {}) =>
      new T.MeshStandardMaterial({ color, roughness: 0.8, ...o });
    const dummy = new T.Object3D();
    const tris = (list, normals) => {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(list, 3));
      if (normals)
        g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
      else g.computeVertexNormals();
      return g;
    };

    // ===== Lights =====
    scene.add(new T.HemisphereLight("#7f92f0", "#4a4590", 0.55));
    const moonL = add(new T.DirectionalLight("#b9c8ff", 0.85), -7, 12, 9);
    moonL.castShadow = true;
    moonL.shadow.mapSize.set(2048, 2048);
    Object.assign(moonL.shadow.camera, {
      left: -8,
      right: 8,
      top: 9,
      bottom: -6,
      far: 40,
    });
    moonL.shadow.bias = -0.0006;
    moonL.shadow.normalBias = 0.03;
    const warm = [
      add(new T.PointLight("#ffc070", 1.5, 9, 2), 1.7, 2.6, 2.7),
      add(new T.PointLight("#ffb060", 1.2, 8, 2), -2.2, 1.2, 2.8),
      add(new T.PointLight("#ffb060", 1, 8, 2), 0, 1.2, -3),
    ];
    const starL = add(new T.PointLight("#ffc4cc", 1, 6, 2), 0, 7.1, 0.8);

    // ===== Sky, moon, stars =====
    scene.add(
      new T.Mesh(
        new T.SphereGeometry(110, 32, 24),
        new T.ShaderMaterial({
          side: T.BackSide,
          depthWrite: false,
          vertexShader:
            "varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader:
            "varying float h;void main(){vec3 c=mix(vec3(.012,.024,.115),vec3(.0015,.003,.022),smoothstep(-.02,.5,h));gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}",
        }),
      ),
    );
    const dots = (n, f, size, color, op, blend) => {
      // Soft points of light
      const p = [],
        a = [];
      for (let i = 0; i < n; i++) {
        const q = f(i);
        p.push(q[0], q[1], q[2]);
        a.push(...(q[3] || [1, 1, 1, 0]));
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("a", new T.Float32BufferAttribute(a, 4));
      const m = new T.Points(
        g,
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: blend || T.AdditiveBlending,
          uniforms: {
            uPh: U.ph,
            uT: U.t,
            uLit: U.lit,
            px: U.px,
            s: { value: size },
            o: { value: op },
          },
          vertexShader:
            "attribute vec4 a;uniform vec3 uPh;uniform float px,s,uT,uLit;varying vec3 c;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;float k=a.w<.5?.7+.3*sin(uT*2.+position.x*9.):a.w<1.5?uPh.x:a.w<2.5?uPh.y:uPh.z;if(a.w>.5)k*=smoothstep(0.,.3,uLit-position.y);c=a.rgb*k;gl_PointSize=s*px/-v.z;}",
          fragmentShader:
            "uniform float o;varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float g=pow(max(0.,1.-d),2.2);gl_FragColor=vec4(c,g*o);\n#include <encodings_fragment>\n}",
        }),
      );
      m.frustumCulled = false;
      scene.add(m);
      return m;
    };
    dots(
      700,
      () => {
        const a = rr(0, 2 * PI),
          y = rr(0.08, 1),
          r = Math.sqrt(1 - y * y);
        return [
          Math.cos(a) * r * 95,
          y * 95,
          Math.sin(a) * r * 95,
          [0.75, 0.82, 1, 0],
        ];
      },
      1.1,
      0,
      1,
    );
    add(
      new T.Mesh(
        new T.SphereGeometry(3.4, 32, 24),
        new T.MeshBasicMaterial({ color: "#f4efdc", fog: false }),
      ),
      -27,
      33,
      -70,
    );
    dots(1, () => [-27, 33, -69, [0.5, 0.6, 1, 0]], 34, 0, 0.5);

    // ===== Snowy ground =====
    const gh = (x, z) => {
      const d = Math.hypot(x, z),
        k = T.MathUtils.smoothstep(d, 4, 16);
      return (
        (Math.sin(x * 0.32 + 1) * Math.cos(z * 0.27) * 0.9 +
          Math.sin(x * 0.11 - z * 0.16) * 1.3) *
          k +
        Math.sin(x * 1.3 + z) * Math.cos(z * 1.7 - x * 0.4) * 0.05
      );
    };
    {
      const g = new T.PlaneGeometry(130, 130, 220, 220);
      g.rotateX(-PI / 2);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++)
        p.setY(i, gh(p.getX(i), p.getZ(i)) + (rnd() - 0.5) * 0.025);
      g.computeVertexNormals();
      const m = mesh(g, std("#8f9be6", { roughness: 0.95 }));
      m.castShadow = false;
    }

    // ===== Pine forest =====
    {
      const pos = [],
        col = [],
        dark = C("#12304a"),
        lit = C("#c9d6ff"),
        N = 22,
        tri = (a, b, c, ca, cb, cc) => {
          pos.push(...a, ...b, ...c);
          for (const q of [ca, cb, cc]) col.push(q.r, q.g, q.b);
        };
      for (let l = 0; l < 11; l++) {
        const y = 0.8 + l * 0.72,
          R = 2.1 * (1 - l / 11.6),
          top = [0, y + 1.25, 0];
        for (let i = 0; i < N; i++) {
          const pt = (j) => {
            const a = ((j % N) / N) * 2 * PI + l,
              r =
                R *
                (j % 2 ? 1 : 0.6) *
                (0.85 + 0.3 * Math.abs(Math.sin((j % N) * 7.3 + l)));
            return [Math.cos(a) * r, y - r * 0.22, Math.sin(a) * r];
          };
          const a = pt(i),
            b = pt(i + 1),
            m = i % 2 ? a : b,
            mid = (q) => [q[0] * 0.5, y + 0.5, q[2] * 0.5],
            snow = dark
              .clone()
              .lerp(lit, 0.35 + 0.5 * Math.abs(Math.sin(i * 3.1 + l * 1.7)));
          tri(top, mid(b), mid(a), dark, snow, snow);
          tri(mid(a), mid(b), b, snow, snow, dark);
          tri(mid(a), b, a, snow, dark, dark);
        }
      }
      const g = tris(pos);
      g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
      const n = 150,
        im = new T.InstancedMesh(
          g,
          std("#fff", { vertexColors: true, side: T.DoubleSide, roughness: 1 }),
          n,
        );
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996,
          r = 10.5 + 24 * Math.sqrt(i / n) + rr(-0.8, 0.8),
          x = Math.cos(a) * r,
          z = Math.sin(a) * r - 1,
          s = rr(0.75, 1.35);
        const front = z > 5 ? 0 : 1;
        dummy.position.set(x, gh(x, z) - 0.3, z);
        dummy.rotation.set(0, rr(0, 6), 0);
        dummy.scale.set(s * front, s * rr(0.95, 1.25) * front, s * front);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      }
      scene.add(im);
    }

    // ===== Christmas tree =====
    const Y0 = 0.75,
      Y1 = 6.75,
      RAD = (t) => 2.65 * Math.pow(1 - t, 0.88) + 0.04,
      surf = (t, a, o = 0) =>
        V(
          Math.cos(a) * (RAD(t) + o),
          Y0 + (Y1 - Y0) * t - 0.12,
          Math.sin(a) * (RAD(t) + o),
        );
    const spread = (n, off, o) =>
      Array.from({ length: n }, (_, i) => {
        const t = 1 - Math.sqrt(1 - ((i + 0.5) / n) * 0.97);
        return {
          p: surf(t, i * 2.39996 + off, o),
          t,
          a: i * 2.39996 + off,
          g: i % 3,
        };
      });
    const bulbs = spread(CONFIG.bulbs, 0, 0.1).map((b, i) => ({
      ...b,
      c: C(CONFIG.bulbColors[(i % 7) % 4]),
    }));
    mesh(
      new T.CylinderGeometry(0.26, 0.36, 1.5, 14),
      std("#5a3823"),
      0,
      0.5,
      0,
    );
    {
      const p = [],
        nn = [],
        needle = (z, dx, dy, l) => {
          const w = 0.018;
          p.push(-w, 0, z, w, 0, z, dx * l, dy * l, z + l * 0.75);
          for (let k = 0; k < 3; k++) nn.push(dx * 0.5, 0.75, 0.45);
        };
      for (let i = 0; i < 26; i++) {
        const z = i / 26,
          l = 0.3 * (1 - z * 0.45);
        needle(z, 1, 0.05, l);
        needle(z, -1, 0.05, l);
        needle(z + 0.02, i % 2 ? 0.5 : -0.5, 0.75, l * 0.75);
      }
      p.push(-0.02, 0, 0, 0.02, 0, 0, 0, 0, 1.15);
      nn.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      const F = [],
        LV = 34;
      for (let l = 0; l < LV; l++) {
        const t = l / LV,
          R = RAD(t) * (0.86 + 0.16 * ((l % 4) / 3)),
          n = Math.round(7 + 25 * (1 - t));
        for (let b = 0; b < n; b++) {
          const a = ((b + rnd() * 0.5) / n) * 2 * PI + l * 1.7,
            y = Y0 + (Y1 - Y0) * t,
            k = Math.max(2, Math.round(R * 2.2));
          for (let j = 0; j < k; j++) {
            const f = (j + 0.75) / k,
              r = R * f - 0.2;
            F.push({
              x: Math.cos(a) * r,
              y: y + 0.28 * (1 - f) - f * f * 0.16,
              z: Math.sin(a) * r,
              a: a + (j === k - 1 ? 0 : j % 2 ? 0.65 : -0.65) + rr(-0.15, 0.15),
              s: (0.4 + 0.32 * (1 - t)) * rr(0.85, 1.15),
              f,
              tilt: rr(0.0, 0.3),
            });
          }
        }
      }
      for (let i = 0; i < 26; i++)
        F.push({
          x: 0,
          y: Y1 - 0.25 + rnd() * 0.3,
          z: 0,
          a: i * 2.4,
          s: 0.3,
          f: 1,
          tilt: rr(-1.1, -0.2),
        });
      const g = tris(p, nn),
        glow = new Float32Array(F.length * 3),
        im = new T.InstancedMesh(g, null, F.length),
        c = new T.Color(),
        d1 = C("#0d5030"),
        d2 = C("#2f9444"),
        sn = C("#dfe8ff");
      F.forEach((q, i) => {
        dummy.position.set(q.x, q.y, q.z);
        dummy.rotation.set(q.tilt, PI / 2 - q.a, 0, "YXZ");
        dummy.scale.setScalar(q.s);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        c.copy(d1)
          .lerp(d2, rnd())
          .multiplyScalar(0.3 + 0.8 * q.f * q.f);
        if (q.f > 0.8 && rnd() < 0.1) c.lerp(sn, 0.6);
        im.setColorAt(i, c);
        const X = q.x + Math.cos(q.a) * q.s * 0.5,
          Z = q.z + Math.sin(q.a) * q.s * 0.5;
        for (const b of bulbs) {
          const D = (X - b.p.x) ** 2 + (q.y - b.p.y) ** 2 + (Z - b.p.z) ** 2;
          if (D < 0.9) glow[i * 3 + b.g] += Math.exp(-D / 0.13);
        }
      });
      g.setAttribute("glow", new T.InstancedBufferAttribute(glow, 3));
      im.material = patch(
        std("#fff", { side: T.DoubleSide, roughness: 0.75 }),
        "attribute vec3 glow;\n",
        "float gl=dot(glow,uPh)*smoothstep(0.,.5,uLit-instanceMatrix[3].y);vE=vec3(.30,.40,.035)*gl*(.35+.65*position.z);",
        "vE",
      );
      im.castShadow = im.receiveShadow = true;
      scene.add(im);
    }

    // Garland: fluffy tinsel wound in a spiral
    {
      const p = [];
      for (let i = 0; i < 20; i++) {
        const d = V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize(),
          s = V(rr(-1, 1), rr(-1, 1), rr(-1, 1))
            .cross(d)
            .normalize()
            .multiplyScalar(0.014),
          l = rr(0.11, 0.19);
        p.push(-s.x, -s.y, -s.z, s.x, s.y, s.z, d.x * l, d.y * l, d.z * l);
      }
      const n = 1150,
        g = tris(p),
        im = new T.InstancedMesh(g, null, n),
        at = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const u = 1 - Math.sqrt(1 - i / n),
          t = 0.03 + u * 0.92,
          a = Math.pow(t, 0.9) * 2 * PI * 5.2 + 2.6,
          q = surf(t, a, 0.1);
        q.y += Math.sin(a * 5) * 0.05;
        dummy.position.copy(q);
        dummy.rotation.set(rr(0, 6), rr(0, 6), 0);
        dummy.scale.setScalar(0.75 + 0.45 * (1 - t));
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        at[i] = i;
      }
      g.setAttribute("ti", new T.InstancedBufferAttribute(at, 1));
      im.material = patch(
        std("#b48cf0", { side: T.DoubleSide, roughness: 0.35, metalness: 0.2 }),
        "attribute float ti;\n",
        "float w=pow(.5+.5*sin(ti*.07-uT*2.6),6.);vE=vec3(.16,.08,.30)+vec3(.6,.45,.6)*w;",
        "vE",
      );
      scene.add(im);
    }

    // Light bulbs and their glow
    {
      const im = new T.InstancedMesh(
          new T.SphereGeometry(0.05, 10, 8),
          null,
          bulbs.length,
        ),
        g = new Float32Array(bulbs.length);
      bulbs.forEach((b, i) => {
        dummy.position.copy(b.p);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1.35, 1);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        im.setColorAt(i, b.c);
        g[i] = b.g;
      });
      im.geometry.setAttribute("gi", new T.InstancedBufferAttribute(g, 1));
      im.material = patch(
        std("#fff"),
        "attribute float gi;\n",
        "vE=instanceColor*(gi<.5?uPh.x:gi<1.5?uPh.y:uPh.z)*2.6*smoothstep(0.,.3,uLit-instanceMatrix[3].y);",
        "vE",
      );
      scene.add(im);
      dots(
        bulbs.length,
        (i) => {
          const b = bulbs[i],
            o = b.p.clone().setY(0).normalize().multiplyScalar(0.09);
          return [
            b.p.x + o.x,
            b.p.y,
            b.p.z + o.z,
            [b.c.r, b.c.g * 0.85, b.c.b * 0.7, b.g + 1],
          ];
        },
        0.55,
        0,
        0.3,
      );
    }

    // Shiny ornaments
    {
      const e = document.createElement("canvas");
      e.width = 256;
      e.height = 128;
      const x = e.getContext("2d"),
        gr = x.createLinearGradient(0, 0, 0, 128);
      gr.addColorStop(0, "#0b1650");
      gr.addColorStop(0.48, "#5a6ad0");
      gr.addColorStop(0.52, "#cfd4ff");
      gr.addColorStop(1, "#6a68b8");
      x.fillStyle = gr;
      x.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 46; i++) {
        x.fillStyle = ["#fff3c8", "#ffd080", "#ffffff"][i % 3];
        x.beginPath();
        x.arc(rr(0, 256), rr(15, 95), rr(1, 4), 0, 7);
        x.fill();
      }
      const env = new T.CanvasTexture(e);
      env.mapping = T.EquirectangularReflectionMapping;
      env.encoding = T.sRGBEncoding;
      const O = spread(CONFIG.ornaments, 1.1, 0.1),
        cap = std("#e8c060", { metalness: 0.6, roughness: 0.3 });
      const im = new T.InstancedMesh(
          new T.SphereGeometry(0.15, 24, 18),
          new T.MeshPhongMaterial({
            color: "#fff",
            specular: "#fff",
            shininess: 110,
            envMap: env,
            combine: T.MixOperation,
            reflectivity: 0.28,
          }),
          O.length,
        ),
        ic = new T.InstancedMesh(
          new T.CylinderGeometry(0.04, 0.05, 0.06, 10),
          cap,
          O.length,
        );
      O.forEach((o, i) => {
        const s = 0.75 + 0.45 * (1 - o.t);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(s);
        dummy.position.copy(o.p);
        dummy.position.y -= 0.1;
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        im.setColorAt(i, C(CONFIG.ornamentColors[i % 4]));
        dummy.position.y += 0.17 * s;
        dummy.updateMatrix();
        ic.setMatrixAt(i, dummy.matrix);
      });
      im.castShadow = true;
      scene.add(im, ic);
    }

    // Red bows
    const red = std("#e0142e", {
        side: T.DoubleSide,
        roughness: 0.4,
        emissive: "#5a0410",
      }),
      silver = std("#d5dcf0", {
        roughness: 0.35,
        metalness: 0.3,
        emissive: "#232b46",
      }),
      violet = std("#6a4fd0", { roughness: 0.4, emissive: "#160e44" });
    const loopG = new T.TorusGeometry(0.16, 0.055, 8, 24);
    loopG.scale(1.25, 0.8, 1.3);
    const tailS = new T.Shape(
        [
          [-0.05, 0],
          [0.05, 0],
          [0.13, -0.5],
          [0.06, -0.44],
          [-0.02, -0.52],
        ].map((q) => new T.Vector2(...q)),
      ),
      tailG = new T.ExtrudeGeometry(tailS, {
        depth: 0.025,
        bevelEnabled: false,
      }),
      knotG = new T.SphereGeometry(0.08, 12, 10);
    const bow = (s, mat = red) => {
      const g = new T.Group();
      for (const k of [-1, 1]) {
        const l = mesh(loopG, mat, k * 0.21, 0.03, 0, g);
        l.rotation.z = k * 0.35;
        const q = mesh(tailG, mat, k * 0.03, -0.02, -0.01, g);
        q.rotation.z = k * 0.42;
      }
      mesh(knotG, mat, 0, 0, 0.04, g);
      g.scale.setScalar(s);
      return g;
    };
    spread(CONFIG.bows, 2.0, 0.2).forEach((o) => {
      const b = bow(0.75 + 0.45 * (1 - o.t));
      b.position.copy(o.p);
      b.rotation.y = PI / 2 - o.a;
      b.rotation.x = -0.25;
      scene.add(b);
    });

    // Star on top of the tree
    const star = new T.Group();
    {
      const p = [],
        n = 16,
        pt = (i) => {
          const a = (i / n) * 2 * PI + PI / 2,
            r = i % 2 ? 0.2 : i % 4 ? 0.44 : 0.72;
          return [Math.cos(a) * r, Math.sin(a) * r, 0];
        };
      for (let i = 0; i < n; i++) {
        const a = pt(i),
          b = pt((i + 1) % n);
        p.push(0, 0, 0.17, ...a, ...b, 0, 0, -0.17, ...b, ...a);
      }
      star.m = new T.MeshStandardMaterial({
        color: "#ff9aa8",
        emissive: "#ff7f90",
        roughness: 0.25,
        metalness: 0.3,
        flatShading: true,
      });
      const a = mesh(tris(p), star.m, 0, 0, 0, star),
        b = mesh(tris(p), star.m, 0, 0, 0, star);
      b.rotation.y = PI / 2;
      b.scale.setScalar(0.8);
    }
    add(star, 0, 7.25, 0);
    const halo = dots(1, () => [0, 7.25, 0.3, [1, 0.62, 0.68, 1]], 4.2, 0, 0.6);

    // Gifts: cool tones, standing on both sides of the sign. They stay clear of
    // the tree, the snowman and the sign itself. The first two columns are the
    // places [x, z] in landscape and portrait, used by layoutSign.
    const gifts = [];
    [
      [[-2.5, 3.2], [-2.5, 4.7], 0.8, 0.65, 0.7, "#2f56c4", 0.3],
      [[-1.9, 4.0], [-2.3, 5.6], 0.55, 0.45, 0.55, "#f0e6ff", -0.35],
      [[3.3, 4.05], [3.75, 5.7], 0.6, 0.5, 0.55, "#7a55d8", 0.2],
      [[-2.95, 2.3], [-2.6, 3.75], 0.6, 0.95, 0.6, "#aab4d4", 0.7],
      [[3.95, 3.3], [4.2, 4.85], 0.55, 0.65, 0.55, "#27408f", -0.25],
    ].forEach(([wide, tall, w, h, d, c, r], i) => {
      const g = new T.Group();
      g.at = [wide, tall];
      gifts.push(g);
      mesh(
        new T.BoxGeometry(w, h, d),
        std(c, { roughness: 0.5 }),
        0,
        h / 2,
        0,
        g,
      );
      const m = i % 2 ? violet : silver;
      mesh(new T.BoxGeometry(w * 0.16, h + 0.02, d + 0.02), m, 0, h / 2, 0, g);
      mesh(new T.BoxGeometry(w + 0.02, h + 0.02, d * 0.16), m, 0, h / 2, 0, g);
      const b = bow(0.8, m);
      add(b, 0, h + 0.1, 0, g);
      b.rotation.x = -0.9;
      scene.add(g);
      g.rotation.y = r;
    });

    // ===== Snowman =====
    const man = new T.Group(),
      head = new T.Group(),
      armR = new T.Group(),
      tail = [];
    {
      const sn = std("#f6f5ff", { roughness: 0.95, emissive: "#1a1d4a" }),
        coal = std("#15151f", { roughness: 0.55 }),
        wood = std("#7a4c2c");
      const snow = (r, x, y, z, p) => {
        const g = new T.SphereGeometry(r, 64, 48),
          a = g.attributes.position,
          v = V(0, 0, 0);
        for (let i = 0; i < a.count; i++) {
          v.fromBufferAttribute(a, i);
          const k =
            1 +
            0.012 *
              (Math.sin(v.x * 9 + v.y * 5) + Math.sin(v.z * 11 - v.y * 7)) +
            0.006 * Math.sin(v.x * 31 + v.z * 27 + v.y * 29);
          a.setXYZ(i, v.x * k, v.y * k * 0.95, v.z * k);
        }
        g.computeVertexNormals();
        return mesh(g, sn, x, y, z, p);
      };
      snow(1.02, 0, 0.85, 0, man);
      snow(0.74, 0, 2.22, 0, man);
      snow(0.54, 0, 0.36, 0, head);
      add(head, 0, 2.92, 0, man);
      const on = (geo, mat, r, a, e, p, y) => {
        const m = mesh(
          geo,
          mat,
          Math.sin(a) * Math.cos(e) * r,
          y + Math.sin(e) * r * 0.95,
          Math.cos(a) * Math.cos(e) * r,
          p,
        );
        return m;
      };
      const lump = new T.IcosahedronGeometry(0.07, 1),
        lumpS = new T.IcosahedronGeometry(0.042, 1);
      on(lump, coal, 0.53, -0.36, 0.28, head, 0.36);
      on(lump, coal, 0.53, 0.36, 0.28, head, 0.36);
      head.eyes = head.children.slice(-2);
      for (let i = -3; i <= 3; i++)
        on(lumpS, coal, 0.54, i * 0.15, -0.5 + i * i * 0.028, head, 0.36);
      for (const e of [0.5, 0.12, -0.28]) on(lump, coal, 0.74, 0, e, man, 2.22);
      const cp = [];
      for (let i = 0; i <= 14; i++)
        cp.push(
          new T.Vector2(
            0.095 * (1 - i / 14) + (i % 3 ? 0 : 0.007) * (1 - i / 14),
            i * 0.043,
          ),
        );
      const nose = mesh(
        new T.LatheGeometry(cp, 16),
        std("#ff7a18", { emissive: "#5a1d00" }),
        0,
        0.36,
        0.48,
        head,
      );
      nose.rotation.x = PI / 2 - 0.06;
      // Hat
      const hat = new T.Group(),
        felt = std("#34305e", { roughness: 0.9, side: T.DoubleSide });
      mesh(
        new T.LatheGeometry(
          [
            [0, 0],
            [0.6, 0],
            [0.63, 0.03],
            [0.6, 0.06],
            [0.39, 0.06],
            [0.37, 0.3],
            [0.4, 0.68],
            [0.37, 0.72],
            [0, 0.72],
          ].map((q) => new T.Vector2(...q)),
          40,
        ),
        felt,
        0,
        0,
        0,
        hat,
      );
      mesh(
        new T.CylinderGeometry(0.385, 0.4, 0.14, 40, 1, true),
        red,
        0,
        0.14,
        0,
        hat,
      );
      mesh(new T.CylinderGeometry(0.36, 0.39, 0.05, 32), sn, 0, 0.74, 0, hat);
      for (const k of [0, 2.1, 4.2])
        mesh(
          new T.SphereGeometry(0.055, 10, 8),
          red,
          0.43 + Math.cos(k) * 0.05,
          0.16 + Math.sin(k) * 0.05,
          0.1,
          hat,
        );
      add(hat, -0.02, 0.74, -0.03, head);
      hat.rotation.z = -0.1;
      hat.rotation.x = -0.08;
      // Scarf
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 8;
      const x = c.getContext("2d");
      x.fillStyle = "#d81430";
      x.fillRect(0, 0, 64, 8);
      x.fillStyle = "#fff4f0";
      x.fillRect(0, 0, 18, 8);
      const tx = new T.CanvasTexture(c);
      tx.wrapS = T.RepeatWrapping;
      tx.repeat.x = 9;
      tx.encoding = T.sRGBEncoding;
      const tg = new T.TorusGeometry(0.47, 0.13, 14, 60);
      tg.scale(1, 1, 1.15);
      const sc = mesh(
        tg,
        std("#fff", { map: tx, emissive: "#300008" }),
        0,
        2.86,
        0,
        man,
      );
      sc.rotation.x = PI / 2;
      let par = add(new T.Group(), 0.3, 2.82, 0.5, man);
      for (let i = 0; i < 8; i++) {
        mesh(
          new T.BoxGeometry(0.24, 0.125, 0.06),
          i % 3 === 1 ? std("#fff4f0") : red,
          0,
          -0.06,
          0,
          par,
        );
        tail.push(par);
        if (i < 7) par = add(new T.Group(), 0, -0.12, 0, par);
      }
      // Twig arms
      const twig = (pts, r) =>
        new T.TubeGeometry(
          new T.CatmullRomCurve3(pts.map((q) => V(...q))),
          16,
          r,
          7,
        );
      const arm = (p) => {
        mesh(
          twig(
            [
              [0, 0, 0],
              [0.35, 0.06, 0.02],
              [0.7, 0.02, 0],
              [1.1, 0.12, 0.03],
            ],
            0.042,
          ),
          wood,
          0,
          0,
          0,
          p,
        );
        mesh(
          twig(
            [
              [1.05, 0.1, 0],
              [1.2, 0.26, 0.02],
              [1.24, 0.42, 0],
            ],
            0.026,
          ),
          wood,
          0,
          0,
          0,
          p,
        );
        mesh(
          twig(
            [
              [1.05, 0.1, 0],
              [1.28, 0.17, 0],
              [1.46, 0.26, 0.03],
            ],
            0.026,
          ),
          wood,
          0,
          0,
          0,
          p,
        );
        mesh(
          twig(
            [
              [1.05, 0.1, 0],
              [1.26, 0.04, 0.05],
              [1.42, -0.02, 0.06],
            ],
            0.024,
          ),
          wood,
          0,
          0,
          0,
          p,
        );
        mesh(
          twig(
            [
              [0.6, 0.03, 0],
              [0.72, 0.2, 0.05],
              [0.74, 0.3, 0.05],
            ],
            0.022,
          ),
          wood,
          0,
          0,
          0,
          p,
        );
      };
      arm(armR);
      add(armR, 0.6, 2.4, 0.1, man);
      const armL = new T.Group();
      arm(armL);
      add(armL, -0.6, 2.3, 0.15, man);
      armL.rotation.set(0, PI - 0.55, 0.12);
      armL.scale.setScalar(0.8);
      add(man, 3.35, 0.02, 1.3);
      man.rotation.y = -0.22;
    }

    // ===== Wooden sign with the greeting =====
    const sign = new T.Group(),
      signBox = { value: new T.Vector4() }, // world x min, x max, y min, y max
      signZ = { value: 0 };
    let layoutSign;
    {
      const PX = 0.11, // letter grid step (world units)
        PY = 0.12,
        BOLD = 0.13, // stroke width, slightly wider than one grid step
        GAP = 1.35, // space between letters (grid steps)
        LEAD = 0.19, // space between the two rows
        EDGE = 0.21, // bare board left around the text
        BOTTOM = 0.16, // height of the board above the snow
        width = (r) =>
          [...r].reduce(
            (w, L) => w + (FONT[L] ? FONT[L].length / 5 : 2) + GAP,
            -GAP,
          );
      // Two rows, split at the space that keeps the wider row narrowest
      const words = CONFIG.text.toUpperCase().split(" ").filter(Boolean);
      let rows = [words.join(" ")];
      for (let i = 1; i < words.length; i++) {
        const r = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
        if (Math.max(...r.map(width)) < Math.max(...rows.map(width))) rows = r;
      }
      const units = Math.max(8, ...rows.map(width)),
        k = Math.min(1, 46 / units), // long texts shrink to fit the board
        bw = units * PX * k + EDGE * 2,
        th = rows.length * PY * 5 + (rows.length - 1) * LEAD,
        bh = th + EDGE * 2,
        mid = BOTTOM + bh / 2;

      // Dark walnut planks with fine grain
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 64;
      const x = c.getContext("2d");
      x.fillStyle = "#fff";
      x.fillRect(0, 0, 256, 64);
      for (let i = 0; i < 26; i++) {
        x.strokeStyle = `rgba(0,0,0,${0.08 + 0.14 * Math.abs(Math.sin(i * 5.1))})`;
        x.beginPath();
        for (let q = 0; q <= 256; q += 8)
          x.lineTo(q, i * 2.5 + 1.6 * Math.sin((q / 128) * PI + i * 0.7));
        x.stroke();
      }
      const grain = new T.CanvasTexture(c);
      grain.encoding = T.sRGBEncoding;
      const plank = ["#83522e", "#744627", "#8b5833"].map((q) =>
          std(q, { map: grain, roughness: 0.9 }),
        ),
        post = std("#4a2c18", { roughness: 0.95 }),
        frost = std("#f0f3ff", { roughness: 0.95, emissive: "#1a1d4a" }),
        n = 5;
      for (let i = 0; i < n; i++)
        mesh(
          new T.BoxGeometry(bw + (i % 2 ? 0.05 : 0), bh / n - 0.012, 0.1),
          plank[i % 3],
          i % 2 ? 0.015 : 0,
          BOTTOM + ((i + 0.5) * bh) / n,
          0,
          sign,
        );
      mesh(
        new T.BoxGeometry(bw - 0.04, bh - 0.04, 0.05),
        post,
        0,
        mid,
        -0.06,
        sign,
      );
      for (const q of [-1, 1]) {
        mesh(
          new T.CylinderGeometry(0.09, 0.1, mid + 0.9, 10),
          post,
          q * bw * 0.36,
          (mid + 0.1) / 2 - 0.4,
          -0.13,
          sign,
        );
        // Snow piled up around the post
        const g = new T.SphereGeometry(0.3, 20, 12);
        g.scale(1.3, 0.45, 0.8);
        mesh(g, frost, q * bw * 0.36, 0, -0.05, sign);
      }
      // Snow resting on the top edge, with a few soft drips
      {
        const hw = bw / 2 + 0.07,
          cap = new T.Shape(),
          m = 60;
        for (let i = 0; i <= m; i++) {
          const q = -hw + (i / m) * 2 * hw;
          cap[i ? "lineTo" : "moveTo"](
            q,
            -0.02 -
              0.07 * Math.max(0, Math.sin(q * 4.3 + 1) * Math.sin(q * 1.7)),
          );
        }
        for (let i = m; i >= 0; i--) {
          const u = (i / m) * 2 - 1,
            q = u * hw;
          cap.lineTo(
            q,
            (0.13 + 0.04 * Math.sin(q * 2.3 + 1) + 0.02 * Math.sin(q * 6.1)) *
              Math.sqrt(1 - Math.pow(Math.abs(u), 8)),
          );
        }
        mesh(
          new T.ExtrudeGeometry(cap, {
            depth: 0.14,
            bevelThickness: 0.04,
            bevelSize: 0.03,
            bevelSegments: 3,
          }),
          frost,
          0,
          BOTTOM + bh,
          -0.07,
          sign,
        );
      }

      // Letters: one bright cream, constant glow, no flicker
      const vox = [];
      rows.forEach((r, ri) => {
        let at = -width(r) / 2;
        for (const L of r) {
          const f = FONT[L],
            w = f ? f.length / 5 : 2;
          if (f)
            [...f].forEach((b, j) => {
              if (b === "1")
                vox.push([
                  (at + (j % w) + 0.5) * PX * k,
                  BOTTOM +
                    EDGE +
                    th -
                    ri * (PY * 5 + LEAD) -
                    (Math.floor(j / w) + 0.5) * PY,
                ]);
            });
          at += w + GAP;
        }
      });
      const im = new T.InstancedMesh(
        new T.BoxGeometry(BOLD * k, PY, 0.04),
        std("#ffe6b0", {
          roughness: 0.6,
          emissive: "#ffdf9e",
          emissiveIntensity: 0.8,
        }),
        vox.length,
      );
      vox.forEach(([X, Y], i) => {
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.position.set(X, Y, 0.07);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      });
      sign.add(im);
      scene.add(sign);

      // Places the sign and the gifts, called from resize. In portrait the sign
      // is a little taller for its width, so that phones can show the letters,
      // and stands closer to the camera, which puts it lower in front of the tree.
      let last;
      layoutSign = (portrait) => {
        if (portrait === last) return;
        last = portrait;
        const [u, v, z] = portrait ? [0.95, 1.3, 6.4] : [0.75, 0.75, 4.7],
          x = 0.7,
          y = gh(x, z);
        sign.scale.set(u, v, 1);
        sign.position.set(x, y, z);
        signZ.value = z;
        for (const g of gifts) {
          const [gx, gz] = g.at[+portrait];
          g.position.set(gx, gh(gx, gz) - 0.04, gz);
        }
        renderer.shadowMap.needsUpdate = true;
        signBox.value.set(
          x - (bw / 2) * u,
          x + (bw / 2) * u,
          y + BOTTOM * v,
          y + (BOTTOM + bh) * v,
        );
      };
    }

    // ===== Snow =====
    const SN = Math.max(...CONFIG.snow),
      flakes = (() => {
        const p = [];
        for (let i = 0; i < SN; i++) p.push(rnd(), rnd(), rnd());
        const g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
        const m = new T.Points(
          g,
          new T.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            uniforms: {
              uT: U.t,
              wd: U.wind,
              px: U.px,
              uB: signBox,
              uZ: signZ,
            },
            // The last step fades out flakes that would pass in front of the sign:
            // k > 1 means the flake is between the camera and the board.
            vertexShader:
              "uniform float uT,wd,px,uZ;uniform vec4 uB;varying float a;void main(){float s=fract(position.x*91.7);vec3 p=fract(position+vec3(wd*.05*(1.+s)+sin(uT*.6+s*40.)*.012,-uT*(.045+.05*s),cos(uT*.5+s*30.)*.012));p=(p-vec3(.5,0.,.5))*vec3(26.,13.,24.);p.y-=.3;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;a=smoothstep(2.,5.,-v.z);gl_PointSize=(.07+.07*s)*px/-v.z;vec3 e=cameraPosition;float k=(uZ-e.z)/(p.z-e.z);vec2 h=e.xy+(p.xy-e.xy)*k,o=max(uB.xz-h,h-uB.yw);if(k>1.){float r=(.035+.035*s)*k;a*=smoothstep(r,r+.3,max(o.x,o.y));}}",
            fragmentShader:
              "varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.9,.94,1.),a*smoothstep(1.,.3,d));\n#include <encodings_fragment>\n}",
          }),
        );
        m.frustumCulled = false;
        scene.add(m);
        return m;
      })();

    // ===== ASCII conversion =====
    // Pass 1: one pixel per character. Compares the brightness of 2x3 points in the cell with the shape of every character.
    // Pass 2: draws the characters from the atlas
    const GL = Array.from({ length: 95 }, (_, i) =>
        String.fromCharCode(32 + i),
      ),
      N = GL.length;
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), null),
      qs = new T.Scene(),
      qc = new T.Camera();
    quad.frustumCulled = false;
    qs.add(quad);
    const vs = "void main(){gl_Position=vec4(position.xy,0.,1.);}",
      opt = {
        vertexShader: vs,
        depthTest: false,
        depthWrite: false,
        blending: T.NoBlending,
        toneMapped: false,
      };
    const A = new T.ShaderMaterial({
      ...opt,
      uniforms: {
        src: { value: null },
        shp: { value: null },
        grid: { value: new T.Vector2() },
      },
      fragmentShader: `uniform sampler2D src,shp;uniform vec2 grid;
  vec3 S(vec2 o){return texture2D(src,(floor(gl_FragCoord.xy)+o)/grid).rgb;}
  float L(vec3 c){return dot(c,vec3(.3,.56,.14));}
  void main(){vec3 a=S(vec2(.25,.833)),b=S(vec2(.75,.833)),c=S(vec2(.25,.5)),d=S(vec2(.75,.5)),e=S(vec2(.25,.167)),f=S(vec2(.75,.167));
    vec3 p=vec3(L(a),L(b),L(c)),q=vec3(L(d),L(e),L(f));
    float mx=max(max(max(p.x,p.y),p.z),max(max(q.x,q.y),q.z))+.0001;
    vec3 col=(a*p.x+b*p.y+c*p.z+d*q.x+e*q.y+f*q.z)/(p.x+p.y+p.z+q.x+q.y+q.z+.0001);
    float lv=smoothstep(.02,.85,pow(mx,.75));p=pow(p/mx,vec3(2.2))*lv;q=pow(q/mx,vec3(2.2))*lv;
    float best=1e9,id=0.;
    for(int i=0;i<${N};i++){float u=(float(i)+.5)/${N}.;vec3 g=texture2D(shp,vec2(u,.25)).rgb-p,h=texture2D(shp,vec2(u,.75)).rgb-q;float k=dot(g,g)+dot(h,h);if(k<best){best=k;id=float(i);}}
    gl_FragColor=vec4(col,id/255.);}`,
    });
    const B = new T.ShaderMaterial({
      ...opt,
      uniforms: {
        cells: { value: null },
        atlas: { value: null },
        grid: { value: new T.Vector2() },
        cell: { value: new T.Vector2() },
        rv: { value: 2 }, // how far the picture has settled in the intro
      },
      fragmentShader: `uniform sampler2D cells,atlas;uniform vec2 grid,cell;uniform float rv;
  float R(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  void main(){vec2 c=floor(gl_FragCoord.xy/cell),f=(gl_FragCoord.xy-c*cell)/cell;vec4 q=texture2D(cells,(c+.5)/grid);float i=floor(q.a*255.+.5);
    // Intro: cells settle from the bottom up, with a loose edge of snow characters
    float y=c.y/grid.y,drift=.05*sin(c.x/grid.x*9.)+.03*sin(c.x/grid.x*23.+2.),d=rv-y-drift-R(c)*.16;
    if(d<0.){bool fl=d>-.45&&R(c+floor(rv*22.))>.975+.02*(-d/.45);q.rgb=fl?vec3(.8,.86,1.):vec3(.012,.02,.075);i=fl?10.:0.;}
    else if(d<.07){q.rgb=mix(vec3(.86,.9,1.),q.rgb,d/.07);i=33.+floor(R(c+floor(rv*40.))*58.);}
    float m=texture2D(atlas,vec2((i+f.x)/${N}.,f.y)).r;float mx=max(q.r,max(q.g,q.b));float g=dot(q.rgb,vec3(.3,.56,.14));q.rgb=clamp(mix(vec3(g),q.rgb,1.25),0.,1.);vec3 hi=min(q.rgb*1.3+.03,vec3(1.));
    gl_FragColor=vec4(mix(q.rgb*mix(.45,.68,mx),hi,m),1.);}`,
    });
    let rtS,
      rtA,
      cols,
      rows,
      W,
      H,
      dpr,
      ascii = true,
      res = CONFIG.detail,
      lvl = 1;
    function glyphs(w, h) {
      const c = document.createElement("canvas");
      c.width = w * N;
      c.height = h;
      const x = c.getContext("2d", { willReadFrequently: true });
      x.fillStyle = "#000";
      x.fillRect(0, 0, c.width, h);
      x.fillStyle = "#fff";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.font = `700 ${Math.round(w / 0.58)}px "DejaVu Sans Mono",Menlo,Consolas,monospace`;
      GL.forEach((g, i) => {
        x.save();
        x.beginPath();
        x.rect(i * w, 0, w, h);
        x.clip();
        x.fillText(g, (i + 0.5) * w, h * 0.53);
        x.restore();
      });
      const t = new T.CanvasTexture(c);
      t.minFilter = t.magFilter = T.NearestFilter;
      t.generateMipmaps = false;
      return t;
    }
    {
      const w = 24,
        h = 42,
        c = glyphs(w, h).image,
        d = c.getContext("2d").getImageData(0, 0, c.width, h).data,
        v = [];
      let mx = 0;
      for (let i = 0; i < N; i++) {
        const q = [0, 0, 0, 0, 0, 0];
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++)
            q[Math.floor((y / h) * 3) * 2 + Math.floor((x / w) * 2)] +=
              d[(y * c.width + i * w + x) * 4];
        v.push(q);
        mx = Math.max(mx, ...q);
      }
      const o = new Uint8Array(N * 2 * 4);
      v.forEach((q, i) => {
        for (let k = 0; k < 3; k++) {
          o[i * 4 + k] = (q[k] / mx) * 255;
          o[(N + i) * 4 + k] = (q[k + 3] / mx) * 255;
        }
        o[i * 4 + 3] = o[(N + i) * 4 + 3] = 255;
      });
      const t = new T.DataTexture(o, N, 2, T.RGBAFormat);
      t.needsUpdate = true;
      A.uniforms.shp.value = t;
    }

    // ===== Camera =====
    let yaw = 0.1,
      pitch = 0.1,
      zoom = 1,
      dist = 14,
      idle = 0;
    const aim = V(0.9, 3.3, 0);
    function place() {
      const d = dist * zoom;
      pitch = Math.max(0.015, Math.min(1.1, pitch));
      zoom = Math.max(0.35, Math.min(1.5, zoom));
      cam.position.set(
        aim.x + Math.sin(yaw) * Math.cos(pitch) * d,
        aim.y + Math.sin(pitch) * d - 1.1 * (1 - pitch),
        aim.z + Math.cos(yaw) * Math.cos(pitch) * d,
      );
      cam.position.y = Math.max(
        cam.position.y,
        gh(cam.position.x, cam.position.z) + 0.5,
      );
      cam.lookAt(aim);
      scene.fog.near = d + 2;
      scene.fog.far = d + 34;
    }
    // How far the idle camera swings to each side (radians). Portrait swings
    // less, because its width is what limits how large the scene can be.
    const SWAY = 0.6,
      SWAY_PORTRAIT = 0.25;
    let sway = SWAY;
    // Portrait: find the closest camera that keeps the tree, snowman, gifts and
    // sign on screen at both ends of the swing, clear of the open menu, with
    // about 7% of the screen height left as snow below the sign.
    function fitPortrait(ui) {
      const pts = [],
        base = [], // lower corners of the sign
        q = V(0, 0, 0),
        box = new T.Box3(),
        pc = new T.PerspectiveCamera(35, cam.aspect, 0.1, 200);
      const ring = (o, r, y) => {
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * 2 * PI;
          pts.push(o.localToWorld(V(Math.cos(a) * r, y, Math.sin(a) * r)));
        }
      };
      scene.updateMatrixWorld(true);
      // Tree: branches at three heights, then the star
      ring(scene, 3.15, 0.5);
      ring(scene, 2.5, 2.5);
      ring(scene, 1.6, 4.5);
      pts.push(V(0, 8.1, 0), V(-0.9, 7.25, 0), V(0.9, 7.25, 0));
      // Snowman: body, head, hat, and the twig tips at both ends of the wave
      ring(man, 1.04, 0.85);
      ring(man, 0.76, 2.22);
      ring(man, 0.66, 3.7);
      const rz = armR.rotation.z;
      for (const z of [0.37, 1.13]) {
        armR.rotation.z = z;
        armR.updateMatrixWorld(true);
        for (const p of [
          [1.49, 0.27, 0.03],
          [1.45, -0.02, 0.06],
          [1.25, 0.45, 0],
        ])
          pts.push(armR.localToWorld(V(...p)));
      }
      armR.rotation.z = rz;
      armR.updateMatrixWorld(true);
      for (const g of gifts) {
        const { min, max } = box.setFromObject(g);
        for (const x of [min.x, max.x])
          for (const z of [min.z, max.z])
            pts.push(V(x, min.y, z), V(x, max.y, z));
      }
      const { x: x0, y: x1, z: y0, w: y1 } = signBox.value;
      for (const x of [x0 - 0.1, x1 + 0.1]) {
        pts.push(V(x, y1 + 0.2, signZ.value));
        base.push(V(x, y0, signZ.value));
      }
      // Screen extents over the whole swing for a camera distance and target
      const view = (d, ax, ay, az) => {
        const v = { l: 1e9, r: -1e9, t: 1e9, b: -1e9, hit: false };
        for (const yw of [-sway, 0, sway]) {
          pc.position.set(
            ax + Math.sin(yw) * Math.cos(0.1) * d,
            ay + Math.sin(0.1) * d - 1.1 * 0.9,
            az + Math.cos(yw) * Math.cos(0.1) * d,
          );
          pc.lookAt(ax, ay, az);
          pc.updateMatrixWorld();
          for (const p of pts) {
            q.copy(p).project(pc);
            const X = ((q.x + 1) / 2) * W,
              Y = ((1 - q.y) / 2) * H;
            v.l = Math.min(v.l, X);
            v.r = Math.max(v.r, X);
            v.t = Math.min(v.t, Y);
            if (ui && X < ui.right + 8 && Y < ui.bottom + 8) v.hit = true;
          }
          for (const p of base)
            v.b = Math.max(v.b, ((1 - q.copy(p).project(pc).y) / 2) * H);
        }
        return v;
      };
      // For each orbit centre (az), correct distance and target from the
      // measured error until they settle, then keep the closest camera.
      let best = null;
      for (let az = 0; az <= 3; az += 0.5) {
        let d = 30,
          ax = 1,
          ay = 6,
          grow = 1,
          v;
        for (let i = 0; i < 60; i++) {
          v = view(d, ax, ay, az);
          const unit = (2 * Math.tan((35 * PI) / 360) * d) / H; // world units per px
          ax += ((v.l + v.r) / 2 - W / 2) * unit;
          ay += (H * 0.935 - v.b) * unit;
          if (i > 12) {
            if (!v.hit && v.t >= 8) break;
            grow *= 1.03;
          }
          d *= ((v.r - v.l) / (W * 0.955)) * grow;
        }
        if (!best || d + az < best.d + best.az) best = { d, ax, ay, az };
      }
      return best;
    }
    // Would the open menu cover the sign at any point of the idle swing?
    function coversSign(box) {
      const { x: x0, y: x1, z: y0, w: y1 } = signBox.value,
        user = [yaw, pitch, zoom],
        q = V(0, 0, 0);
      let hit = false;
      for (const k of [-1, -0.5, 0, 0.5, 1]) {
        [yaw, pitch, zoom] = [k * sway, 0.1, 1];
        place();
        cam.updateMatrixWorld();
        let l = 1e9,
          t = 1e9;
        for (const x of [x0 - 0.1, x1 + 0.1])
          for (const y of [y0, y1 + 0.2]) {
            q.set(x, y, signZ.value).project(cam);
            l = Math.min(l, ((q.x + 1) / 2) * W);
            t = Math.min(t, ((1 - q.y) / 2) * H);
          }
        if (l < box.right && t < box.bottom) hit = true;
      }
      [yaw, pitch, zoom] = user;
      return hit;
    }
    function resize() {
      W = innerWidth;
      H = innerHeight;
      dpr = Math.min(2, devicePixelRatio || 1);
      renderer.setPixelRatio(dpr);
      renderer.setSize(W, H, false);
      cam.aspect = W / H;
      cam.updateProjectionMatrix();
      const k = Math.tan((35 * PI) / 360),
        portrait = cam.aspect < 1,
        box = fitTag();
      layoutSign(portrait);
      sway = portrait ? SWAY_PORTRAIT : SWAY;
      if (portrait) {
        const fit = fitPortrait(W < 640 ? null : box);
        dist = fit.d;
        aim.set(fit.ax, fit.ay, fit.az);
      } else {
        dist = Math.max(10.6 / 2 / k, 10.4 / 2 / (k * cam.aspect));
        aim.set(0.9, 3.3, 0);
      }
      autoOpen(box, coversSign(box));
      if (U.t.value > idle) yaw = Math.max(-sway, Math.min(sway, yaw));
      const w = Math.max(
          3,
          Math.round(Math.min(CONFIG.cell[res], W / [80, 140, 200][res]) * dpr),
        ),
        h = Math.round(w * 1.75),
        dw = cv.width,
        dh = cv.height;
      cols = Math.ceil(dw / w);
      rows = Math.ceil(dh / h);
      rtS?.dispose();
      rtA?.dispose();
      B.uniforms.atlas.value?.dispose();
      rtS = new T.WebGLRenderTarget(cols * 4, rows * 6, {
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
      });
      rtS.texture.encoding = T.sRGBEncoding;
      rtA = new T.WebGLRenderTarget(cols, rows, {
        minFilter: T.NearestFilter,
        magFilter: T.NearestFilter,
        depthBuffer: false,
      });
      A.uniforms.src.value = rtS.texture;
      B.uniforms.cells.value = rtA.texture;
      B.uniforms.atlas.value = glyphs(w, h);
      A.uniforms.grid.value.set(cols, rows);
      B.uniforms.grid.value.set(cols, rows);
      B.uniforms.cell.value.set(w, h);
      draw(0);
    }
    // Intro clock in seconds. It runs on real time, so slow devices do not stretch
    // it. DONE makes every intro term below exactly 0 or 1.
    const DONE = Infinity;
    let gust = 0,
      it =
        CONFIG.intro && !matchMedia("(prefers-reduced-motion:reduce)").matches
          ? 0
          : DONE,
      t0 = 0;
    const skip = (e) => {
      if (menu.dataset.intro) skipDrop(e);
      if (it === DONE) return;
      it = DONE;
      draw(0);
    };
    function draw(dt) {
      const t = (U.t.value += dt),
        e = (a, b) => T.MathUtils.smoothstep(it, a, b),
        lights = e(1.35, 2.45),
        starOn = e(2.35, 2.6),
        flash = Math.exp(-Math.max(0, it - 2.6) * 3) * starOn;
      B.uniforms.rv.value = Math.min(1, it / 1.6) * 1.32;
      U.lit.value = 0.4 + lights * 8.6;
      gust *= Math.exp(-dt * 0.8);
      U.wind.value += (0.25 + gust * 6) * dt;
      U.ph.value.set(
        0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.1)),
        0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.9 + 2)),
        0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.6 + 4)),
      );
      if (dt && t > idle)
        yaw += (Math.sin(t * 0.22) * sway - yaw) * Math.min(1, dt * 0.5);
      const p = 0.5 + 0.5 * Math.sin(t * 2.6);
      star.rotation.y = t * 0.5;
      star.scale.setScalar(1 + p * 0.1);
      star.m.emissiveIntensity = (0.55 + p * 0.9) * starOn + flash * 3;
      starL.intensity = (0.7 + p) * starOn + flash * 3;
      halo.material.uniforms.o.value = (0.35 + p * 0.4) * starOn + flash * 0.5;
      warm.forEach(
        (l, i) =>
          (l.intensity = (1 + 0.5 * U.ph.value.getComponent(i)) * lights),
      );
      armR.rotation.z = 0.75 + Math.sin(t * 5.5) * 0.38;
      head.rotation.z = Math.sin(t * 1.4) * 0.06;
      head.rotation.y = -0.12 + Math.sin(t * 0.7) * 0.18;
      head.eyes.forEach((e) => (e.scale.y = t % 3.8 < 0.16 ? 0.15 : 1));
      tail.forEach((g, i) => {
        g.rotation.z = i ? Math.sin(t * 4 - i * 0.7) * 0.1 + gust * 0.12 : 0.12;
        g.rotation.x = i ? Math.sin(t * 3 - i * 0.6) * 0.07 : -0.12;
      });
      place();
      const F = 1 / Math.tan((35 * PI) / 360) / 2;
      if (ascii) {
        U.px.value = rows * 6 * F;
        renderer.setRenderTarget(rtS);
        renderer.render(scene, cam);
        quad.material = A;
        renderer.setRenderTarget(rtA);
        renderer.render(qs, qc);
        quad.material = B;
        renderer.setRenderTarget(null);
        renderer.render(qs, qc);
      } else {
        U.px.value = cv.height * F;
        renderer.setRenderTarget(null);
        renderer.render(scene, cam);
      }
    }

    // ===== Controls =====
    let on = !matchMedia("(prefers-reduced-motion:reduce)").matches,
      last = 0;
    const pts = new Map();
    let pinch = 0,
      moved = 0;
    const redraw = () => {
      idle = U.t.value + 5;
      if (!on) draw(0);
    };
    // Any press ends the intro and still does its own work
    for (const k of ["pointerdown", "keydown", "wheel"])
      addEventListener(k, skip, { capture: true, passive: true });
    cv.onpointerdown = (e) => {
      cv.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      pinch = 0;
      moved = 0;
    };
    cv.onpointermove = (e) => {
      const q = pts.get(e.pointerId);
      if (!q) return;
      const dx = e.clientX - q[0],
        dy = e.clientY - q[1];
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      moved += Math.abs(dx) + Math.abs(dy);
      if (pts.size === 1) {
        yaw -= dx * 0.006;
        pitch += dy * 0.005;
      } else {
        const [a, b] = [...pts.values()],
          d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) zoom *= pinch / d;
        pinch = d;
      }
      redraw();
    };
    cv.onpointerup = cv.onpointercancel = (e) => {
      pts.delete(e.pointerId);
      pinch = 0;
      if (moved < 6) gust = 1;
    };
    cv.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        zoom *= Math.exp(e.deltaY * 0.001);
        redraw();
      },
      { passive: false },
    );
    // Was the menu last used with a mouse or finger? Then the arrow keys belong
    // to the camera. Tab hands them back to the options.
    let pressed = false;
    menu.addEventListener("pointerdown", () => (pressed = true));
    addEventListener("keydown", (e) => {
      if (e.key === "Tab") pressed = false;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = {
        ArrowLeft: [-0.1, 0],
        ArrowRight: [0.1, 0],
        ArrowUp: [0, 0.07],
        ArrowDown: [0, -0.07],
      }[e.key];
      if (k) {
        // For keyboard users in the open menu, arrow keys move between options
        if (!pressed && tag.contains(e.target)) return;
        yaw += k[0];
        pitch += k[1];
      } else if (e.key === "+" || e.key === "=") zoom *= 0.92;
      else if (e.key === "-") zoom *= 1.08;
      else return;
      e.preventDefault();
      redraw();
    });
    const label = () => ($("play").textContent = on ? "Pause" : "Play");
    $("play").onclick = () => {
      on = !on;
      label();
    };
    const detail = menu.querySelector("[name=detail]").closest("fieldset");
    options("view", 0, (i) => {
      ascii = i === 0;
      detail.disabled = !ascii;
      draw(0);
    });
    options("detail", res, (i) => {
      res = i;
      resize();
    });
    const setSnow = () => flakes.geometry.setDrawRange(0, CONFIG.snow[lvl]);
    options("snow", lvl, (i) => {
      lvl = i;
      setSnow();
      draw(0);
    });
    addEventListener("resize", resize);
    // Colours written as hex must become linear before lighting
    {
      const seen = new Set();
      scene.fog.color.convertSRGBToLinear();
      scene.traverse((o) => {
        if (o.isLight) {
          o.color.convertSRGBToLinear();
          o.groundColor?.convertSRGBToLinear();
        }
        const m = o.material;
        if (m && !m.isShaderMaterial && !seen.has(m)) {
          seen.add(m);
          m.color.convertSRGBToLinear();
          m.emissive?.convertSRGBToLinear();
        }
      });
    }
    renderer.shadowMap.needsUpdate = true;
    label();
    setSnow();
    resize();
    $("msg").remove();
    if (it === DONE) land();
    const loop = (n) => {
      requestAnimationFrame(loop);
      const d = n - last;
      if (d < 1000 / CONFIG.fps - 3) return;
      last = n;
      if (it < DONE) {
        t0 = t0 || n;
        it = (n - t0) / 1000;
        if (it >= 2.5 && menu.dataset.intro) menu.dataset.intro = "drop";
        if (it >= 4) it = DONE;
      }
      if (on) draw(Math.min(0.1, d / 1000));
    };
    requestAnimationFrame(loop);
  };
  // Tells "WebGL is unavailable" (no context) apart from any other error
  const noWebGL = (e) => {
    if (/webgl/i.test(String(e && e.message))) return true;
    try {
      const c = document.createElement("canvas");
      return !(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      return true;
    }
  };
  const build = () => {
    try {
      start();
    } catch (e) {
      console.error(e);
      // Nothing to control without a scene
      menu.hidden = true;
      const m = $("msg");
      if (m)
        m.textContent = noWebGL(e)
          ? "The 3D scene cannot be shown. WebGL may be turned off in this browser. Try another browser."
          : "Something went wrong in the 3D scene. Try reloading the page.";
    }
  };
  // The second frame is the first moment when the loading star is sure to be
  // running. A tab in the background has no frames, so it builds right away.
  if (document.hidden) build();
  else requestAnimationFrame(() => requestAnimationFrame(build));
}
