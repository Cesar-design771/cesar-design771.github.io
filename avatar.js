// Sculpts the avatar in a seated coordinate system, facing +Z.
window.buildPortfolioAvatar = function buildAvatar(mesh) {
  const { part, oval, surface } = mesh;
  const skin = "#ce9e84";
  const shade = "#ad7864";
  const hair = "#252522";
  const fabric = "#e5d9c2";
  const rib = "#cfc1a6";
  const trousers = "#333943";

  const outline = [
    [1.71, .006, .090, .095],
    [1.745, .126, .177, .133],
    [1.79, .182, .208, .181],
    [1.85, .225, .230, .218],
    [1.94, .258, .237, .246],
    [2.03, .268, .239, .260],
    [2.12, .262, .254, .253],
    [2.19, .228, .226, .226],
    [2.25, .156, .164, .164],
    [2.28, .002, .002, .002],
  ];

  function profile(y, rings = outline) {
    const upper = rings.findIndex(point => point[0] >= y);
    if (upper <= 0) return upper === 0 ? rings[0] : rings.at(-1);
    const low = rings[upper - 1];
    const high = rings[upper];
    const previous = rings[Math.max(0, upper - 2)];
    const next = rings[Math.min(rings.length - 1, upper + 1)];
    const span = high[0] - low[0];
    const t = (y - low[0]) / span;
    const t2 = t * t;
    const t3 = t2 * t;
    return low.map((value, i) => {
      if (i === 0) return y;
      const start = span * (high[i] - previous[i]) / (high[0] - previous[0]);
      const end = span * (next[i] - low[i]) / (next[0] - low[0]);
      return (2 * t3 - 3 * t2 + 1) * value + (t3 - 2 * t2 + t) * start
        + (-2 * t3 + 3 * t2) * high[i] + (t3 - t2) * end;
    });
  }

  function bump(x, y, cx, cy, width, height) {
    return Math.exp(-(((x - cx) / width) ** 2 + ((y - cy) / height) ** 2));
  }

  function faceDepth(x, y, width, front) {
    const side = Math.min(1, Math.abs(x) / Math.max(width, .001));
    const base = front * Math.sqrt(1 - side * side) ** .62;
    const bridge = .036 * bump(x, y, 0, 1.998, .040, .080);
    const tip = .071 * bump(x, y, .004, 1.940, .045, .031);
    const nostrils = .018 * bump(Math.abs(x), y, .035, 1.925, .025, .017);
    const cheeks = .014 * bump(Math.abs(x), y, .145, 1.934, .060, .055);
    const sockets = .020 * bump(Math.abs(x), y, .109, 2.031, .057, .028);
    return base + bridge + tip + nostrils + cheeks - sockets;
  }

  function frontAt(x, y) {
    const [, width, front] = profile(y);
    return faceDepth(x, y, width, front);
  }

  function ribbon(cx, cy, width, height, curve, material, offset) {
    surface(18, 5, (u, v) => {
      const x = cx + width * (2 * u - 1);
      const y = cy + curve(u) + height * Math.sin(Math.PI * u) ** .55 * (2 * v - 1);
      return [x, y, frontAt(x, y) + offset + .0035 * Math.sin(Math.PI * v)];
    }, material);
  }

  part("torso", () => {
    const shirt = [
      [.87, .044, .059], [.917, .232, .167], [.979, .291, .206], [1.12, .317, .215],
      [1.28, .339, .215], [1.42, .352, .191], [1.50, .310, .166],
      [1.549, .192, .129], [1.571, .112, .104],
    ];
    surface(42, 34, (u, v) => {
      const y = .87 + .701 * v;
      const [, width, depth] = profile(y, shirt);
      const angle = u * Math.PI * 2;
      const fold = .009 * Math.sin(y * 42 + Math.sin(angle * 2)) * (1 - v);
      return [width * Math.sin(angle), y, (depth + fold) * Math.cos(angle) - .010];
    }, fabric);
    oval(0, .949, .010, .283, .060, .197, rib);
    oval(0, 1.633, .006, .112, .116, .106, skin);
    surface(38, 9, (u, v) => {
      const around = u * Math.PI * 2;
      const tube = v * Math.PI * 2;
      return [
        (.113 + .014 * Math.cos(tube)) * Math.sin(around),
        1.571 - .009 * Math.cos(around) + .014 * Math.sin(tube),
        (.105 + .014 * Math.cos(tube)) * Math.cos(around),
      ];
    }, rib);
    oval(0, .886, .083, .291, .117, .218, trousers);
    for (const side of [-1, 1]) {
      const x = side * .145;
      oval(x, .858, .272, .146, .117, .299, trousers, side * .11);
      oval(x + side * .022, .574, .472, .121, .283, .127, trousers, side * .085);
      oval(x + side * .036, .273, .542, .129, .076, .202, "#e1dacb");
      oval(x + side * .036, .228, .567, .134, .035, .212, "#bbb5a9");
    }
  });

  part("head", () => {
    surface(56, 48, (u, v) => {
      const y = 1.71 + .57 * v;
      const [, width, front, back] = profile(y);
      const angle = u * Math.PI * 2;
      const x = width * Math.sin(angle);
      const cosine = Math.cos(angle);
      const z = cosine > 0 ? faceDepth(x, y, width, front) * Math.min(1, cosine * 10) : back * cosine;
      return [x, y, z];
    }, skin);

    for (const side of [-1, 1]) {
      oval(side * .260, 1.964, -.001, .040, .072, .042, skin, side * -.13);
      oval(side * .280, 1.965, .026, .016, .042, .014, shade);
      const cx = side * .108;
      const cy = 2.029;
      const lidCurve = u => side * .005 * (2 * u - 1);
      surface(28, 8, (u, v) => {
        const angle = 2 * Math.PI * u;
        const xx = Math.cos(angle) * .060 * v;
        const yy = Math.sin(angle) * (Math.sin(angle) < 0 ? .014 : .020) * v;
        const x = cx + xx;
        const y = cy + yy + side * xx * .105;
        return [x, y, frontAt(x, y) + .004 + .013 * (1 - v * v)];
      }, "#d7c7b7", {flip:true});
      const irisX = cx + .003;
      const eyeZ = frontAt(irisX, cy) + .015;
      oval(irisX, cy + .001, eyeZ + .002, .020, .0175, .0085, "#49362e");
      oval(irisX, cy + .001, eyeZ + .010, .0093, .0115, .004, "#221e1a");
      oval(irisX - .004, cy + .006, eyeZ + .014, .0037, .0037, .0016, "#eee0cf", 0, .4);
      ribbon(cx, cy + .001, .061, .0035, u => .019 * Math.sin(Math.PI * u) + lidCurve(u), "#5b4139", .005);
      ribbon(cx, cy - .003, .059, .0029, u => -.012 * Math.sin(Math.PI * u) + lidCurve(u), "#aa7766", .005);
      ribbon(cx, 2.077, .071, .008, u => .010 * Math.sin(Math.PI * u) + lidCurve(u), "#322a22", .009);
      oval(side * .027, 1.922, frontAt(side * .027, 1.922) + .001, .010, .0044, .005, "#835545", side * .17);
    }

    ribbon(.003, 1.840, .062, .0060, u => .007 * Math.sin(Math.PI * u) - .003 * Math.sin(2 * Math.PI * u), "#9d6b60", .006);
    ribbon(.003, 1.837, .061, .0024, u => .008 * Math.sin(Math.PI * u), "#774e45", .010);
    ribbon(.003, 1.827, .052, .0055, u => -.003 * Math.sin(Math.PI * u), "#b58373", .005);

    function scalp(angle, t, offset = 0) {
      const front = Math.max(0, Math.cos(angle));
      const fringe = .028 * Math.sin(angle * 8 + .35) + .014 * Math.cos(angle * 17);
      const edgeY = 1.933 + front ** 1.25 * (.144 + fringe);
      const pole = Math.acos((edgeY - 2.027) / .315);
      const pitch = t * pole;
      return [
        (.310 + offset - .011 * t * (1 - front)) * Math.sin(pitch) * Math.sin(angle) - .012 * (1 - t),
        2.027 + (.315 + offset) * Math.cos(pitch),
        .002 + (.299 + offset) * Math.sin(pitch) * Math.cos(angle),
      ];
    }
    surface(64, 30, (u, v) => scalp(u * Math.PI * 2, v), hair, {flip:true});

    // Narrow strands form the forward fringe and follow the curvature of the crown.
    for (let strand = 0; strand < 56; strand++) {
      const angle = strand / 56 * 2 * Math.PI;
      const bright = ["#2e2f2c", "#222322", "#333431", "#292b28"][strand % 4];
      const front = Math.max(0, Math.cos(angle));
      const drift = (.11 + .26 * front) * Math.sin(angle * 1.6 - .35);
      surface(4, 17, (side, t) => {
        const width = (.027 + .011 * Math.cos(strand * 1.9)) * Math.sin(t * Math.PI) ** .33;
        const end = (.98 + .075 * front + .021 * Math.sin(strand * 1.6));
        const sweep = angle + drift * (1 - t) ** 1.3 + width * (side * 2 - 1);
        const lift = .004 + .010 * Math.sin(side * Math.PI) * Math.sin(t * Math.PI);
        const onScalp = scalp(sweep, .14 + (end - .14) * t, lift);
        onScalp[0] += .022 * Math.sin(t * Math.PI) * front;
        return onScalp;
      }, bright, {flip:true});
    }
  });

  part("sleeve", () => {
    oval(0, .46, 0, .101, .61, .095, fabric);
  });
  part("forearm", () => {
    oval(0, .44, 0, .086, .59, .081, fabric);
    oval(0, .92, 0, .076, .15, .076, rib);
  });
  for (const sign of [-1, 1]) {
    part(sign < 0 ? "leftHand" : "rightHand", () => {
      oval(0, .066, 0, .049, .075, .031, skin);
      oval(-sign * .042, .077, .012, .019, .041, .018, skin, sign * -.36);
      for (let finger = 0; finger < 4; finger++) {
        const length = [.049, .060, .055, .043][finger];
        const x = sign * ((finger - 1.5) * .021);
        oval(x, .121 + length * .31, .005, .012, length, .019, skin, -.13 + finger * .085);
      }
      if (sign > 0) {
        for (let bead = 0; bead < 11; bead++) {
          const angle = bead / 11 * Math.PI * 2;
          oval(Math.cos(angle) * .044, -.008, Math.sin(angle) * .034, .010, .009, .010,
            ["#567b72", "#bc8d57", "#cdc8aa", "#3f4035"][bead % 4]);
        }
      }
    });
  }
};
