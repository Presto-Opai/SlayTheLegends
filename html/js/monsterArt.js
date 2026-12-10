// ===================== MONSTER ART (48x48) =====================
// Each monster is painted on a 48x48 pixel grid with simple shapes
// (ellipses, polygons, thick lines) that snap to whole pixels — no
// anti-aliasing — then gets an automatic dark outline and a light/shadow
// bevel. The result is real pixel art, drawn at 4x in combat.
//
// defMonster(name, draw, opts)
//   draw(d)       : paints with d.ell / d.poly / d.line / d.rect / d.px
//                   d.both(fn) paints fn twice, the second time mirrored
//                   (for symmetric, front-facing figures)
//   opts.outline  : outline colour (default near-black; lighter for dark creatures)
//   opts.flat     : colours that never get the bevel (glows, fire, eyes)
// Names MUST match enemy.name strings in data.js.

const MONSTER_ART = {};
const MONSTER_SIZE = 48;

function defMonster(name, draw, opts) { MONSTER_ART[name] = { draw, opts: opts || {} }; }

function _hexToRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function _shadeHex(h, k) { // k > 0 lightens, k < 0 darkens
  const [r, g, b] = _hexToRgb(h);
  const f = c => Math.max(0, Math.min(255, Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k))));
  return "#" + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, "0")).join("");
}

function paintMonster(name) {
  const art = MONSTER_ART[name];
  const W = MONSTER_SIZE, H = MONSTER_SIZE;
  const g = new Array(W * H).fill(null);
  let flip = false;
  const put = (x, y, c) => {
    x = Math.round(x); y = Math.round(y);
    if (flip) x = W - 1 - x;
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    g[y * W + x] = c;
  };
  const d = {
    px(x, y, c) { put(x, y, c); },
    rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, c); },
    ell(cx, cy, rx, ry, c) {
      const ax = rx + 0.5, ay = ry + 0.5;
      for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++)
        for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
          const u = (x - cx) / ax, v = (y - cy) / ay;
          if (u * u + v * v <= 1) put(x, y, c);
        }
    },
    poly(pts, c) {
      let y0 = Infinity, y1 = -Infinity;
      pts.forEach(p => { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
        const sy = y + 0.01, xs = [];
        for (let i = 0; i < pts.length; i++) {
          const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
          if ((ay <= sy && by > sy) || (by <= sy && ay > sy)) xs.push(ax + (sy - ay) / (by - ay) * (bx - ax));
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2)
          for (let x = Math.round(xs[k]); x <= Math.round(xs[k + 1]); x++) put(x, y, c);
      }
    },
    line(x0, y0, x1, y1, c, w) {
      w = w || 1;
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2));
      for (let i = 0; i <= n; i++) {
        const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
        if (w <= 1) put(x, y, c); else d.ell(x, y, (w - 1) / 2, (w - 1) / 2, c);
      }
    },
    // polyline through several points
    path(pts, c, w) { for (let i = 0; i + 1 < pts.length; i++) d.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], c, w); },
    both(fn) { fn(); flip = true; fn(); flip = false; },
  };
  art.draw(d);

  const opts = art.opts;
  const flat = new Set((opts.flat || []).map(s => s.toLowerCase()));
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? null : g[y * W + x];
  const out = g.slice();
  // bevel: light on top/left silhouette edges, shadow on bottom/right ones
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = g[y * W + x];
    if (!c || flat.has(c.toLowerCase())) continue;
    const lit = !at(x, y - 1) || !at(x - 1, y);
    const dark = !at(x, y + 1) || !at(x + 1, y);
    if (lit && !dark) out[y * W + x] = _shadeHex(c, 0.22);
    else if (dark && !lit) out[y * W + x] = _shadeHex(c, -0.28);
  }
  // outline around the whole silhouette
  const ol = opts.outline || "#120e18";
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y * W + x]) continue;
    if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) out[y * W + x] = ol;
  }

  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  for (let i = 0; i < out.length; i++) {
    if (!out[i]) continue;
    ctx.fillStyle = out[i];
    ctx.fillRect(i % W, Math.floor(i / W), 1, 1);
  }
  return cv;
}

// ---------------------------------------------------------------------
// Tier 1
// ---------------------------------------------------------------------

// Loup-Garou — hunched wolf-man under the full moon, torn trousers, claws out
defMonster("Loup-Garou", d => {
  d.ell(38, 8, 7, 7, "#e9e4c8");              // full moon
  d.ell(36, 6, 2, 1, "#d2cba8"); d.ell(40, 11, 1, 1, "#d2cba8");
  const fur = "#6e5440", furD = "#4a3628", furL = "#a48a6a", pants = "#44557a";
  d.both(() => {
    // legs (digitigrade) + torn trousers
    d.poly([[17, 31], [23, 31], [23, 38], [20, 40], [16, 39]], pants);
    d.poly([[16, 38], [20, 40], [18, 45], [14, 45]], fur);
    d.poly([[16, 39], [17, 37], [18, 40], [19, 38], [20, 40]], pants);
    d.rect(12, 45, 6, 1, furD);
    d.px(11, 45, "#e8e0d0"); d.px(13, 46, "#e8e0d0");
    // shoulders + long arms with claws
    d.ell(14, 19, 5, 4, fur);
    d.line(12, 21, 8, 33, fur, 4);
    d.ell(8, 34, 2, 2, furD);
    d.px(6, 37, "#f2ead8"); d.px(8, 38, "#f2ead8"); d.px(10, 37, "#f2ead8");
    // ears
    d.poly([[18, 9], [17, 1], [22, 6]], fur);
    d.px(18, 5, "#c47a6a"); d.px(19, 6, "#c47a6a");
    // eyes
  });
  d.ell(24, 25, 10, 8, fur);                    // torso
  d.ell(24, 27, 6, 5, furL);                    // chest fur
  d.poly([[17, 16], [31, 16], [33, 20], [24, 23], [15, 20]], furD); // neck mane
  d.ell(24, 11, 6, 5, fur);                     // head
  d.ell(24, 16, 3, 3, furL);                    // muzzle (front view)
  d.rect(23, 13, 3, 2, "#1a1218");              // nose
  d.rect(22, 18, 5, 1, "#5a1a1a");              // mouth
  d.px(22, 19, "#fff6e6"); d.px(26, 19, "#fff6e6");
  d.both(() => { d.px(20, 10, "#ff3b30"); d.px(21, 10, "#ff3b30"); });
}, { flat: ["#ff3b30", "#e9e4c8", "#d2cba8"] });

