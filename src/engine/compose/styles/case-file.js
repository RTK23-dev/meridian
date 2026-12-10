/* eslint-disable */
// The case file: a true story told as a print collage on a paper wall, one scene per script line, ending on an evidence board. Every
// object is a black-and-white halftone cut-out with a white scissor edge and a soft shadow; it slaps down (a little too big, a little too
// small, then still) and never fades. Dates type on in serif and a highlighter sweeps behind them; figures land as ransom-note letters,
// one scrap at a time; felt-marker ink draws on and boils. A FIG card names each scene, pinned to the screen. The camera never stops
// moving, and scenes change in 16 frames with real motion blur: a travel along the wall, a new sheet sliding over, or a push into a point.
//
// Look (Meridian's own, from a written study of the documentary print-collage genre; no frame, shape, script or sound of any film is
// used): a cool grey wall (navy-slate at night and in a storm, brightest on the board), ink (24,24,28), highlighter yellow (236,214,40)
// and blood red (178,24,30) as the only accent. Content animates on twos and boils every 8 frames; the camera and the transitions are
// smooth. Serif display type (Playfair Display where installed, else Charter), a typewriter face for tags and the caption strip.
(function (root) {
  "use strict";
  var K = root.MeridianStyleKit;
  var W = K.W, H = K.H;
  var FPS = 30;
  var TRANS = 16 / FPS;

  var SERIF = '"Playfair Display", "Bitstream Charter", Charter, Georgia, "DejaVu Serif", serif';
  var TYPE = '"Special Elite", "Courier Prime", "Courier 10 Pitch", "Courier New", FreeMono, monospace';
  var INK = "rgb(24,24,28)";
  var YELLOW = "rgb(236,214,40)";
  var RED = "rgb(178,24,30)";
  var PAPER = "rgb(238,234,222)";
  var EDGE = "rgb(246,244,238)";

  var WALLS = {
    day: { base: [146, 152, 160], light: [182, 186, 192] },
    night: { base: [52, 60, 76], light: [76, 86, 104] },
    storm: { base: [40, 46, 58], light: [60, 68, 82] },
    board: { base: [170, 174, 178], light: [208, 210, 212] },
  };
  var DEFAULT_MOOD = { date: "day", object: "day", number: "day", journey: "night", board: "board" };

  // ---------------------------------------------------------------- time

  function words(s) { return String(s).split(/\s+/).filter(Boolean).length; }

  /** Each scene's start and length (seconds), weighted by its line at a calm 2.7 words a second, and the transition into each scene. */
  function plan(spec) {
    var total = spec.durationMs / 1000;
    var weights = spec.scenes.map(function (scene) {
      var min = scene.kind === "board" ? 7 : 3.2;
      return Math.max(min, words(scene.caption) / 2.7 + 1.1 + (scene.kind === "board" ? 2.6 : 0));
    });
    var sum = weights.reduce(function (a, b) { return a + b; }, 0);
    var at = 0;
    var kinds = ["travel", "sheet", "push"];
    var prev = "";
    return spec.scenes.map(function (scene, i) {
      var len = (weights[i] / sum) * total;
      var into = "";
      if (i > 0) {
        if (i === spec.scenes.length - 1) into = "push";
        else {
          into = kinds[(i + Math.floor(K.hash(i * 7 + 3) * 3)) % 3];
          if (into === prev) into = kinds[(kinds.indexOf(into) + 1) % 3];
        }
        prev = into;
      }
      // `start` is the cut; `content` is when the scene's own clock starts: as its transition begins, so it lands on the cut.
      var entry = { scene: scene, index: i, start: at, content: i > 0 ? at - TRANS / 2 : 0, len: len, into: into, dir: Math.floor(K.hash(i * 13 + 5) * 4) };
      at += len;
      return entry;
    });
  }

  /** On twos: content moves every second frame. */
  function twos(t) { return Math.floor(t * FPS / 2 + 1e-6) * 2 / FPS; }
  function boilOf(t) { return Math.floor(t * FPS / 8 + 1e-6); }

  /** A slap-down: nothing before `at`, then 1.12 → 0.98 → 1.0 over six frames, the shadow settling as it lands. */
  function slap(lt, at) {
    if (lt < at) return null;
    var p = K.clamp((lt - at) / (6 / FPS), 0, 1);
    var s = p < 0.5 ? K.lerp(1.12, 0.98, p / 0.5) : K.lerp(0.98, 1, (p - 0.5) / 0.5);
    return { s: s, lift: 1 - p };
  }

  // ---------------------------------------------------------------- textures (built once per page, then reused)

  var cache = {};
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

  var WALL_PAD = 360;
  function wallTexture(mood) {
    var key = "wall_" + mood;
    if (cache[key]) return cache[key];
    var w = W + WALL_PAD * 2, h = H + WALL_PAD * 2;
    var c = canvas(w, h), g = c.getContext("2d");
    var pal = WALLS[mood];
    g.fillStyle = K.css(pal.base);
    g.fillRect(0, 0, w, h);
    var glow = g.createRadialGradient(w * 0.55, h * 0.4, 80, w * 0.5, h * 0.45, h * 0.62);
    glow.addColorStop(0, K.css(pal.light, 0.95));
    glow.addColorStop(1, K.css(pal.light, 0));
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
    // mottled paper: soft light and dark clouds of tone
    for (var i = 0; i < 70; i++) {
      var x = K.hash(i * 3 + 11) * w, y = K.hash(i * 5 + 17) * h, r = 120 + K.hash(i * 7 + 23) * 360;
      var dark = K.hash(i * 11 + 29) > 0.5;
      var m = g.createRadialGradient(x, y, 0, x, y, r);
      m.addColorStop(0, dark ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.07)");
      m.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = m;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // fibre and specks
    for (var f = 0; f < 2600; f++) {
      var fx = K.hash(f * 13 + 1) * w, fy = K.hash(f * 17 + 2) * h;
      g.fillStyle = K.hash(f * 19 + 3) > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)";
      g.fillRect(fx, fy, 1 + K.hash(f + 4) * 5, 1.2);
    }
    cache[key] = c;
    return c;
  }

  /** Paper fibres, creases and specks over the whole frame, pinned to the screen; three variants that boil. */
  function finishTexture(v) {
    var key = "finish_" + v;
    if (cache[key]) return cache[key];
    var c = canvas(W, H), g = c.getContext("2d");
    for (var i = 0; i < 900; i++) {
      var x = K.hash2(i, v * 101 + 7) * W, y = K.hash2(i * 3, v * 31 + 5) * H;
      g.fillStyle = K.hash2(i, v + 9) > 0.55 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.045)";
      g.fillRect(x, y, 2 + K.hash2(i, 77) * 7, 1.1);
    }
    for (var s = 0; s < 140; s++) {
      g.fillStyle = "rgba(20,20,24," + (0.08 + K.hash2(s, v + 41) * 0.18).toFixed(3) + ")";
      g.beginPath();
      g.arc(K.hash2(s * 7, v + 3) * W, K.hash2(s * 11, v + 13) * H, 0.6 + K.hash2(s, v + 17) * 1.6, 0, Math.PI * 2);
      g.fill();
    }
    // creases (the same on every variant: a fold does not move)
    for (var k = 0; k < 4; k++) {
      var x0 = K.hash(k * 5 + 1) * W, y0 = K.hash(k * 5 + 2) * H * 0.2, x1 = K.hash(k * 5 + 3) * W, y1 = H * (0.8 + K.hash(k * 5 + 4) * 0.2);
      g.lineWidth = 2;
      g.strokeStyle = "rgba(255,255,255,0.05)";
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.strokeStyle = "rgba(0,0,0,0.05)";
      g.beginPath(); g.moveTo(x0 + 2, y0); g.lineTo(x1 + 2, y1); g.stroke();
    }
    cache[key] = c;
    return c;
  }

  /** A 45-degree halftone screen of ink dots whose size follows the tone (0 white … 1 black). */
  function halftone(ctx, tone, scale) {
    var level = Math.round(K.clamp(tone, 0, 1) * 10);
    ctx.__cf = ctx.__cf || {};
    var key = "ht" + level;
    var k = 1 / (scale || 1);
    if (ctx.__cf[key]) { ctx.__cf[key].setTransform(new DOMMatrix().scale(k, k).rotate(45)); return ctx.__cf[key]; }
    var cell = 9;
    var c = canvas(cell, cell), g = c.getContext("2d");
    g.fillStyle = INK;
    g.beginPath();
    g.arc(cell / 2, cell / 2, 0.7 + (level / 10) * 3.7, 0, Math.PI * 2);
    g.fill();
    var pattern = ctx.createPattern(c, "repeat");
    pattern.setTransform(new DOMMatrix().scale(k, k).rotate(45));
    ctx.__cf[key] = pattern;
    return pattern;
  }

  // ---------------------------------------------------------------- cut-outs
  // Each prop stands on y = 0, centred on x = 0, in its own units; parts are filled tones, details are drawn in ink on top.

  function rr(g, x, y, w, h, r) { K.roundRect(g, x, y, w, h, r); }
  function poly(g, pts) { g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); }
  function circ(g, x, y, r) { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); }
  function ell(g, x, y, rx, ry) { g.moveTo(x + rx, y); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
  function line(g, pts, width, colour) {
    g.lineWidth = width; g.strokeStyle = colour || INK; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke();
  }

  var PROPS = {
    ship: { w: 560, h: 450, parts: [
      [0.06, function (g) { g.moveTo(-236, -102); g.lineTo(-66, -380); g.lineTo(-70, -112); g.closePath(); }],
      [0.85, function (g) { g.rect(-68, -392, 9, 316); g.rect(72, -412, 9, 336); }],
      [0.05, function (g) { [[-64, -380], [76, -400]].forEach(function (m) {
        [[0, 62, 46, 58], [72, 152, 58, 72], [162, 262, 72, 84]].forEach(function (s) {
          g.moveTo(m[0] - s[2], m[1] + s[0]); g.quadraticCurveTo(m[0], m[1] + s[0] + 10, m[0] + s[2], m[1] + s[0]);
          g.lineTo(m[0] + s[3], m[1] + s[1]); g.quadraticCurveTo(m[0], m[1] + s[1] - 16, m[0] - s[3], m[1] + s[1]); g.closePath();
        });
      }); }],
      [0.8, function (g) { g.moveTo(-240, -100); g.lineTo(-205, -78); g.lineTo(215, -78); g.lineTo(230, -100); g.lineTo(200, -38); g.quadraticCurveTo(182, 0, 150, 0); g.lineTo(-150, 0); g.quadraticCurveTo(-192, -12, -240, -100); g.closePath(); }],
      [0.85, function (g) { poly(g, [76, -412, 118, -400, 76, -388]); }],
    ], details: function (g) {
      line(g, [-238, -100, -300, -126], 7);
      line(g, [80, -410, 226, -98], 2.5);
      line(g, [-200, -62, 206, -62], 5, "rgba(238,234,222,0.9)");
      for (var i = 0; i < 6; i++) { g.fillStyle = "rgba(238,234,222,0.85)"; g.beginPath(); g.arc(-140 + i * 58, -40, 7, 0, Math.PI * 2); g.fill(); }
    } },
    boat: { w: 380, h: 120, parts: [
      [0.8, function (g) { g.rect(-112, -112, 12, 24); g.rect(100, -112, 12, 24); }],
      [0.5, function (g) { g.moveTo(-185, -92); g.lineTo(185, -92); g.quadraticCurveTo(156, 0, 92, 0); g.lineTo(-92, 0); g.quadraticCurveTo(-156, 0, -185, -92); g.closePath(); }],
    ], details: function (g) {
      line(g, [-182, -86, 182, -86], 9, "rgba(238,234,222,0.85)");
      line(g, [-150, -52, 150, -52], 3);
      line(g, [-118, -24, 118, -24], 3);
      line(g, [-70, -86, -70, -60], 10, "rgba(24,24,28,0.7)"); line(g, [60, -86, 60, -60], 10, "rgba(24,24,28,0.7)");
    } },
    plane: { w: 540, h: 220, parts: [
      [0.15, function (g) { poly(g, [-232, -120, -262, -214, -214, -214, -150, -120]); }],
      [0.08, function (g) { g.moveTo(-232, -124); g.lineTo(200, -124); g.quadraticCurveTo(266, -120, 266, -92); g.quadraticCurveTo(262, -62, 206, -60); g.lineTo(-214, -60); g.quadraticCurveTo(-250, -74, -250, -96); g.closePath(); }],
      [0.35, function (g) { ell(g, -150, -132, 42, 14); }],
      [0.28, function (g) { poly(g, [-36, -74, 42, -74, -40, -18, -92, -18]); }],
      [0.88, function (g) { circ(g, -60, -14, 13); circ(g, 186, -14, 11); }],
    ], details: function (g) {
      line(g, [-60, -60, -60, -26], 5); line(g, [186, -60, 186, -24], 5);
      g.fillStyle = INK;
      for (var x = -168; x < 196; x += 15) g.fillRect(x, -106, 6, 9);
      g.beginPath(); g.moveTo(222, -108); g.lineTo(248, -104); g.lineTo(246, -96); g.lineTo(220, -98); g.closePath(); g.fill();
    } },
    car: { w: 400, h: 190, parts: [
      [0.62, function (g) { g.moveTo(-192, -40); g.lineTo(-186, -96); g.quadraticCurveTo(-180, -112, -150, -113); g.lineTo(-96, -115); g.lineTo(-60, -176); g.lineTo(70, -176); g.lineTo(116, -115); g.lineTo(170, -111); g.quadraticCurveTo(196, -100, 193, -60); g.lineTo(191, -40); g.closePath(); }],
      [0.12, function (g) { poly(g, [-50, -164, 0, -164, 0, -120, -82, -120]); poly(g, [12, -164, 62, -164, 100, -120, 12, -120]); }],
      [0.9, function (g) { circ(g, -110, -40, 40); circ(g, 120, -40, 40); }],
      [0.2, function (g) { circ(g, -110, -40, 14); circ(g, 120, -40, 14); }],
    ], details: function (g) { line(g, [-60, -78, -30, -78], 4); line(g, [60, -78, 90, -78], 4); } },
    train: { w: 460, h: 270, parts: [
      [0.85, function (g) { g.rect(-164, -256, 42, 70); g.rect(-172, -268, 58, 14); }],
      [0.7, function (g) { g.rect(-205, -192, 250, 140); }],
      [0.8, function (g) { g.rect(40, -252, 112, 200); }],
      [0.12, function (g) { g.rect(62, -232, 68, 56); }],
      [0.5, function (g) { poly(g, [-205, -80, -255, -12, -205, -12]); }],
      [0.88, function (g) { circ(g, -140, -40, 36); circ(g, -52, -40, 36); circ(g, 36, -40, 36); circ(g, 114, -30, 26); }],
    ], details: function (g) { line(g, [-140, -40, 36, -40], 7, "rgba(200,200,200,0.9)"); line(g, [-205, -150, 40, -150], 4, "rgba(238,234,222,0.6)"); } },
    barrel: { w: 180, h: 200, parts: [
      [0.55, function (g) { g.moveTo(-62, -200); g.quadraticCurveTo(-88, -100, -62, 0); g.lineTo(62, 0); g.quadraticCurveTo(88, -100, 62, -200); g.closePath(); }],
      [0.4, function (g) { ell(g, 0, -200, 62, 12); }],
    ], details: function (g) {
      [-176, -138, -62, -24].forEach(function (y) { var k = 1 - Math.abs(y + 100) / 100 * 0.24; line(g, [-74 * k - 2, y, 74 * k + 2, y], 7, "rgba(24,24,28,0.85)"); });
      [-30, 0, 30].forEach(function (x) { line(g, [x * 0.9, -196, x * 1.15, -100, x * 0.9, -4], 2, "rgba(24,24,28,0.6)"); });
    } },
    crate: { w: 200, h: 190, parts: [[0.32, function (g) { g.rect(-95, -190, 190, 190); }]], details: function (g) {
      g.lineWidth = 10; g.strokeStyle = "rgba(24,24,28,0.55)"; g.strokeRect(-88, -183, 176, 176);
      line(g, [-88, -126, 88, -126], 3); line(g, [-88, -64, 88, -64], 3); line(g, [-84, -10, 84, -180], 9, "rgba(24,24,28,0.55)");
    } },
    cash: { w: 250, h: 100, parts: [
      [0.1, function (g) { g.rect(-120, -100, 240, 100); }],
      [0.48, function (g) { g.rect(-18, -102, 36, 104); }],
      [0.3, function (g) { circ(g, -64, -50, 22); }],
    ], details: function (g) {
      g.lineWidth = 3; g.strokeStyle = "rgba(24,24,28,0.6)"; g.strokeRect(-110, -90, 220, 80);
      g.fillStyle = INK; g.font = "700 22px " + SERIF; g.textBaseline = "middle"; g.textAlign = "center";
      g.fillText("20", -92, -74); g.fillText("20", 92, -24);
    } },
    letter: { w: 300, h: 220, parts: [[0.04, function (g) { g.rect(-150, -220, 300, 220); }]], details: function (g) {
      for (var k = 0; k < 6; k++) {
        var y = -188 + k * 30, end = 110 - K.hash(k + 3) * 90;
        var pts = [];
        for (var x = -122; x < end; x += 7) pts.push(x, y + Math.sin(x * 0.28 + k) * 4 + Math.sin(x * 0.09) * 2);
        line(g, pts, 3, "rgba(24,24,28,0.85)");
      }
    } },
    briefcase: { w: 290, h: 215, parts: [
      [0.85, function (g) { g.moveTo(-50, -170); g.lineTo(-50, -200); g.quadraticCurveTo(-50, -214, -36, -214); g.lineTo(36, -214); g.quadraticCurveTo(50, -214, 50, -200); g.lineTo(50, -170); g.lineTo(34, -170); g.lineTo(34, -198); g.lineTo(-34, -198); g.lineTo(-34, -170); g.closePath(); }],
      [0.86, function (g) { rr(g, -140, -175, 280, 175, 18); }],
      [0.3, function (g) { g.rect(-82, -142, 28, 18); g.rect(54, -142, 28, 18); }],
    ], details: function (g) { line(g, [-136, -128, 136, -128], 3, "rgba(238,234,222,0.35)"); } },
    key: { w: 330, h: 112, parts: [[0.38, function (g) {
      circ(g, -110, -56, 52); g.rect(-62, -68, 214, 24); g.rect(100, -46, 18, 40); g.rect(128, -46, 18, 28); g.rect(72, -46, 14, 22);
    }]], details: function (g) { g.fillStyle = EDGE; g.beginPath(); g.arc(-110, -56, 20, 0, Math.PI * 2); g.fill(); } },
    map: { w: 340, h: 230, parts: [
      [0.05, function (g) { poly(g, [-165, -220, -55, -205, -55, 0, -165, -15]); }],
      [0.16, function (g) { poly(g, [-55, -205, 55, -220, 55, -15, -55, 0]); }],
      [0.07, function (g) { poly(g, [55, -220, 165, -205, 165, 0, 55, -15]); }],
    ], details: function (g) {
      var pts = []; for (var y = -200; y < -10; y += 8) pts.push(-30 + Math.sin(y * 0.05) * 40 + Math.sin(y * 0.13) * 12, y); line(g, pts, 3);
      g.setLineDash([10, 9]); line(g, [-130, -40, -60, -90, 30, -110, 110, -160], 4); g.setLineDash([]);
      line(g, [96, -174, 124, -146], 6, RED); line(g, [124, -174, 96, -146], 6, RED);
    } },
    person: { w: 300, h: 330, parts: [
      [0.52, function (g) { g.moveTo(-150, 0); g.quadraticCurveTo(-150, -118, -60, -140); g.lineTo(60, -140); g.quadraticCurveTo(150, -118, 150, 0); g.closePath(); }],
      [0.05, function (g) { g.rect(-26, -172, 52, 40); poly(g, [-44, -140, 0, -96, -6, -140]); poly(g, [44, -140, 0, -96, 6, -140]); }],
      [0.9, function (g) { poly(g, [-10, -128, 10, -128, 16, -40, 0, -22, -16, -40]); }],
      [0.05, function (g) { ell(g, 0, -236, 66, 78); ell(g, -66, -230, 10, 18); ell(g, 66, -230, 10, 18); }],
      [0.88, function (g) { g.moveTo(-70, -244); g.quadraticCurveTo(-72, -322, 0, -320); g.quadraticCurveTo(72, -322, 70, -244); g.quadraticCurveTo(36, -282, -70, -244); g.closePath(); }],
    ], details: function (g) {
      g.fillStyle = INK; g.beginPath(); g.arc(-24, -232, 6, 0, Math.PI * 2); g.arc(24, -232, 6, 0, Math.PI * 2); g.fill();
      line(g, [0, -222, -6, -204, 3, -202], 3); line(g, [-16, -186, 16, -186], 3);
    } },
    house: { w: 300, h: 300, parts: [
      [0.8, function (g) { g.rect(60, -280, 30, 80); }],
      [0.18, function (g) { g.rect(-120, -170, 240, 170); }],
      [0.82, function (g) { poly(g, [-152, -164, 0, -292, 152, -164]); }],
      [0.75, function (g) { g.rect(-25, -100, 50, 100); }],
      [0.42, function (g) { g.rect(-96, -142, 50, 46); g.rect(46, -142, 50, 46); }],
    ], details: function (g) { line(g, [-71, -142, -71, -96], 3); line(g, [71, -142, 71, -96], 3); line(g, [-96, -119, -46, -119], 3); line(g, [46, -119, 96, -119], 3); } },
    clock: { w: 250, h: 250, parts: [[0.05, function (g) { circ(g, 0, -122, 118); }]], details: function (g) {
      g.lineWidth = 14; g.strokeStyle = INK; g.beginPath(); g.arc(0, -122, 110, 0, Math.PI * 2); g.stroke();
      for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; line(g, [Math.cos(a) * 84, -122 + Math.sin(a) * 84, Math.cos(a) * 96, -122 + Math.sin(a) * 96], i % 3 ? 3 : 6); }
      line(g, [0, -122, -46, -152], 9); line(g, [0, -122, 52, -192], 6);
      g.fillStyle = INK; g.beginPath(); g.arc(0, -122, 9, 0, Math.PI * 2); g.fill();
    } },
    anchor: { w: 300, h: 330, parts: [[0.82, function (g) {
      circ(g, 0, -304, 26); g.rect(-12, -280, 24, 262); g.rect(-92, -254, 184, 22);
      g.moveTo(-134, -112); g.quadraticCurveTo(-112, -6, 0, -6); g.quadraticCurveTo(112, -6, 134, -112); g.lineTo(112, -102); g.quadraticCurveTo(92, -40, 0, -36); g.quadraticCurveTo(-92, -40, -112, -102); g.closePath();
      poly(g, [-134, -112, -152, -150, -104, -118]); poly(g, [134, -112, 152, -150, 104, -118]);
    }]], details: function (g) { g.fillStyle = EDGE; g.beginPath(); g.arc(0, -304, 11, 0, Math.PI * 2); g.fill(); } },
    phone: { w: 170, h: 300, parts: [
      [0.86, function (g) { rr(g, -78, -300, 156, 300, 26); }],
      [0.25, function (g) { rr(g, -64, -280, 128, 252, 10); }],
      [0.05, function (g) { rr(g, -54, -262, 86, 34, 10); rr(g, -32, -214, 86, 34, 10); rr(g, -54, -166, 70, 34, 10); }],
    ], details: function () {} },
    lighthouse: { w: 200, h: 460, parts: [
      [0.85, function (g) { poly(g, [-44, -400, 0, -452, 44, -400]); }],
      [0.3, function (g) { g.rect(-36, -402, 72, 58); }],
      [0.85, function (g) { g.rect(-62, -348, 124, 16); }],
      [0.08, function (g) { poly(g, [-70, 0, -46, -332, 46, -332, 70, 0]); }],
      [0.82, function (g) { [[-80, -140], [-220, -280]].forEach(function (b) { var w0 = 46 + (b[0] + 332) / 332 * 24, w1 = 46 + (b[1] + 332) / 332 * 24; poly(g, [-w0, b[0], -w1, b[1], w1, b[1], w0, b[0]]); }); }],
    ], details: function (g) { g.fillStyle = "rgba(255,250,220,0.9)"; g.fillRect(-26, -392, 52, 36); } },
    cloud: { w: 420, h: 170, parts: [[0.2, function (g) {
      circ(g, -120, -60, 62); circ(g, -40, -100, 78); circ(g, 60, -90, 70); circ(g, 140, -56, 56); g.rect(-180, -60, 376, 60);
    }, false]], details: function () {} },
  };

  /**
   * Draws a cut-out: the white scissor edge with its soft shadow (one silhouette, so one shadow), then each part in its tone with a
   * halftone screen and a soft shade, then the ink details. `lift` (0..1) raises the shadow while it is landing.
   */
  function cutout(ctx, name, x, y, scale, rot, lift, seed, t, opts) {
    var prop = PROPS[name];
    if (!prop) return;
    var b = boilOf(t);
    var jx = (K.hash2(seed, b) - 0.5) * 3, jy = (K.hash2(seed + 7, b) - 0.5) * 3, jr = (K.hash2(seed + 13, b) - 0.5) * 0.014;
    var tones = opts && opts.night ? 0.12 : 0;
    ctx.save();
    ctx.translate(x + jx, y + jy);
    ctx.rotate((rot || 0) + jr);
    ctx.scale(scale, scale);
    if (opts && opts.flip) ctx.scale(-1, 1);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0," + (0.34 + lift * 0.1).toFixed(3) + ")";
    ctx.shadowBlur = 14 + lift * 26;
    ctx.shadowOffsetY = 8 + lift * 24;
    ctx.shadowOffsetX = 3 + lift * 8;
    ctx.fillStyle = EDGE; ctx.strokeStyle = EDGE; ctx.lineJoin = "round";
    ctx.lineWidth = 15 / scale;
    ctx.beginPath();
    for (var i = 0; i < prop.parts.length; i++) prop.parts[i][1](ctx);
    ctx.fill(); ctx.stroke();
    ctx.restore();
    for (var p = 0; p < prop.parts.length; p++) {
      var tone = K.clamp(prop.parts[p][0] + tones, 0, 1);
      var lightness = Math.round(250 - tone * 150);
      ctx.beginPath();
      prop.parts[p][1](ctx);
      ctx.fillStyle = "rgb(" + lightness + "," + lightness + "," + (lightness + 2) + ")";
      ctx.fill();
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = halftone(ctx, tone, scale);
      ctx.fill();
      ctx.restore();
      if (prop.parts[p][2] !== false) { ctx.lineWidth = 2.2 / scale; ctx.strokeStyle = "rgba(24,24,28,0.75)"; ctx.stroke(); }
    }
    var shadeGrad = ctx.createLinearGradient(0, -prop.h, 0, 0);
    shadeGrad.addColorStop(0, "rgba(255,255,255,0.10)");
    shadeGrad.addColorStop(1, "rgba(0,0,0,0.16)");
    ctx.beginPath();
    for (var q = 0; q < prop.parts.length; q++) prop.parts[q][1](ctx);
    ctx.fillStyle = shadeGrad;
    ctx.fill();
    prop.details(ctx);
    ctx.restore();
  }

  // ---------------------------------------------------------------- paper, tags, letters

  /** A rough-cut paper rectangle (deterministic jitter on the corners and a few notches along the edges). */
  function scrap(ctx, x, y, w, h, seed, rough) {
    var r = rough === undefined ? 5 : rough;
    var j = function (k) { return (K.hash2(seed, k) - 0.5) * 2 * r; };
    ctx.beginPath();
    ctx.moveTo(x + j(1), y + j(2));
    var n = Math.max(2, Math.round(w / 40));
    for (var i = 1; i <= n; i++) ctx.lineTo(x + (w * i) / n + j(10 + i), y + j(30 + i) * 0.6);
    ctx.lineTo(x + w + j(3), y + h + j(4));
    for (var k = n - 1; k >= 0; k--) ctx.lineTo(x + (w * k) / n + j(50 + k), y + h + j(70 + k) * 0.6);
    ctx.closePath();
  }

  function paperFill(ctx, colour, lift) {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0," + (0.32 + lift * 0.1).toFixed(3) + ")";
    ctx.shadowBlur = 10 + lift * 20;
    ctx.shadowOffsetY = 6 + lift * 16;
    ctx.shadowOffsetX = 2;
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.restore();
  }

  /** A typed tag on yellow (or black) paper, slapped on at `at`. */
  function tag(ctx, value, cx, cy, lt, at, seed, t, o) {
    var s = slap(lt, at);
    if (!s) return;
    var dark = o && o.dark;
    var size = (o && o.size) || 34;
    var b = boilOf(t);
    ctx.save();
    ctx.font = "700 " + size + "px " + TYPE;
    var text = String(value).toUpperCase();
    var w = ctx.measureText(text).width + size * 1.1, h = size * 1.55;
    ctx.translate(cx + (K.hash2(seed, b) - 0.5) * 2.4, cy + (K.hash2(seed + 1, b) - 0.5) * 2.4);
    ctx.rotate(((K.hash(seed) - 0.5) * 5 + (K.hash2(seed + 2, b) - 0.5) * 0.8) * Math.PI / 180);
    ctx.scale(s.s, s.s);
    scrap(ctx, -w / 2, -h / 2, w, h, seed, 3);
    paperFill(ctx, dark ? "rgb(28,28,32)" : YELLOW, s.lift);
    ctx.fillStyle = dark ? "rgb(240,238,230)" : INK;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, 0, 2);
    ctx.restore();
  }

  var RANSOM_FONTS = [
    function (size) { return "800 " + size + "px " + SERIF; },
    function (size) { return "italic 700 " + size + "px " + SERIF; },
    function (size) { return "700 " + size + "px " + TYPE; },
    function (size) { return "700 " + size + "px \"DejaVu Serif\", Georgia, serif"; },
  ];

  /** A figure in ransom-note letters: each character on its own scrap, landing one every 2–3 frames. Returns the last landing time. */
  function ransomNote(ctx, value, cx, cy, height, lt, at, seed, t, o) {
    var chars = String(value).split("");
    var loss = o && o.loss;
    var widths = chars.map(function (c) { return c === " " ? 0.32 : c === "," || c === "." || c === "'" ? 0.42 : 0.72; });
    var total = widths.reduce(function (a, b) { return a + b; }, 0) * height + (chars.length - 1) * height * 0.04;
    var maxW = (o && o.maxWidth) || 940;
    var k = total > maxW ? maxW / total : 1;
    var h = height * k;
    var x = cx - (total * k) / 2;
    var b = boilOf(t);
    var landed = at;
    for (var i = 0; i < chars.length; i++) {
      var c = chars[i];
      var w = widths[i] * h;
      var when = at + i * ((i % 2 ? 3 : 2) / FPS) + Math.floor(i / 2) * (1 / FPS);
      landed = when;
      if (c !== " ") {
        var sl = slap(lt, when);
        if (sl) {
          var r = K.hash2(seed, i * 3 + 1);
          var palette = loss ? [["rgb(178,24,30)", "rgb(246,240,230)"], ["rgb(240,236,226)", "rgb(178,24,30)"], ["rgb(28,28,32)", "rgb(240,236,226)"]]
            : [["rgb(28,28,32)", "rgb(240,236,226)"], [YELLOW, INK], ["rgb(240,236,226)", INK], ["rgb(28,28,32)", YELLOW]];
          var pair = palette[Math.floor(r * palette.length)];
          var font = RANSOM_FONTS[Math.floor(K.hash2(seed, i * 5 + 2) * RANSOM_FONTS.length)];
          var size = h * (0.62 + K.hash2(seed, i * 7 + 3) * 0.16);
          var sw = w * (0.94 + K.hash2(seed, i * 11) * 0.12), sh = h * (0.86 + K.hash2(seed, i * 13) * 0.2);
          ctx.save();
          ctx.translate(x + w / 2 + (K.hash2(seed + i, b) - 0.5) * 2.4, cy + (K.hash2(seed, i * 17) - 0.5) * h * 0.14 + (K.hash2(seed + i + 50, b) - 0.5) * 2.4);
          ctx.rotate(((K.hash2(seed, i * 19) - 0.5) * 12) * Math.PI / 180);
          ctx.scale(sl.s, sl.s);
          scrap(ctx, -sw / 2, -sh / 2, sw, sh, seed * 31 + i, 4);
          paperFill(ctx, pair[0], sl.lift);
          ctx.fillStyle = pair[1];
          ctx.font = font(size);
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(c, 0, size * 0.06);
          ctx.restore();
        }
      }
      x += w + height * k * 0.04;
    }
    return { end: landed, width: total * k, height: h };
  }

  function measureSerif(ctx, value, size) {
    ctx.save(); ctx.font = "800 " + size + "px " + SERIF; var w = ctx.measureText(String(value)).width; ctx.restore(); return w;
  }

  /** Serif type, letter by letter from `at` at `cps` characters a second; returns its width and the time the last letter lands. */
  function typeSerif(ctx, value, x, y, size, lt, at, cps, o) {
    var font = ((o && o.italic) ? "italic 700 " : "800 ") + size + "px " + SERIF;
    ctx.save();
    ctx.font = font;
    var full = String(value);
    var width = ctx.measureText(full).width;
    var shown = lt < at ? "" : full.slice(0, Math.min(full.length, Math.floor((lt - at) * cps) + 1));
    ctx.fillStyle = (o && o.colour) || INK;
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    if (o && o.shadow) { ctx.shadowColor = "rgba(0,0,0,0.25)"; ctx.shadowOffsetY = 3; ctx.shadowBlur = 4; }
    ctx.fillText(shown, x - width / 2, y);
    ctx.restore();
    return { width: width, end: at + full.length / cps };
  }

  /** The highlighter: a yellow band swept left to right behind a line of type, slightly uneven at the ends. */
  function highlighter(ctx, cx, cy, w, h, lt, at, seed) {
    if (lt < at) return;
    var p = K.move(lt, at, 0.32, "wind");
    var x0 = cx - w / 2 - 18, x1 = x0 + (w + 36) * p;
    ctx.save();
    ctx.fillStyle = "rgba(236,214,40,0.94)";
    ctx.beginPath();
    ctx.moveTo(x0, cy - h / 2 + (K.hash(seed) - 0.5) * 6);
    ctx.lineTo(x1, cy - h / 2 + (K.hash(seed + 1) - 0.5) * 8);
    ctx.lineTo(x1 + 6, cy + h / 2 + (K.hash(seed + 2) - 0.5) * 8);
    ctx.lineTo(x0 + 4, cy + h / 2 + (K.hash(seed + 3) - 0.5) * 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ---------------------------------------------------------------- marker ink (draws on, boils in three variants)

  function strokeOn(ctx, pts, p, o) {
    if (p <= 0 || pts.length < 4) return;
    var v = boilOf(o.t) % 3, jit = o.jitter === undefined ? 2.2 : o.jitter, seed = o.seed || 1;
    var q = [];
    for (var i = 0; i < pts.length; i += 2) q.push(pts[i] + (K.hash2(seed * 131 + i, v * 977) - 0.5) * jit, pts[i + 1] + (K.hash2(seed * 173 + i, v * 571) - 0.5) * jit);
    var lengths = [0], total = 0;
    for (var k = 2; k < q.length; k += 2) { total += Math.hypot(q[k] - q[k - 2], q[k + 1] - q[k - 1]); lengths.push(total); }
    var stop = total * K.clamp(p, 0, 1);
    ctx.save();
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.lineWidth = o.width || 10;
    ctx.strokeStyle = o.colour || RED;
    if (o.dash) ctx.setLineDash(o.dash);
    if (o.shadow) { ctx.shadowColor = "rgba(0,0,0,0.28)"; ctx.shadowOffsetY = 4; ctx.shadowOffsetX = 2; ctx.shadowBlur = 3; }
    ctx.beginPath();
    ctx.moveTo(q[0], q[1]);
    var endX = q[0], endY = q[1], angle = 0;
    for (var m = 2; m < q.length; m += 2) {
      var li = m / 2;
      if (lengths[li] <= stop) { ctx.lineTo(q[m], q[m + 1]); endX = q[m]; endY = q[m + 1]; angle = Math.atan2(q[m + 1] - q[m - 1], q[m] - q[m - 2]); }
      else {
        var f = (stop - lengths[li - 1]) / Math.max(1e-6, lengths[li] - lengths[li - 1]);
        endX = q[m - 2] + (q[m] - q[m - 2]) * f; endY = q[m - 1] + (q[m + 1] - q[m - 1]) * f;
        angle = Math.atan2(q[m + 1] - q[m - 1], q[m] - q[m - 2]);
        ctx.lineTo(endX, endY);
        break;
      }
    }
    ctx.stroke();
    if (o.arrow && p >= 0.97) {
      ctx.setLineDash([]);
      var a = 26;
      ctx.beginPath();
      ctx.moveTo(endX - Math.cos(angle - 0.5) * a, endY - Math.sin(angle - 0.5) * a);
      ctx.lineTo(endX, endY);
      ctx.lineTo(endX - Math.cos(angle + 0.5) * a, endY - Math.sin(angle + 0.5) * a);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** The point a fraction `p` of the way along a polyline (by length), and the direction there. */
  function pointAt(pts, p) {
    var lengths = [0], total = 0;
    for (var k = 2; k < pts.length; k += 2) { total += Math.hypot(pts[k] - pts[k - 2], pts[k + 1] - pts[k - 1]); lengths.push(total); }
    var want = total * K.clamp(p, 0, 1);
    for (var i = 1; i < lengths.length; i++) {
      if (lengths[i] >= want) {
        var f = (want - lengths[i - 1]) / Math.max(1e-6, lengths[i] - lengths[i - 1]);
        var ax = pts[i * 2 - 2], ay = pts[i * 2 - 1], bx = pts[i * 2], by = pts[i * 2 + 1];
        return { x: ax + (bx - ax) * f, y: ay + (by - ay) * f, angle: Math.atan2(by - ay, bx - ax) };
      }
    }
    var n = pts.length;
    return { x: pts[n - 2], y: pts[n - 1], angle: Math.atan2(pts[n - 1] - pts[n - 3], pts[n - 2] - pts[n - 4]) };
  }

  function ringPts(cx, cy, rx, ry, seed) {
    var pts = [], a0 = -2.3 + K.hash(seed) * 0.6, turns = 1.14;
    for (var i = 0; i <= 64; i++) {
      var a = a0 + (i / 64) * Math.PI * 2 * turns;
      var wob = 1 + 0.035 * Math.sin(3 * a + seed) + (i / 64) * 0.06;
      pts.push(cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob);
    }
    return pts;
  }
  function curvePts(ax, ay, bx, by, bend) {
    var mx = (ax + bx) / 2 - (by - ay) * bend, my = (ay + by) / 2 + (bx - ax) * bend;
    var pts = [];
    for (var i = 0; i <= 28; i++) { var u = i / 28; pts.push((1 - u) * (1 - u) * ax + 2 * (1 - u) * u * mx + u * u * bx, (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * my + u * u * by); }
    return pts;
  }
  function questionPts(cx, cy, s) {
    var pts = [];
    for (var i = 0; i <= 20; i++) { var a = Math.PI * 1.08 + (i / 20) * Math.PI * 1.45; pts.push(cx + Math.cos(a) * 40 * s, cy - 50 * s + Math.sin(a) * 42 * s); }
    pts.push(cx + 4 * s, cy + 2 * s, cx + 2 * s, cy + 26 * s);
    return pts;
  }

  // ---------------------------------------------------------------- the FIG card and the caption strip (pinned to the screen)

  function figCard(ctx, index, title, lt, t) {
    var s = slap(lt, 0.1);
    if (!s) return;
    var b = boilOf(t);
    ctx.save();
    ctx.font = "800 50px " + SERIF;
    var w = Math.max(300, ctx.measureText(title).width + 64), h = 148;
    ctx.translate(48 + w / 2 + (K.hash2(index, b) - 0.5) * 2, 84 + h / 2 + (K.hash2(index + 9, b) - 0.5) * 2);
    ctx.rotate(-0.6 * Math.PI / 180);
    ctx.scale(s.s, s.s);
    scrap(ctx, -w / 2, -h / 2, w, h, 900 + index, 4);
    paperFill(ctx, PAPER, s.lift);
    ctx.fillStyle = YELLOW;
    ctx.fillRect(-w / 2 + 26, -h / 2 + 20, 118, 34);
    ctx.fillStyle = INK;
    ctx.font = "700 24px " + TYPE;
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText("FIG. " + (index + 1 < 10 ? "0" : "") + (index + 1), -w / 2 + 34, -h / 2 + 38);
    ctx.font = "800 50px " + SERIF;
    ctx.fillText(title, -w / 2 + 30, h / 2 - 42);
    ctx.restore();
  }

  var CAPTION_TOP = 1490;
  function captionStrip(ctx, value, lt, seed, t) {
    var s = slap(lt, 0.16);
    if (!s) return;
    ctx.save();
    ctx.font = "700 42px " + TYPE;
    var lines = K.wrap(ctx, value, W - 230);
    var lh = 56, h = lines.length * lh + 52, w = W - 130;
    var b = boilOf(t);
    ctx.translate(W / 2 + (K.hash2(seed, b) - 0.5) * 2, CAPTION_TOP + h / 2 + (K.hash2(seed + 3, b) - 0.5) * 2);
    ctx.rotate(0.35 * Math.PI / 180);
    ctx.scale(s.s, s.s);
    scrap(ctx, -w / 2, -h / 2, w, h, 700 + seed, 4);
    paperFill(ctx, PAPER, s.lift);
    var chars = Math.floor(Math.max(0, lt - 0.26) * 44);
    ctx.fillStyle = INK;
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    var used = 0;
    for (var i = 0; i < lines.length; i++) {
      var shown = lines[i].slice(0, Math.max(0, chars - used));
      used += lines[i].length + 1;
      ctx.fillText(shown, -w / 2 + 50, -h / 2 + 28 + i * lh);
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- the wall, the camera, the weather

  function wall(ctx, mood, t, flash) {
    ctx.drawImage(wallTexture(mood), -WALL_PAD, -WALL_PAD);
    if (flash > 0) { ctx.fillStyle = "rgba(235,240,255," + (0.5 * flash).toFixed(3) + ")"; ctx.fillRect(-WALL_PAD, -WALL_PAD, W + WALL_PAD * 2, H + WALL_PAD * 2); }
  }

  /** One soft diagonal beam of light drifting across the wall (screen space). */
  function beam(ctx, t, mood) {
    var off = Math.sin(t * 0.18) * 260 + t * 6;
    ctx.save();
    ctx.translate(W / 2 + off, H / 2);
    ctx.rotate(-0.42);
    var g = ctx.createLinearGradient(-340, 0, 340, 0);
    var a = mood === "night" || mood === "storm" ? 0.07 : 0.11;
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, "rgba(255,255,255," + a + ")");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-340, -H * 1.2, 680, H * 2.4);
    ctx.restore();
  }

  /** The camera: always moving. A slow zoom, pan and tilt per scene, plus a handheld drift. */
  function sceneCamera(entry, lt, t) {
    var i = entry.index, len = entry.len;
    var p = K.move(lt, -TRANS / 2, len + TRANS, "drift");
    var inward = K.hash(i * 3 + 1) > 0.35;
    var z0 = 1.06 + K.hash(i * 5 + 2) * 0.04, z1 = 1.16 + K.hash(i * 7 + 3) * 0.08;
    var z = inward ? K.lerp(z0, z1, p) : K.lerp(z1, z0, p);
    var pan = (40 + K.hash(i * 11 + 4) * 80) * (K.hash(i * 13 + 5) > 0.5 ? 1 : -1);
    var tilt = (0.5 + K.hash(i * 17 + 6) * 0.8) * (K.hash(i * 19 + 7) > 0.5 ? 1 : -1) * Math.PI / 180;
    var cx = W / 2 + K.lerp(-pan / 2, pan / 2, p), cy = H / 2 + K.lerp(-pan / 5, pan / 5, p);
    return { cx: cx, cy: cy, z: z, rot: K.lerp(-tilt / 2, tilt / 2, p) };
  }
  function boardCamera(entry, lt) {
    var L = entry.len;
    var keys = [
      { at: 0, cx: 540, cy: 950, z: 1.02, rot: -0.004 },
      { at: 0.36, cx: 540, cy: 940, z: 1.07, rot: 0.004 },
      { at: 0.52, cx: 540, cy: 1230, z: 1.42, rot: 0.012 },
      { at: 0.64, cx: 560, cy: 1250, z: 1.5, rot: 0.008 },
      { at: 0.78, cx: 540, cy: 930, z: 1.62, rot: -0.01 },
      { at: 1.0, cx: 548, cy: 950, z: 1.7, rot: -0.014 },
    ];
    var u = lt / L;
    for (var k = 1; k < keys.length; k++) {
      if (u <= keys[k].at || k === keys.length - 1) {
        var a = keys[k - 1], b = keys[k];
        var f = K.move(u, a.at, b.at - a.at, k === 2 || k === 4 ? "heavy" : "drift");
        return { cx: K.lerp(a.cx, b.cx, f), cy: K.lerp(a.cy, b.cy, f), z: K.lerp(a.z, b.z, f), rot: K.lerp(a.rot, b.rot, f) };
      }
    }
    return keys[0];
  }
  function applyCamera(ctx, cam, t, seed) {
    var hx = Math.sin(t * 0.9 + seed) * 5 + Math.sin(t * 2.1 + seed * 2) * 2.5;
    var hy = Math.sin(t * 1.15 + seed * 3) * 4 + Math.sin(t * 2.7) * 2;
    var hr = Math.sin(t * 0.7 + seed) * 0.0022;
    ctx.translate(W / 2 + hx, H / 2 + hy);
    ctx.rotate(cam.rot + hr);
    ctx.scale(cam.z, cam.z);
    ctx.translate(-cam.cx, -cam.cy);
  }

  function ground(ctx, kind, y, t) {
    var x0 = -WALL_PAD, x1 = W + WALL_PAD, bottom = H + WALL_PAD;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 16; ctx.shadowOffsetY = -4;
    ctx.beginPath();
    if (kind === "sea") {
      ctx.moveTo(x0, bottom);
      for (var x = x0; x <= x1; x += 20) ctx.lineTo(x, y + Math.sin(x * 0.03 + twos(t) * 1.4) * 7);
      ctx.lineTo(x1, bottom);
    } else ctx.rect(x0, y, x1 - x0, bottom - y);
    ctx.closePath();
    ctx.fillStyle = kind === "sea" ? "rgb(40,52,80)" : kind === "plain" ? "rgb(92,90,86)" : "rgb(46,54,74)";
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.fillStyle = halftone(ctx, 0.6);
    ctx.globalAlpha = 0.25;
    ctx.fillRect(x0, y + 6, x1 - x0, bottom - y);
    ctx.restore();
    if (kind === "sea") {
      for (var r = 0; r < 4; r++) {
        var yy = y + 60 + r * 70, shift = (twos(t) * 30 * (r % 2 ? 1 : -1)) % 120;
        for (var k = -6; k < 14; k++) line(ctx, [x0 + k * 120 + shift + r * 40, yy, x0 + k * 120 + shift + r * 40 + 50, yy - 6, x0 + k * 120 + shift + r * 40 + 90, yy], 4, "rgba(238,234,222,0.5)");
      }
    } else if (kind === "runway" || kind === "road") {
      ctx.save(); ctx.setLineDash([46, 40]);
      line(ctx, [x0, y + 110, x1, y + 110], 9, kind === "runway" ? YELLOW : "rgba(238,234,222,0.85)");
      ctx.restore();
      if (kind === "runway") for (var d = x0; d < x1; d += 64) { ctx.fillStyle = "rgba(238,234,222,0.8)"; ctx.fillRect(d, y + 26, 6, 6); }
    } else if (kind === "rails") {
      for (var s = x0; s < x1; s += 46) { ctx.fillStyle = "rgba(20,20,24,0.55)"; ctx.fillRect(s, y + 4, 16, 34); }
      line(ctx, [x0, y + 10, x1, y + 10], 6, "rgba(210,210,210,0.8)"); line(ctx, [x0, y + 32, x1, y + 32], 6, "rgba(210,210,210,0.8)");
    }
  }
  var GROUND_OF = { ship: "sea", boat: "sea", lighthouse: "sea", anchor: "sea", plane: "runway", car: "road", train: "rails" };

  function rain(ctx, t) {
    var tq = twos(t);
    ctx.save();
    ctx.strokeStyle = "rgba(220,228,240,0.22)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (var i = 0; i < 120; i++) {
      var x = K.hash(i * 3 + 1) * (W + 400) - 200, sp = 1400 + K.hash(i * 5 + 2) * 600;
      var y = ((K.hash(i * 7 + 3) * H + tq * sp) % (H + 200)) - 100;
      ctx.moveTo(x, y); ctx.lineTo(x - 14, y + 46);
    }
    ctx.stroke();
    ctx.restore();
  }

  // ---------------------------------------------------------------- the scenes (world space, 1080 x 1920, before the camera)

  function inkFor(mood) { return mood === "night" || mood === "storm" ? "rgb(236,232,222)" : INK; }

  function drawDate(ctx, sc, lt, t, mood, idx) {
    var night = mood !== "day";
    var groundKind = GROUND_OF[sc.prop] || "plain";
    var gy = 1210;
    cutout(ctx, "cloud", 230 + twos(t) * 6, 930, 0.7, 0, 0, idx * 50 + 1, t, { night: night });
    cutout(ctx, "cloud", 860 - twos(t) * 5, 860, 0.55, 0, 0, idx * 50 + 2, t, { night: night });
    ground(ctx, groundKind, gy, t);
    var dateEnd = 0.3 + String(sc.date).length / 22;
    highlighter(ctx, 540, 476, measureSerif(ctx, sc.date, 92), 98, lt, dateEnd + 0.06, idx * 9 + 2);
    var lit = lt >= dateEnd + 0.38;
    var typed = typeSerif(ctx, sc.date, 540, 470, 92, lt, 0.3, 22, { colour: lit ? INK : inkFor(mood) });
    var note = ransomNote(ctx, sc.year, 540, 665, 200, lt, typed.end + 0.25, idx * 97 + 11, t, {});
    var prop = PROPS[sc.prop];
    var scale = Math.min(1.1, 600 / prop.w, 430 / prop.h);
    var s = slap(lt, note.end + 0.25);
    var sink = groundKind === "sea" ? 28 : 0;
    if (s) cutout(ctx, sc.prop, 540, gy + sink, scale * s.s, 0, s.lift, idx * 50 + 3, t, {});
    if (sc.place) tag(ctx, sc.place, 420, gy + 100, lt, note.end + 0.6, idx * 50 + 4, t, {});
  }

  function drawObject(ctx, sc, lt, t, mood, idx) {
    var prop = PROPS[sc.prop];
    var scale = Math.min(2.2, 700 / prop.w, 470 / prop.h);
    var s = slap(lt, 0.28);
    if (s) cutout(ctx, sc.prop, 560, 1250, scale * s.s, -0.03, s.lift, idx * 50 + 3, t, {});
    var typed = typeSerif(ctx, sc.word, 540, 480, 124, lt, 0.7, 12, { colour: inkFor(mood) });
    strokeOn(ctx, curvePts(540 - typed.width / 2 - 10, 558, 540 + typed.width / 2 + 16, 552, -0.03), K.move(lt, typed.end + 0.05, 0.34, "wind"), { t: t, width: 11, seed: idx + 3 });
    var top = 1250 - prop.h * scale - 40;
    strokeOn(ctx, curvePts(330, 610, 480, Math.max(640, top), 0.25), K.move(lt, typed.end + 0.4, 0.45, "wind"), { t: t, width: 6, colour: inkFor(mood), dash: [18, 14], seed: idx + 5, arrow: true, jitter: 1.2 });
    if (sc.tag) tag(ctx, sc.tag, 380, 1340, lt, typed.end + 0.7, idx * 50 + 4, t, {});
  }

  function drawNumber(ctx, sc, lt, t, mood, idx) {
    var typed = typeSerif(ctx, sc.lead, 540, 450, 68, lt, 0.3, 18, { italic: true, colour: inkFor(mood) });
    var note = ransomNote(ctx, sc.figure, 540, 645, 210, lt, typed.end + 0.2, idx * 97 + 17, t, { loss: sc.loss });
    if (sc.loss) strokeOn(ctx, ringPts(540, 645, note.width / 2 + 60, 150, idx + 2), K.move(lt, note.end + 0.25, 0.4, "wind"), { t: t, width: 10, seed: idx + 9 });
    var prop = PROPS[sc.prop];
    var scale = Math.min(1.1, 520 / (prop.w * Math.min(sc.count, 4)) * 1.3, 220 / prop.h);
    var w = prop.w * scale * 0.9, hgt = prop.h * scale * 0.82;
    var cap = Math.max(1, Math.min(sc.count, Math.floor(860 / w)));
    var placed = 0, row = 0, base = 1340;
    var start = note.end + 0.45;
    while (placed < sc.count) {
      var inRow = Math.min(cap - row, sc.count - placed);
      if (inRow <= 0) inRow = 1;
      for (var k = 0; k < inRow; k++) {
        var x = 540 + (k - (inRow - 1) / 2) * w + (K.hash(placed + idx) - 0.5) * 14;
        var s = slap(lt, start + placed * (3 / FPS));
        if (s) cutout(ctx, sc.prop, x, base - row * hgt, scale * s.s, (K.hash(placed * 7 + idx) - 0.5) * 0.12, s.lift, idx * 50 + 10 + placed, t, {});
        placed++;
      }
      row++;
    }
    if (sc.tag) tag(ctx, sc.tag, 540, 850, lt, start + sc.count * (3 / FPS) + 0.2, idx * 50 + 4, t, { dark: true });
  }

  function drawJourney(ctx, sc, lt, t, mood, idx, len) {
    var night = mood !== "day";
    cutout(ctx, "cloud", 250 - twos(t) * 8, 470, 1.0, 0, 0, idx * 50 + 1, t, { night: night });
    cutout(ctx, "cloud", 880 + twos(t) * 6, 400, 0.8, 0, 0, idx * 50 + 2, t, { night: night });
    cutout(ctx, "cloud", 800 - twos(t) * 5, 1460, 1.1, 0, 0, idx * 50 + 3, t, { night: night });
    var path = [];
    for (var i = 0; i <= 40; i++) {
      var u = i / 40;
      path.push(K.lerp(380, 820, u) + Math.sin(u * Math.PI * 1.6) * 100, K.lerp(1270, 660, u) - Math.sin(u * Math.PI) * 50);
    }
    var p = K.move(lt, 0.45, Math.max(1.2, len - 1.4), "heavy");
    strokeOn(ctx, path, p, { t: t, width: 6, colour: night ? "rgb(230,226,214)" : INK, dash: [18, 14], seed: idx + 7, jitter: 1 });
    if (sc.from) tag(ctx, sc.from, 380, 1350, lt, 0.3, idx * 50 + 4, t, {});
    var at = pointAt(path, p);
    var x = at.x, y = at.y, ang = at.angle;
    var vehicle = PROPS[sc.vehicle];
    var scale = Math.min(0.62, 340 / vehicle.w);
    var rot = sc.vehicle === "plane" ? ang : K.clamp(ang, -0.3, 0.3);
    var s = slap(lt, 0.4);
    if (s) cutout(ctx, sc.vehicle, x, y + (sc.vehicle === "plane" ? 40 : 20), scale * s.s, rot * 0.85, s.lift, idx * 50 + 5, t, {});
    if (sc.to) tag(ctx, sc.to, 820, 760, lt, 0.45 + Math.max(1.2, len - 1.4) * 0.92, idx * 50 + 6, t, {});
  }

  function polaroid(ctx, item, x, y, w, lt, at, seed, t, main) {
    var s = slap(lt, at);
    if (!s) return null;
    var h = w * 1.2;
    var b = boilOf(t);
    ctx.save();
    ctx.translate(x + (K.hash2(seed, b) - 0.5) * 2, y + (K.hash2(seed + 1, b) - 0.5) * 2);
    ctx.rotate((K.hash(seed) - 0.5) * 6 * Math.PI / 180);
    ctx.scale(s.s, s.s);
    ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h);
    paperFill(ctx, "rgb(236,232,220)", s.lift);
    var inset = w * 0.07, photo = w - inset * 2;
    ctx.save();
    ctx.beginPath(); ctx.rect(-w / 2 + inset, -h / 2 + inset, photo, photo); ctx.clip();
    var g = ctx.createRadialGradient(0, -h / 2 + inset + photo * 0.45, 10, 0, -h / 2 + inset + photo / 2, photo * 0.75);
    g.addColorStop(0, "rgb(214,214,212)"); g.addColorStop(1, "rgb(120,120,122)");
    ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.globalAlpha = 0.18; ctx.fillStyle = halftone(ctx, 0.5); ctx.fillRect(-w / 2, -h / 2, w, h); ctx.globalAlpha = 1;
    var prop = PROPS[item.prop];
    var ps = Math.min(photo * 0.82 / prop.w, photo * 0.82 / prop.h);
    cutout(ctx, item.prop, 0, -h / 2 + inset + photo * 0.5 + prop.h * ps / 2 + (item.prop === "person" ? photo * 0.1 : 0), ps, 0, 0, seed + 3, t, {});
    ctx.restore();
    ctx.fillStyle = INK;
    ctx.font = "700 " + Math.round(w * 0.085) + "px " + TYPE;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(String(item.label).toUpperCase(), 0, (-h / 2 + inset + photo + h / 2) / 2 + 2);
    ctx.fillStyle = "rgba(240,232,200,0.75)";
    ctx.save(); ctx.rotate(main ? -0.05 : 0.04); ctx.fillRect(-w * 0.16, -h / 2 - 16, w * 0.32, 34); ctx.restore();
    ctx.restore();
    return { pinX: x, pinY: y - h / 2 + 6 };
  }
  function pin(ctx, x, y, lt, at) {
    if (lt < at) return;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 5; ctx.shadowOffsetX = 3;
    var g = ctx.createRadialGradient(x - 4, y - 5, 2, x, y, 15);
    g.addColorStop(0, "rgb(240,120,110)"); g.addColorStop(0.4, RED); g.addColorStop(1, "rgb(110,10,14)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  var BOARD_SLOTS = [[245, 600], [835, 1250], [835, 620], [245, 1230]];
  var MAIN = { x: 540, y: 930, w: 360 };

  function stampImage(value) {
    var key = "stamp_" + value;
    if (cache[key]) return cache[key];
    var size = 104;
    var probe = canvas(10, 10).getContext("2d");
    probe.font = "700 " + size + "px " + TYPE;
    var tw = probe.measureText(value).width;
    var c = canvas(Math.ceil(tw + 120), 200), g = c.getContext("2d");
    g.strokeStyle = RED; g.fillStyle = RED;
    g.lineWidth = 10; g.strokeRect(10, 10, c.width - 20, 180);
    g.lineWidth = 4; g.strokeRect(26, 26, c.width - 52, 148);
    g.font = "700 " + size + "px " + TYPE;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(value, c.width / 2, 104);
    g.globalCompositeOperation = "destination-out";
    for (var i = 0; i < 700; i++) {
      g.fillStyle = "rgba(0,0,0," + (0.3 + K.hash(i * 3 + 5) * 0.7).toFixed(3) + ")";
      g.beginPath(); g.arc(K.hash(i * 7 + 1) * c.width, K.hash(i * 11 + 2) * c.height, 0.8 + K.hash(i * 13 + 3) * 3.2, 0, Math.PI * 2); g.fill();
    }
    cache[key] = c;
    return c;
  }

  function drawBoard(ctx, sc, lt, t, idx, len, title) {
    var L = len;
    var pins = [];
    var mainH = MAIN.w * 1.2;
    var main = lt >= 0.18 ? { pinX: MAIN.x, pinY: MAIN.y - mainH / 2 + 6 } : null;
    for (var i = 1; i < sc.items.length; i++) {
      var slot = BOARD_SLOTS[i - 1];
      pins.push(lt >= 0.18 + i * 0.05 * L ? { pinX: slot[0], pinY: slot[1] - 260 * 0.6 + 6 } : null);
    }
    // red string first, under the photos: from the subject to each, then an outer loop; the pins sit on top
    var sStart = 0.2 * L + sc.items.length * 0.05 * L;
    if (main) {
      for (var k = 0; k < pins.length; k++) {
        if (!pins[k]) continue;
        var a = curvePts(main.pinX, main.pinY, pins[k].pinX, pins[k].pinY, 0.04);
        strokeOn(ctx, a, K.move(lt, sStart + k * 0.05 * L, 0.05 * L, "wind"), { t: t, width: 5, seed: 40 + k, jitter: 0.6, shadow: true });
      }
      var loop = [];
      for (var m = 0; m < pins.length; m++) if (pins[m]) loop.push(pins[m]);
      var order = loop.slice().sort(function (p1, p2) { return Math.atan2(p1.pinY - 900, p1.pinX - 540) - Math.atan2(p2.pinY - 900, p2.pinX - 540); });
      for (var o = 0; o < order.length && order.length > 2; o++) {
        var p1 = order[o], p2 = order[(o + 1) % order.length];
        strokeOn(ctx, curvePts(p1.pinX, p1.pinY, p2.pinX, p2.pinY, 0.05), K.move(lt, sStart + (pins.length + o) * 0.035 * L, 0.05 * L, "wind"), { t: t, width: 4, seed: 60 + o, jitter: 0.6, shadow: true });
      }
    }
    for (var e = 1; e < sc.items.length; e++) {
      var sl = BOARD_SLOTS[e - 1];
      polaroid(ctx, sc.items[e], sl[0], sl[1], 260, lt, 0.18 + e * 0.05 * L, idx * 50 + 10 + e * 7, t, false);
    }
    polaroid(ctx, sc.items[0], MAIN.x, MAIN.y, MAIN.w, lt, 0.18, idx * 50 + 10, t, true);
    tag(ctx, title, 540, 370, lt, 0.12, idx * 50 + 1, t, { dark: true, size: 36 });
    if (main) pin(ctx, main.pinX, main.pinY, lt, 0.2);
    for (var q = 0; q < pins.length; q++) if (pins[q]) pin(ctx, pins[q].pinX, pins[q].pinY, lt, 0.2 + (q + 1) * 0.05 * L);
    // the question in red marker beside the subject
    strokeOn(ctx, questionPts(880, 905, 1.3), K.move(lt, 0.42 * L, 0.06 * L, "wind"), { t: t, width: 13, seed: 77 });
    if (lt > 0.48 * L) { ctx.save(); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(883, 905 + 62, 9, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    // the figure, its tag, the ring round it
    if (sc.figure) {
      var note = ransomNote(ctx, sc.figure, 540, 1240, 150, lt, 0.5 * L, idx * 97 + 31, t, { loss: true, maxWidth: 300 });
      if (sc.figureTag) tag(ctx, sc.figureTag, 540, 1360, lt, note.end + 0.25, idx * 50 + 70, t, {});
      strokeOn(ctx, ringPts(540, 1250, note.width / 2 + 60, 115, 5), K.move(lt, note.end + 0.5, 0.35, "wind"), { t: t, width: 9, seed: 88 });
    }
    // the subject circled, then the stamp
    strokeOn(ctx, ringPts(540, 890, 158, 168, 11), K.move(lt, 0.74 * L, 0.07 * L, "wind"), { t: t, width: 11, seed: 99 });
    var st = slap(lt, 0.84 * L);
    if (st) {
      var img = stampImage(String(sc.stamp).toUpperCase());
      var land = K.clamp((lt - 0.84 * L) / (5 / FPS), 0, 1);
      var big = K.lerp(1.7, 1, K.move(land, 0, 1, "heavy"));
      ctx.save();
      ctx.translate(600, 985);
      ctx.rotate(-11 * Math.PI / 180);
      var sw = Math.min(400, img.width * 0.62);
      var k2 = (sw / img.width) * big;
      ctx.globalAlpha = 0.9 * K.clamp(land * 2, 0, 1);
      ctx.globalCompositeOperation = "multiply";
      ctx.drawImage(img, -img.width * k2 / 2, -img.height * k2 / 2, img.width * k2, img.height * k2);
      ctx.restore();
    }
  }

  function sceneMood(sc) { return sc.kind === "board" ? "board" : sc.mood || DEFAULT_MOOD[sc.kind]; }

  /** Draws one scene (wall, beam, camera, content) into a buffer at time t. */
  function renderScene(g, spec, entry, t) {
    var sc = entry.scene;
    var lt = twos(t) - entry.content;
    var mood = sceneMood(sc);
    var flash = 0;
    if (mood === "storm") {
      var ft = entry.content + entry.len * 0.46;
      var f = (t - ft) * FPS;
      flash = f >= 0 && f < 2 ? 1 : f >= 2 && f < 5 ? 0.35 : f >= 7 && f < 9 ? 0.6 : 0;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    var cam = sc.kind === "board" ? boardCamera(entry, t - entry.content) : sceneCamera(entry, t - entry.start, t);
    g.save();
    applyCamera(g, cam, t, entry.index + 1);
    wall(g, mood === "storm" ? "storm" : mood, t, flash);
    g.restore();
    beam(g, t, mood);
    g.save();
    applyCamera(g, cam, t, entry.index + 1);
    if (sc.kind === "date") drawDate(g, sc, lt, t, mood, entry.index);
    else if (sc.kind === "object") drawObject(g, sc, lt, t, mood, entry.index);
    else if (sc.kind === "number") drawNumber(g, sc, lt, t, mood, entry.index);
    else if (sc.kind === "journey") drawJourney(g, sc, lt, t, mood, entry.index, entry.len);
    else if (sc.kind === "board") drawBoard(g, sc, lt, t, entry.index, entry.len, spec.title);
    if (mood === "storm" && flash > 0.5) {
      var bolt = [930, 260, 880, 420, 930, 430, 860, 640];
      line(g, bolt, 18, EDGE); line(g, bolt, 8, "rgb(255,246,190)");
    }
    g.restore();
    if (mood === "storm") rain(g, t);
  }

  // ---------------------------------------------------------------- transitions

  function buffer(n) {
    var key = "buf" + n;
    if (!cache[key]) cache[key] = canvas(W, H);
    return cache[key];
  }

  /** Draws an image `copies` times along a motion vector, averaging them: real directional blur. */
  /** Copies for a blur `px` long: no more than 4 px apart, so the smear reads as one. */
  function copiesFor(px) { return Math.max(1, Math.min(28, Math.ceil(Math.abs(px) / 4))); }

  function smear(ctx, img, x, y, dx, dy, copies) {
    for (var i = 0; i < copies; i++) {
      var f = copies === 1 ? 0 : i / (copies - 1) - 0.5;
      ctx.globalAlpha = 1 / (i + 1);
      ctx.drawImage(img, x + dx * f, y + dy * f);
    }
    ctx.globalAlpha = 1;
  }
  function zoomSmear(ctx, img, fx, fy, z, dz, copies) {
    for (var i = 0; i < copies; i++) {
      var zz = z + dz * (copies === 1 ? 0 : i / (copies - 1) - 0.5);
      ctx.globalAlpha = 1 / (i + 1);
      ctx.save(); ctx.translate(fx, fy); ctx.scale(zz, zz); ctx.translate(-fx, -fy); ctx.drawImage(img, 0, 0); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  var DIRS = [[-1, 0], [1, 0], [0, -1], [-1, 0]];

  function transition(ctx, kind, dirIndex, u, from, to) {
    var d = DIRS[dirIndex % DIRS.length];
    var dist = d[0] !== 0 ? W : H;
    if (kind === "travel") {
      var p = K.move(u, 0, 1, "whip"), p2 = K.move(u + 1 / 16, 0, 1, "whip");
      var step = (p2 - p) * dist;
      var copies = copiesFor(step * 0.8);
      smear(ctx, from, d[0] * p * dist, d[1] * p * dist, d[0] * step * 0.8, d[1] * step * 0.8, copies);
      smear(ctx, to, d[0] * (p - 1) * dist, d[1] * (p - 1) * dist, d[0] * step * 0.8, d[1] * step * 0.8, copies);
    } else if (kind === "sheet") {
      var q = K.move(u, 0, 1, "heavy"), q2 = K.move(u + 1 / 16, 0, 1, "heavy");
      ctx.drawImage(from, 0, 0);
      ctx.fillStyle = "rgba(0,0,0," + (0.22 * q).toFixed(3) + ")";
      ctx.fillRect(0, 0, W, H);
      var off = (1 - q) * (dist + 120), stepS = (q2 - q) * (dist + 120);
      ctx.save();
      ctx.translate(W / 2 - d[0] * off, H / 2 - d[1] * off);
      ctx.rotate((1 - q) * 4.5 * Math.PI / 180 * (dirIndex % 2 ? 1 : -1));
      ctx.translate(-W / 2, -H / 2);
      ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 50; ctx.shadowOffsetX = -d[0] * 20; ctx.shadowOffsetY = -d[1] * 20 + 10;
      ctx.drawImage(to, 0, 0);
      ctx.shadowColor = "transparent";
      var copiesS = copiesFor(stepS * 0.8);
      if (copiesS > 1) smear(ctx, to, 0, 0, -d[0] * stepS * 0.8, -d[1] * stepS * 0.8, copiesS);
      ctx.restore();
    } else {
      var fx = W / 2, fy = H * 0.46;
      if (u < 0.5) {
        var a = K.move(u, 0, 0.5, "leave");
        var z = 1 + a * 2.2, z2 = 1 + K.move(u + 1 / 16, 0, 0.5, "leave") * 2.2;
        zoomSmear(ctx, from, fx, fy, z, (z2 - z) * 0.9, copiesFor((z2 - z) * 0.9 * H * 0.55));
      } else {
        var b = K.move(u, 0.5, 0.5, "land");
        var zb = 1.7 - b * 0.7, zb2 = 1.7 - K.move(u + 1 / 16, 0.5, 0.5, "land") * 0.7;
        zoomSmear(ctx, to, fx, fy, zb, (zb - zb2) * 0.9, copiesFor((zb - zb2) * 0.9 * H * 0.55));
      }
    }
  }

  // ---------------------------------------------------------------- the frame

  function draw(ctx, t, frame, spec) {
    var entries = plan(spec);
    var cur = 0;
    for (var i = 0; i < entries.length; i++) if (t >= entries[i].start) cur = i;
    var entry = entries[cur];
    var next = entries[cur + 1];
    var inTrans = null;
    if (next && t >= next.start - TRANS / 2) inTrans = { from: entry, to: next, u: (t - (next.start - TRANS / 2)) / TRANS };
    else if (cur > 0 && t < entry.start + TRANS / 2) inTrans = { from: entries[cur - 1], to: entry, u: (t - (entry.start - TRANS / 2)) / TRANS };

    ctx.save();
    ctx.fillStyle = "rgb(30,32,38)";
    ctx.fillRect(0, 0, W, H);
    if (inTrans) {
      var a = buffer(0), b = buffer(1);
      var ga = a.getContext("2d"), gb = b.getContext("2d");
      ga.setTransform(1, 0, 0, 1, 0, 0); gb.setTransform(1, 0, 0, 1, 0, 0);
      renderScene(ga, spec, inTrans.from, t);
      renderScene(gb, spec, inTrans.to, t);
      transition(ctx, inTrans.to.into, inTrans.to.dir, K.clamp(inTrans.u, 0, 1), a, b);
    } else {
      var c = buffer(0), gc = c.getContext("2d");
      renderScene(gc, spec, entry, t);
      ctx.drawImage(c, 0, 0);
    }
    // pinned to the screen: the FIG card and the line, which change at the cut
    var lt = twos(t) - entry.start;
    figCard(ctx, cur, entry.scene.fig, lt, t);
    captionStrip(ctx, entry.scene.caption, lt, cur + 1, t);
    // finish: paper fibres, creases and specks, then the vignette
    ctx.globalAlpha = 1;
    ctx.drawImage(finishTexture(boilOf(t) % 3), 0, 0);
    K.vignette(ctx, 0.38);
    if (t < 0.4) { ctx.fillStyle = "rgba(14,15,18," + (0.9 * (1 - K.move(t, 0, 0.4, "drift"))).toFixed(3) + ")"; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }

  // ---------------------------------------------------------------- the sound cues (the same plan as the picture)

  function cues(spec) {
    var entries = plan(spec);
    var list = [];
    function typing(from, chars, cps) { for (var c = 0; c < chars; c += 2) list.push({ at: from + c / cps, kind: "type" }); }
    entries.forEach(function (e) {
      var cut = e.start, s = e.content, sc = e.scene, L = e.len;
      if (e.index > 0) list.push({ at: cut, kind: e.into === "sheet" ? "slide" : "whoosh" });
      list.push({ at: cut + 0.1, kind: "slap" });
      typing(cut + 0.26, sc.caption.length, 44);
      if (sc.kind === "date") {
        var dEnd = 0.3 + sc.date.length / 22;
        typing(s + 0.3, sc.date.length, 22);
        list.push({ at: s + dEnd + 0.06, kind: "highlight" });
        var yEnd = dEnd + 0.25 + sc.year.length * 0.09;
        for (var y = 0; y < sc.year.length; y++) list.push({ at: s + dEnd + 0.25 + y * 0.09, kind: "slap" });
        list.push({ at: s + yEnd + 0.25, kind: "thud" });
        if (sc.place) list.push({ at: s + yEnd + 0.6, kind: "tape" });
      } else if (sc.kind === "object") {
        list.push({ at: s + 0.28, kind: "thud" });
        var wEnd = 0.7 + sc.word.length / 12;
        typing(s + 0.7, sc.word.length, 12);
        list.push({ at: s + wEnd + 0.05, kind: "marker" });
        list.push({ at: s + wEnd + 0.4, kind: "marker" });
        if (sc.tag) list.push({ at: s + wEnd + 0.7, kind: "tape" });
      } else if (sc.kind === "number") {
        var lEnd = 0.3 + sc.lead.length / 18;
        typing(s + 0.3, sc.lead.length, 18);
        var fEnd = lEnd + 0.2 + sc.figure.length * 0.09;
        for (var f = 0; f < sc.figure.length; f++) list.push({ at: s + lEnd + 0.2 + f * 0.09, kind: "slap" });
        if (sc.loss) list.push({ at: s + fEnd + 0.25, kind: "marker" });
        for (var n = 0; n < sc.count; n++) list.push({ at: s + fEnd + 0.45 + n * 0.1, kind: "tick" });
        if (sc.tag) list.push({ at: s + fEnd + 0.45 + sc.count * 0.1 + 0.2, kind: "tape" });
      } else if (sc.kind === "journey") {
        list.push({ at: s + 0.3, kind: "tape" });
        list.push({ at: s + 0.45, kind: "whoosh" });
        list.push({ at: s + 0.5, kind: "marker" });
        if ((sc.mood || "night") === "storm") list.push({ at: s + L * 0.46 + 0.15, kind: "thunder" });
        if (sc.to) list.push({ at: s + 0.45 + Math.max(1.2, L - 1.4) * 0.92, kind: "tape" });
      } else if (sc.kind === "board") {
        list.push({ at: s + 0.12, kind: "tape" });
        list.push({ at: s + 0.18, kind: "slap" });
        list.push({ at: s + 0.2, kind: "pin" });
        for (var i = 1; i < sc.items.length; i++) { list.push({ at: s + 0.18 + i * 0.05 * L, kind: "slap" }); list.push({ at: s + 0.2 + i * 0.05 * L, kind: "pin" }); }
        list.push({ at: s + 0.2 * L + sc.items.length * 0.05 * L, kind: "marker" });
        list.push({ at: s + 0.42 * L, kind: "marker" });
        if (sc.figure) {
          for (var g = 0; g < sc.figure.length; g++) list.push({ at: s + 0.5 * L + g * 0.09, kind: "slap" });
          list.push({ at: s + 0.5 * L + sc.figure.length * 0.09 + 0.5, kind: "marker" });
        }
        list.push({ at: s + 0.74 * L, kind: "marker" });
        list.push({ at: s + 0.84 * L, kind: "stamp" });
        list.push({ at: s + 0.84 * L + 0.05, kind: "drum" });
      }
    });
    return list.sort(function (a, b) { return a.at - b.at; });
  }

  root.MeridianStyles.case_file = { draw: draw, cues: cues, bed: "noir" };
})(typeof window !== "undefined" ? window : globalThis);