// Bête du Gévaudan — huge red-brown wolf-beast, dark back stripe, jaws open
defMonster("Bête du Gévaudan", d => {
  const fur = "#9a4e2a", furD = "#5a2814", belly = "#d6a57a";
  d.line(39, 26, 46, 16, fur, 4); d.ell(46, 15, 2, 2, furD);       // tail
  d.line(35, 32, 37, 45, furD, 4); d.line(40, 30, 42, 45, fur, 4);  // hind legs
  d.ell(28, 27, 13, 8, fur);                                         // body
  d.ell(27, 32, 9, 3, belly);
  d.poly([[16, 19], [28, 19], [40, 21], [40, 24], [28, 23], [18, 24]], furD); // back stripe
  d.line(18, 31, 15, 45, furD, 4); d.line(23, 32, 22, 45, fur, 4);  // front legs
  [[15, 46], [22, 46], [37, 46], [42, 46]].forEach(([x, y]) => { d.px(x - 2, y, "#f2ead8"); d.px(x, y, "#f2ead8"); });
  d.poly([[13, 13], [24, 16], [26, 30], [16, 31], [11, 24]], furD); // mane
  d.ell(10, 20, 6, 5, fur);                                          // head
  d.poly([[1, 18], [9, 16], [10, 22], [2, 22]], fur);                // upper jaw
  d.poly([[3, 26], [10, 24], [11, 28], [5, 29]], fur);               // lower jaw
  d.poly([[2, 22], [10, 22], [10, 24], [3, 26]], "#5a0e12");         // open maw
  [3, 5, 7].forEach(x => { d.px(x, 23, "#fff6e6"); });
  [5, 7, 9].forEach(x => { d.px(x, 25, "#fff6e6"); });
  d.px(1, 18, "#1a1218"); d.px(2, 18, "#1a1218");
  d.poly([[11, 15], [13, 8], [16, 15]], fur); d.px(13, 12, "#c47a6a"); // ear
  d.px(9, 18, "#ffd23c"); d.px(10, 18, "#ffd23c");                     // eye
}, { flat: ["#ffd23c", "#5a0e12"] });

// Korrigan — wild little Breton goblin dancing before a menhir
defMonster("Korrigan", d => {
  d.poly([[30, 46], [31, 12], [36, 4], [42, 9], [44, 46]], "#7d7f8c");   // menhir
  d.line(35, 14, 39, 22, "#5d5f6c", 1); d.line(37, 30, 40, 36, "#5d5f6c", 1);
  d.ell(38, 40, 3, 2, "#4f7a3e");                                       // moss
  const skin = "#7d9a5a", skinD = "#5a7440", tunic = "#6b4a2f";
  d.line(13, 34, 9, 44, skinD, 3); d.line(19, 34, 23, 43, skinD, 3);     // legs, mid-dance
  d.ell(8, 45, 2, 1, "#2a1a10"); d.ell(24, 44, 2, 1, "#2a1a10");
  d.poly([[10, 24], [22, 24], [24, 36], [8, 36]], tunic);               // tunic
  d.rect(9, 31, 15, 2, "#3a2614");                                       // belt
  d.line(10, 26, 3, 20, skin, 3); d.line(22, 26, 28, 19, skin, 3);       // arms up
  d.ell(3, 19, 1, 1, skin); d.ell(28, 18, 1, 1, skin);
  d.ell(16, 18, 7, 6, skin);                                             // big head
  d.poly([[8, 15], [1, 11], [9, 19]], skin); d.poly([[24, 15], [31, 11], [23, 19]], skin); // ears
  d.poly([[9, 13], [23, 13], [18, 2], [12, 5]], "#b8332a");              // pointed cap
  d.ell(16, 13, 8, 1, "#8a1f1a");
  d.poly([[10, 20], [22, 20], [20, 27], [16, 30], [12, 27]], "#2a2232"); // black beard
  d.ell(16, 20, 2, 2, "#9ab06a");                                        // nose
  d.px(12, 17, "#ffe14a"); d.px(13, 17, "#ffe14a"); d.px(19, 17, "#ffe14a"); d.px(20, 17, "#ffe14a");
  d.rect(14, 24, 5, 1, "#e85a4a");                                       // grin
}, { flat: ["#ffe14a"] });

// Maître Renard — upright fox in a doublet and feathered cap, bushy tail
defMonster("Maître Renard", d => {
  const fox = "#d9782b", foxD = "#a8541a", white = "#f4ecdd";
  d.poly([[28, 40], [36, 26], [44, 24], [46, 32], [42, 42], [32, 45]], fox);   // tail
  d.ell(43, 26, 3, 3, white);
  d.line(19, 38, 17, 45, "#3a2a1a", 3); d.line(25, 38, 27, 45, "#3a2a1a", 3); // legs
  d.ell(16, 46, 3, 1, "#2a1a10"); d.ell(28, 46, 3, 1, "#2a1a10");
  d.poly([[15, 24], [29, 24], [31, 40], [13, 40]], "#3f6e4a");                // doublet
  d.poly([[19, 24], [25, 24], [22, 34]], white);                              // white chest
  d.rect(13, 34, 19, 2, "#7a5a2a"); d.px(22, 34, "#e8c049"); d.px(22, 35, "#e8c049");
  d.line(15, 27, 9, 33, "#3f6e4a", 3); d.ell(8, 34, 2, 1, fox);               // arm
  d.line(29, 27, 34, 21, "#3f6e4a", 3); d.ell(35, 20, 2, 1, fox);             // raised paw
  d.poly([[4, 15], [16, 9], [27, 13], [27, 21], [20, 24], [12, 19]], fox);     // head + snout
  d.poly([[4, 15], [12, 19], [20, 24], [16, 18]], white);                     // cheek
  d.ell(4, 15, 1, 1, "#1a1218");                                               // nose
  d.poly([[19, 10], [22, 1], [26, 11]], fox); d.px(22, 6, "#3a2a1a"); d.px(22, 7, "#3a2a1a");
  d.poly([[13, 11], [26, 6], [28, 11], [15, 14]], "#6a2a5a");                  // cap
  d.path([[26, 7], [33, 2], [38, 3]], "#e8e0d0", 2);                          // feather
  d.px(16, 14, "#1a1218"); d.px(17, 14, "#1a1218"); d.px(18, 13, "#ffd23c");  // sly eye
}, { flat: ["#ffd23c"] });

// Cauchemar — black nightmare mare rearing, mane and tail of violet fire
defMonster("Cauchemar", d => {
  const hide = "#2c2238", hideD = "#1c1526", fire = "#b45cff", fire2 = "#ff7ae0";
  d.poly([[38, 22], [47, 18], [44, 26], [47, 32], [40, 30]], fire);              // tail flame
  d.line(34, 31, 36, 45, hideD, 4); d.line(39, 30, 41, 45, hide, 4);            // hind legs
  d.ell(35, 46, 2, 1, "#8a8296"); d.ell(41, 46, 2, 1, "#8a8296");
  d.ell(29, 25, 11, 7, hide);                                                   // body
  d.path([[21, 27], [15, 32], [12, 38]], hideD, 4); d.ell(12, 39, 2, 1, "#8a8296"); // front legs rearing
  d.path([[23, 28], [19, 34], [16, 36]], hide, 4); d.ell(15, 37, 2, 1, "#8a8296");
  d.poly([[17, 22], [12, 10], [18, 8], [25, 20]], hide);                         // neck
  d.poly([[3, 14], [10, 6], [16, 8], [14, 15], [6, 19], [3, 18]], hide);          // head
  d.poly([[14, 6], [20, 9], [22, 14], [25, 19], [20, 17], [17, 12]], fire);       // mane
  d.poly([[16, 4], [18, 9], [15, 9]], fire2); d.poly([[21, 10], [25, 13], [22, 15]], fire2);
  d.poly([[12, 3], [14, 7], [11, 7]], hide);                                      // ear
  d.px(9, 10, "#ff3b30"); d.px(10, 10, "#ff3b30");                                 // eye
  d.px(4, 16, "#ff7a3a"); d.px(4, 17, "#ff7a3a");                                  // nostril glow
}, { outline: "#4a3a66", flat: ["#b45cff", "#ff7ae0", "#ff3b30", "#ff7a3a"] });

// Bête du Mercantour — sleek grey shadow wolf, prowling low, eyes of ice
defMonster("Bête du Mercantour", d => {
  const fur = "#58606e", furD = "#2e333e", furL = "#9aa4b4";
  d.path([[40, 26], [45, 31], [47, 38]], fur, 3);                                  // tail low
  d.line(35, 30, 37, 44, furD, 4); d.line(39, 29, 41, 44, fur, 4);
  d.ell(28, 26, 12, 6, fur);
  d.poly([[16, 21], [30, 20], [40, 22], [30, 23], [18, 24]], furD);                // back
  d.ell(27, 30, 8, 2, furL);
  d.line(18, 29, 14, 44, furD, 4); d.line(22, 30, 21, 44, fur, 4);
  [[12, 45], [19, 45], [35, 45], [40, 45]].forEach(([x, y]) => d.ell(x + 1, y, 2, 1, furD));
  d.poly([[17, 21], [6, 25], [8, 31], [19, 29]], fur);                              // neck, head lowered
  d.poly([[0, 29], [7, 25], [11, 29], [9, 33], [2, 32]], fur);                      // head
  d.poly([[0, 31], [8, 32], [6, 34], [1, 33]], "#5a0e12");                          // snarl
  d.px(2, 32, "#fff6e6"); d.px(4, 33, "#fff6e6"); d.px(6, 32, "#fff6e6");
  d.poly([[7, 25], [9, 19], [12, 26]], fur);                                        // ear
  d.px(5, 28, "#7fe0ff"); d.px(6, 28, "#7fe0ff");
  d.px(0, 29, "#1a1218");
}, { flat: ["#7fe0ff", "#5a0e12"] });

// ---------------------------------------------------------------------
// Tier 2
// ---------------------------------------------------------------------

// Tarasque — lion-headed dragon-turtle: spiked shell, six stubby legs, scaly tail
defMonster("Tarasque", d => {
  const shell = "#4f7a3e", shellD = "#355a2a", scale = "#7a9a4a", bone = "#e8dcc0";
  d.path([[40, 34], [45, 30], [46, 23], [43, 19]], scale, 4);                     // tail
  d.poly([[41, 18], [46, 13], [45, 20]], bone);
  [[14, 37], [23, 39], [32, 39], [40, 37]].forEach(([x, y]) => { d.rect(x - 2, y, 5, 7, "#8a6a3a"); d.ell(x, 45, 3, 1, "#6a4a2a"); });
  d.ell(27, 29, 15, 11, shell);                                                  // shell dome
  d.rect(12, 34, 31, 4, "#c8a060");                                              // belly plate rim
  [[18, 24], [27, 22], [35, 25], [22, 31], [31, 31]].forEach(([x, y]) => d.ell(x, y, 3, 3, shellD));
  [[15, 20], [21, 17], [28, 16], [35, 18], [40, 23]].forEach(([x, y]) => d.poly([[x - 2, y + 2], [x, y - 5], [x + 2, y + 2]], bone)); // spikes
  d.ell(9, 27, 8, 8, "#9a5a24");                                                 // mane
  d.ell(7, 29, 5, 5, "#d9a560");                                                 // lion face
  d.ell(5, 32, 3, 2, "#e8c08a");
  d.rect(3, 34, 6, 2, "#5a0e12"); d.px(3, 34, "#fff6e6"); d.px(8, 34, "#fff6e6"); d.px(4, 36, "#fff6e6"); d.px(7, 36, "#fff6e6");
  d.px(4, 30, "#1a1218"); d.px(5, 30, "#1a1218");                                // nose
  d.px(5, 27, "#ffd23c"); d.px(8, 27, "#ffd23c");
}, { flat: ["#ffd23c"] });

// Ankou — Breton Death: black cloak, wide-brimmed hat, skull, long white hair, reversed scythe
defMonster("Ankou", d => {
  d.line(38, 6, 38, 46, "#7a5a3a", 2);                                           // scythe staff
  d.poly([[38, 5], [42, 4], [46, 8], [47, 15], [44, 10], [38, 8]], "#c8d0dc");   // blade (edge outward)
  const cloak = "#25202e", cloakD = "#17131d";
  d.poly([[13, 18], [31, 18], [36, 46], [8, 46]], cloak);                        // cloak
  d.poly([[20, 22], [24, 22], [26, 46], [18, 46]], cloakD);
  d.both(() => d.poly([[16, 12], [18, 12], [17, 24], [15, 26]], "#d8d4e0"));     // long white hair
  d.ell(22, 14, 5, 5, "#ece6d8");                                                // skull
  d.both(() => d.ell(20, 14, 1, 1, "#0c0a12"));
  d.rect(21, 16, 3, 1, "#3a3440"); d.rect(19, 18, 7, 1, "#c8c0b0");
  d.ell(22, 8, 11, 2, "#1c1824"); d.ell(22, 6, 6, 3, "#1c1824");                 // brimmed hat
  d.rect(16, 7, 13, 1, "#6a4a8a");                                               // ribbon
  d.line(31, 26, 37, 24, cloak, 3); d.ell(37, 24, 1, 1, "#ece6d8");              // bony hand on staff
  d.line(13, 26, 9, 34, cloak, 3); d.ell(9, 35, 1, 1, "#ece6d8");
  d.both(() => { d.px(20, 14, "#7fd0ff"); });
}, { outline: "#5a5470", flat: ["#7fd0ff"] });

// Drac — river dragon rising from the Rhône's current
defMonster("Drac", d => {
  const sk = "#2f8a8a", skD = "#1e5e62", fin = "#8ad4c8", belly = "#c8e0b0";
  d.path([[40, 40], [42, 30], [36, 24], [30, 28], [27, 36]], sk, 6);              // coils
  d.path([[27, 36], [22, 28], [16, 20], [13, 14]], sk, 6);                        // neck rising
  d.path([[24, 33], [19, 25], [15, 19]], belly, 2);
  d.poly([[31, 18], [44, 8], [40, 20], [46, 22], [36, 26]], "#4aa0a8");          // wing
  d.line(31, 18, 44, 8, skD, 1); d.line(35, 22, 46, 22, skD, 1);
  [[38, 26], [41, 31], [24, 26], [19, 20]].forEach(([x, y]) => d.poly([[x - 2, y], [x + 1, y - 4], [x + 2, y]], fin)); // dorsal fins
  d.poly([[2, 12], [10, 7], [17, 10], [16, 16], [8, 17], [2, 16]], sk);          // head
  d.poly([[2, 16], [8, 17], [5, 20], [1, 19]], skD);                              // jaw
  d.rect(2, 16, 6, 1, "#5a0e12"); d.px(3, 17, "#fff6e6"); d.px(6, 17, "#fff6e6");
  d.poly([[13, 8], [19, 2], [16, 9]], fin); d.poly([[15, 10], [22, 6], [18, 12]], fin); // horns
  d.px(9, 10, "#ffe14a"); d.px(10, 10, "#ffe14a");
  d.poly([[0, 40], [8, 36], [16, 40], [24, 37], [32, 41], [40, 37], [47, 40], [47, 47], [0, 47]], "#2a5c9a"); // water
  d.path([[2, 40], [8, 37], [14, 40]], "#9ad0f0", 1); d.path([[22, 39], [26, 37], [32, 41]], "#9ad0f0", 1); d.path([[37, 39], [41, 37], [46, 40]], "#9ad0f0", 1);
}, { flat: ["#ffe14a", "#9ad0f0"] });

// Dame Blanche — spectral lady in a flowing white gown, fading into mist
defMonster("Dame Blanche", d => {
  const gown = "#e8eef8", gownD = "#b8c4dc", hair = "#d0d8e8";
  d.poly([[16, 18], [30, 18], [36, 38], [40, 44], [33, 42], [29, 46], [24, 42], [19, 46], [14, 42], [7, 44], [11, 38]], gown); // gown trailing into wisps
  d.path([[18, 26], [17, 38]], gownD, 1); d.path([[24, 24], [24, 40]], gownD, 1); d.path([[29, 26], [31, 38]], gownD, 1);
  d.both(() => d.poly([[16, 9], [19, 6], [19, 26], [13, 30]], hair));           // long hair
  d.ell(23, 11, 4, 5, "#f4f0ec");                                               // face
  d.both(() => { d.rect(20, 11, 2, 1, "#4a6a9a"); });
  d.rect(22, 14, 3, 1, "#a8b4cc");
  d.path([[17, 20], [10, 15], [7, 10]], gown, 3); d.path([[29, 20], [36, 15], [39, 10]], gown, 3); // arms beckoning
  d.ell(7, 9, 1, 1, "#f4f0ec"); d.ell(39, 9, 1, 1, "#f4f0ec");
  d.ell(23, 5, 4, 1, "#c0d0f0");                                                // pale veil
}, { outline: "#6a86b8", flat: ["#4a6a9a"] });

// Jean de l'Ours — strongman in a bear pelt (bear head as hood), iron cane
defMonster("Jean de l'Ours", d => {
  const bear = "#6b4a2f", bearD = "#4a3220", skin = "#d8a070";
  d.line(38, 4, 36, 46, "#6a6e7a", 3); d.ell(38, 4, 3, 3, "#8a8e9a");          // iron cane
  d.both(() => d.poly([[11, 20], [16, 20], [14, 42], [8, 40]], bearD));           // pelt hanging behind
  d.rect(16, 38, 6, 7, "#4a5a3a"); d.rect(25, 38, 6, 7, "#4a5a3a");             // legs
  d.ell(18, 46, 4, 1, "#2a1a10"); d.ell(29, 46, 4, 1, "#2a1a10");
  d.poly([[15, 20], [32, 20], [30, 37], [17, 37]], skin);                       // bare torso
  d.both(() => d.ell(20, 26, 3, 2, "#c88a5a"));                                 // pecs
  d.rect(16, 35, 16, 3, "#5a3a20"); d.px(23, 36, "#e8c049");                    // belt
  d.both(() => d.ell(14, 22, 4, 4, skin));                                      // shoulders
  d.path([[12, 24], [9, 34]], skin, 5); d.ell(9, 35, 2, 2, skin);              // arm
  d.path([[34, 23], [36, 29]], skin, 5); d.ell(36, 30, 2, 2, skin);            // fist on cane
  d.poly([[12, 17], [35, 17], [37, 23], [31, 21], [16, 21], [10, 23]], bear);   // pelt on shoulders
  d.both(() => { d.ell(19, 23, 2, 2, bear); d.px(18, 25, "#f2ead8"); d.px(20, 25, "#f2ead8"); }); // draped paws
  d.ell(23, 14, 6, 6, skin);                                                   // face
  d.poly([[17, 16], [29, 16], [28, 22], [23, 25], [18, 22]], "#4a2a14");       // beard
  d.both(() => { d.px(20, 13, "#1a1218"); d.px(21, 13, "#1a1218"); });
  d.ell(23, 7, 9, 5, bear);                                                    // bear-head hood
  d.both(() => d.ell(15, 4, 2, 2, bear));                                      // ears
  d.ell(23, 4, 3, 2, bearD); d.px(23, 3, "#1a1218");                           // bear snout on top
  d.both(() => d.px(20, 6, "#e8c049"));                                        // bear eyes
}, { flat: ["#e8c049"] });

// Le Basilic — rooster-headed serpent king with a crown and a stone-cold stare
defMonster("Le Basilic", d => {
  const sc = "#5a8a3a", scD = "#3a6026", belly = "#d8d088";
  d.path([[20, 34], [30, 40], [40, 36], [44, 28], [40, 22], [34, 26]], sc, 6);     // coiling tail
  d.poly([[34, 24], [36, 18], [38, 24]], "#c8c0a0");
  d.ell(20, 30, 8, 8, sc);                                                           // body
  d.ell(18, 33, 5, 5, belly);
  d.poly([[22, 24], [38, 14], [36, 22], [42, 24], [30, 30]], "#7a6a3a");            // wing
  d.path([[24, 26], [36, 18]], "#5a4a26", 1); d.path([[26, 28], [38, 24]], "#5a4a26", 1);
  d.path([[16, 37], [14, 44]], "#d8a030", 2); d.path([[22, 37], [24, 44]], "#d8a030", 2); // rooster legs
  d.poly([[10, 45], [14, 43], [18, 45]], "#d8a030"); d.poly([[20, 45], [24, 43], [28, 45]], "#d8a030");
  d.path([[18, 24], [14, 16]], sc, 5);                                               // neck
  d.ell(12, 13, 5, 4, sc);                                                           // head
  d.poly([[2, 13], [8, 11], [8, 15]], "#e8c049");                                    // beak
  d.poly([[9, 16], [12, 16], [11, 21], [9, 20]], "#d0302a");                         // wattle
  d.poly([[10, 9], [10, 3], [12, 6], [14, 2], [15, 6], [17, 3], [17, 9]], "#e8c049"); // crown
  d.px(12, 5, "#d0302a"); d.px(15, 5, "#3a8ad0");
  d.ell(11, 12, 1, 1, "#ffe14a"); d.px(11, 12, "#1a1218");                           // eye
}, { flat: ["#ffe14a"] });

// ---------------------------------------------------------------------
// Tier 3
// ---------------------------------------------------------------------

// Gargantua — giant king, enormous belly, beard and crown, a ham in one fist and a goblet in the other
defMonster("Gargantua", d => {
  const skin = "#e0a878", robe = "#3a6ea5", robeD = "#2a4e80";
  d.rect(11, 38, 10, 8, "#5a3a2a"); d.rect(27, 38, 10, 8, "#5a3a2a");          // legs
  d.ell(15, 46, 6, 1, "#2a1a10"); d.ell(33, 46, 6, 1, "#2a1a10");
  d.ell(24, 30, 16, 11, robe);                                                  // body
  d.ell(24, 33, 10, 8, "#f0e0c0");                                              // shirt over belly
  d.rect(10, 33, 28, 2, "#8a5a2a"); d.rect(22, 33, 4, 2, "#e8c049");            // belt
  d.both(() => d.ell(9, 22, 5, 5, robeD));                                      // shoulders
  d.path([[6, 24], [3, 32]], robe, 5); d.ell(3, 33, 3, 3, skin);               // left arm
  d.poly([[0, 33], [4, 27], [8, 29], [5, 36]], "#b8643a"); d.line(0, 36, 3, 33, "#f4ecdd", 2); // ham
  d.path([[42, 24], [44, 30]], robe, 5); d.ell(44, 31, 3, 3, skin);            // right arm
  d.poly([[41, 22], [47, 22], [46, 28], [42, 28]], "#e8c049"); d.rect(43, 28, 2, 3, "#c8a030"); // goblet
  d.ell(24, 14, 7, 7, skin);                                                    // head
  d.ell(18, 15, 1, 2, skin); d.ell(30, 15, 1, 2, skin);
  d.poly([[16, 15], [32, 15], [30, 24], [24, 28], [18, 24]], "#b8763a");        // big beard
  d.rect(21, 19, 6, 2, "#8a2a2a");                                              // laughing mouth
  d.both(() => { d.px(21, 13, "#1a1218"); d.rect(20, 11, 3, 1, "#8a5a2a"); });
  d.ell(24, 15, 1, 1, "#d08860");
  d.poly([[16, 8], [16, 2], [19, 5], [22, 1], [24, 4], [26, 1], [29, 5], [32, 2], [32, 8]], "#e8c049"); // crown
  d.px(24, 6, "#d0302a"); d.px(19, 6, "#3a8ad0"); d.px(29, 6, "#3a8ad0");
});

// Mélusine — fairy with dragon wings, upper body of a woman, long serpent tail
defMonster("Mélusine", d => {
  const tail = "#2f8a7a", tailD = "#1e6458", skin = "#f0c8a8", hair = "#c8643a";
  d.both(() => d.poly([[20, 18], [4, 4], [8, 14], [2, 16], [10, 22], [6, 28], [20, 24]], "#6a4a8a")); // bat wings
  d.both(() => { d.line(20, 18, 4, 4, "#4a3068", 1); d.line(20, 22, 2, 16, "#4a3068", 1); });
  d.path([[24, 30], [26, 38], [34, 42], [42, 40], [44, 34], [40, 30]], tail, 6);          // serpent tail
  d.path([[40, 30], [36, 32]], tail, 4); d.poly([[34, 30], [36, 34], [31, 35]], "#5ac0a8"); // tail fin
  d.ell(24, 30, 6, 5, tail);
  [[22, 30], [27, 34], [31, 40], [38, 41]].forEach(([x, y]) => d.px(x, y, "#5ac0a8"));
  d.poly([[19, 18], [29, 18], [30, 28], [18, 28]], skin);                                   // torso
  d.poly([[18, 20], [30, 20], [30, 24], [18, 24]], "#3a8a9a");                              // bodice
  d.ell(24, 11, 4, 5, skin);                                                                // face
  d.both(() => d.poly([[19, 7], [24, 4], [24, 8], [19, 12], [17, 26]], hair));              // long red hair
  d.both(() => d.px(22, 11, "#2a6a5a"));
  d.rect(23, 14, 3, 1, "#c0505a");
  d.ell(24, 5, 3, 1, "#e8c049");                                                            // circlet
}, { flat: [] });

// Le Diable de Laval — red devil: horns, goat legs, pitchfork, flames of the burning town
defMonster("Le Diable de Laval", d => {
  [[4, 46, 9], [12, 46, 6], [38, 46, 7], [45, 46, 10]].forEach(([x, y, h]) => d.poly([[x - 4, y], [x, y - h * 2], [x + 4, y]], "#ff8c1a")); // flames
  [[4, 46, 5], [45, 46, 6]].forEach(([x, y, h]) => d.poly([[x - 2, y], [x, y - h * 2], [x + 2, y]], "#ffe14a"));
  const red = "#c0281e", redD = "#8a1a14", fur = "#3a2218";
  d.line(40, 2, 40, 44, "#4a3a3a", 2);                                                // pitchfork
  d.rect(36, 2, 9, 1, "#8a8e9a"); [36, 40, 44].forEach(x => d.rect(x, 0, 1, 3, "#8a8e9a"));
  d.path([[18, 32], [16, 38], [19, 44]], fur, 4); d.path([[28, 32], [30, 38], [27, 44]], fur, 4); // goat legs
  d.rect(16, 44, 4, 2, "#1a1218"); d.rect(26, 44, 4, 2, "#1a1218");                   // hooves
  d.path([[30, 32], [36, 38], [34, 44], [30, 42]], red, 1); d.poly([[29, 41], [32, 40], [31, 44]], red); // tail
  d.poly([[14, 16], [32, 16], [30, 33], [16, 33]], red);                              // torso
  d.ell(23, 22, 5, 3, redD);
  d.both(() => d.ell(13, 17, 4, 3, red));
  d.path([[11, 19], [7, 28], [8, 33]], red, 3); d.poly([[6, 33], [10, 33], [8, 37]], "#1a1218"); // clawed hand
  d.path([[35, 18], [39, 24]], red, 3); d.ell(40, 25, 2, 2, red);                     // hand on fork
  d.ell(23, 10, 5, 6, red);                                                           // head
  d.both(() => d.path([[19, 6], [15, 3], [14, -1]], "#e8dcc0", 2));                   // horns
  d.both(() => { d.px(21, 9, "#ffe14a"); d.px(20, 9, "#ffe14a"); });
  d.poly([[20, 13], [26, 13], [23, 19]], "#1a1218");                                  // goatee
  d.rect(21, 13, 5, 1, "#ffe8a0");
}, { flat: ["#ff8c1a", "#ffe14a"] });

// La Vouivre — winged serpent with a blazing ruby set in its brow
defMonster("La Vouivre", d => {
  const sc = "#3a7a4a", scD = "#26583a", wing = "#7a9a5a";
  d.poly([[22, 20], [2, 4], [6, 12], [0, 18], [8, 22], [4, 28], [20, 28]], wing);   // wings
  d.poly([[26, 20], [46, 2], [42, 12], [47, 16], [40, 22], [44, 28], [28, 28]], wing);
  [[2, 4], [0, 18], [4, 28]].forEach(([x, y]) => d.line(22, 22, x, y, scD, 1));
  [[46, 2], [47, 16], [44, 28]].forEach(([x, y]) => d.line(26, 22, x, y, scD, 1));
  d.path([[24, 26], [30, 34], [22, 40], [14, 38], [16, 44], [28, 45], [38, 42]], sc, 5); // serpent coils
  d.path([[38, 42], [44, 38], [46, 40]], sc, 3);
  d.path([[24, 26], [24, 14]], sc, 6);                                              // neck
  d.path([[25, 27], [25, 15]], "#c8d088", 2);
  d.ell(24, 10, 5, 5, sc);                                                          // head (front)
  d.poly([[20, 13], [28, 13], [26, 18], [22, 18]], sc);
  d.both(() => d.poly([[20, 7], [16, 1], [21, 5]], "#e8dcc0"));                     // horns
  d.ell(24, 8, 1, 1, "#ff2a4a"); d.px(24, 8, "#ffc0c8");                            // ruby
  d.both(() => d.px(21, 11, "#ffe14a"));
  d.rect(23, 17, 3, 1, "#d0302a"); d.px(22, 18, "#d0302a"); d.px(26, 18, "#d0302a"); // forked tongue
}, { flat: ["#ff2a4a", "#ffc0c8", "#ffe14a"] });

// Gargouille — stone gargoyle crouched on a cathedral ledge, wings spread, water-spout jaws
defMonster("Gargouille", d => {
  const st = "#8a8a94", stD = "#5e5e6a", stL = "#b0b0ba";
  d.rect(4, 40, 40, 7, "#6a6470"); d.rect(4, 40, 40, 1, "#8a8490");                 // ledge
  [8, 16, 24, 32, 40].forEach(x => d.rect(x, 41, 1, 6, "#4a4450"));
  d.both(() => d.poly([[18, 22], [2, 6], [4, 16], [0, 20], [6, 26], [16, 30]], stD)); // wings
  d.both(() => { d.line(18, 22, 2, 6, "#44444e", 1); d.line(17, 26, 0, 20, "#44444e", 1); });
  d.ell(24, 30, 9, 9, st);                                                           // crouched body
  d.both(() => { d.ell(16, 36, 4, 4, st); d.rect(13, 38, 5, 2, stD); });             // haunches + feet
  d.both(() => { d.px(12, 40, stL); d.px(14, 40, stL); });
  d.both(() => d.path([[19, 26], [17, 34], [20, 38]], st, 3));                      // arms
  d.ell(24, 17, 6, 6, st);                                                          // head
  d.both(() => d.path([[20, 13], [17, 8], [18, 4]], stL, 2));                       // horns
  d.both(() => d.px(21, 16, "#ffb040"));                                            // ember eyes
  d.rect(21, 20, 7, 3, "#2a2a32");                                                   // spout mouth
  d.both(() => d.px(21, 20, "#e8e8ee"));
  d.path([[24, 23], [24, 27]], "#5ab0e0", 1);                                       // trickle of water
}, { flat: ["#ffb040", "#5ab0e0"] });

// ---------------------------------------------------------------------
// Bosses
// ---------------------------------------------------------------------

// Grand Veneur — phantom huntsman with a stag-antlered hat, hunting horn and a spectral hound
defMonster("Grand Veneur", d => {
  const coat = "#2f4a3a", coatD = "#1e3226", ghost = "#8af0c0";
  d.poly([[18, 18], [34, 18], [38, 46], [14, 46]], coat);                           // long coat
  d.poly([[24, 20], [28, 20], [27, 46], [25, 46]], coatD);
  d.rect(17, 30, 18, 2, "#6a4a2a"); d.px(26, 30, "#e8c049");
  d.ell(26, 14, 5, 5, "#c8f0dc");                                                  // pale face
  d.both(() => d.px(24, 14, "#1affa0"));
  d.poly([[21, 17], [31, 17], [29, 22], [26, 24], [23, 22]], "#6a8a7a");          // beard
  d.rect(19, 9, 14, 2, "#1e2a22"); d.rect(21, 5, 10, 4, "#1e2a22");                // tricorne-ish hat
  d.path([[22, 6], [18, 2], [16, 0]], "#d8c8a0", 2); d.path([[19, 3], [16, 4]], "#d8c8a0", 1); // antlers
  d.path([[30, 6], [34, 2], [36, 0]], "#d8c8a0", 2); d.path([[33, 3], [36, 4]], "#d8c8a0", 1);
  d.path([[34, 22], [38, 26]], coat, 4);                                           // arm with horn
  d.path([[36, 28], [42, 24], [46, 20]], "#e8c049", 2); d.ell(46, 18, 1, 2, "#e8c049"); // hunting horn
  d.path([[18, 22], [14, 30]], coat, 4);
  // spectral hound at his side
  d.ell(9, 38, 6, 4, ghost);
  d.path([[4, 41], [4, 46]], ghost, 2); d.path([[13, 41], [14, 46]], ghost, 2);
  d.path([[15, 36], [18, 32]], ghost, 2);
  d.poly([[1, 32], [7, 30], [8, 36], [2, 36]], ghost); d.poly([[5, 30], [7, 26], [8, 31]], ghost);
  d.px(4, 32, "#1a3a2a");
}, { outline: "#0e1a14", flat: ["#1affa0", "#e8c049"] });

// Fée Morgane — enchantress of Brocéliande: violet robe, black hair, circlet, staff with a glowing orb
defMonster("Fée Morgane", d => {
  const robe = "#6a3d8f", robeD = "#4a2468", skin = "#f0d0c0";
  d.line(38, 8, 38, 46, "#5a3a2a", 2);                                               // staff
  d.ell(38, 6, 3, 3, "#7ae8ff"); d.px(37, 5, "#ffffff");                             // orb
  [[33, 3], [43, 4], [44, 10], [32, 10]].forEach(([x, y]) => d.px(x, y, "#c8a0ff")); // sparkles
  d.poly([[16, 18], [30, 18], [36, 46], [10, 46]], robe);                            // robe
  d.poly([[21, 22], [25, 22], [28, 46], [18, 46]], robeD);
  d.both(() => d.poly([[14, 18], [9, 30], [16, 30]], robe));                         // wide sleeves
  d.ell(10, 31, 2, 2, skin);
  d.path([[30, 22], [36, 26]], robe, 4); d.ell(37, 26, 2, 2, skin);
  d.both(() => d.poly([[17, 8], [23, 4], [23, 9], [18, 14], [16, 28]], "#1e1a26")); // black hair
  d.ell(23, 12, 4, 5, skin);
  d.ell(23, 4, 1, 1, "#1e1a26");
  d.both(() => d.px(21, 12, "#7a3aa8"));
  d.rect(22, 15, 3, 1, "#a02a4a");
  d.rect(19, 7, 9, 1, "#e8c049"); d.px(23, 6, "#e8c049"); d.px(23, 7, "#7ae8ff");    // circlet with gem
  d.rect(17, 18, 13, 2, "#e8c049");                                                   // gold collar
}, { flat: ["#7ae8ff", "#ffffff", "#c8a0ff"] });

// Roi des Aulnes — the Alder King: a tall tree-spirit with a branching crown, mossy beard, amber eyes
defMonster("Roi des Aulnes", d => {
  const bark = "#5a4030", barkD = "#3a2a1e", moss = "#4f7a3e", leaf = "#7aa04a";
  d.both(() => { d.path([[18, 6], [12, 2], [8, 3]], bark, 2); d.path([[20, 4], [17, 0]], bark, 2); d.ell(8, 2, 2, 2, leaf); d.ell(16, 0, 2, 1, leaf); });
  d.both(() => { d.path([[16, 18], [8, 26], [3, 24]], bark, 3); d.path([[8, 26], [4, 32]], bark, 2); d.path([[3, 24], [0, 20]], bark, 2); }); // branch arms
  d.both(() => { d.ell(1, 19, 2, 2, leaf); d.ell(4, 33, 2, 2, leaf); });
  d.poly([[17, 14], [31, 14], [34, 40], [38, 46], [10, 46], [14, 40]], bark);            // trunk-body
  d.both(() => d.path([[12, 46], [16, 40]], barkD, 2));                                // roots
  [[20, 20, 22, 40], [27, 18, 25, 38], [23, 30, 24, 44]].forEach(([a, b, c, e]) => d.line(a, b, c, e, barkD, 1));
  d.ell(24, 11, 7, 6, bark);                                                           // head
  d.poly([[17, 13], [31, 13], [28, 26], [24, 30], [20, 26]], moss);                   // mossy beard
  d.both(() => d.ell(21, 10, 1, 1, "#ffb020"));                                       // amber eyes
  d.rect(17, 5, 15, 2, barkD);                                                        // crown band
  [17, 21, 25, 29].forEach(x => d.poly([[x, 6], [x + 1, 0], [x + 2, 6]], bark));
  d.px(24, 1, "#ffb020");
}, { flat: ["#ffb020"] });

// L'Ombre Souveraine — the Sovereign Shadow: a crowned void with many eyes and grasping tendrils
defMonster("L'Ombre Souveraine", d => {
  const sh = "#2a1840", shD = "#170c26", glow = "#b45cff";
  d.ell(24, 22, 22, 18, "#3a1e5a");                                                   // aura
  d.both(() => { d.path([[14, 34], [6, 40], [2, 46]], sh, 4); d.path([[18, 38], [12, 46]], sh, 3); d.path([[10, 26], [2, 24], [0, 18]], sh, 3); }); // tendrils
  d.poly([[12, 14], [36, 14], [40, 40], [33, 46], [24, 42], [15, 46], [8, 40]], sh);  // shadow body
  d.ell(24, 13, 9, 8, sh);
  d.poly([[17, 26], [31, 26], [28, 42], [20, 42]], shD);
  d.poly([[14, 7], [14, 0], [18, 4], [21, 0], [24, 4], [27, 0], [30, 4], [34, 0], [34, 7]], "#e8c049"); // crown
  d.px(24, 5, "#d0302a"); d.px(18, 6, "#b45cff"); d.px(30, 6, "#b45cff");
  d.both(() => { d.rect(19, 12, 3, 2, "#ff3b6a"); d.px(20, 12, "#ffd0dc"); });          // main eyes
  [[17, 20], [31, 21], [24, 24], [20, 31], [28, 33], [24, 38]].forEach(([x, y]) => { d.rect(x, y, 2, 1, glow); }); // lesser eyes
  d.rect(20, 17, 9, 1, "#ff3b6a");                                                     // grin
  [21, 23, 25, 27].forEach(x => d.px(x, 18, "#ff3b6a"));
}, { outline: "#7a4aa8", flat: ["#ff3b6a", "#ffd0dc", "#b45cff", "#3a1e5a", "#e8c049"] });
