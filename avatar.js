// Sculpts the avatar in a seated coordinate system, facing +Z.
window.buildPortfolioAvatar = function buildAvatar(mesh) {
  const { part, oval, surface } = mesh;
  const skin = "#c69a82";
  const shade = "#af8069";
  const hair = "#212121";
  const fabric = "#e5d9c2";
  const rib = "#cfc1a6";
  const trousers = "#333943";

  const outline = [
    [1.697, .006, .105, .093],
    [1.731, .112, .176, .131],
    [1.777, .178, .207, .173],
    [1.844, .215, .225, .213],
    [1.928, .244, .239, .244],
    [2.017, .253, .240, .246],
    [2.114, .250, .249, .243],
    [2.19, .223, .223, .222],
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
    const bridge = .037 * bump(x, y, .002, 1.997, .038, .083);
    const tip = .063 * bump(x, y, .004, 1.941, .046, .034);
    const alae = .024 * bump(Math.abs(x), y, .038, 1.930, .023, .019);
    const cheeks = .018 * bump(Math.abs(x), y, .147, 1.927, .064, .059);
    const sockets = .015 * bump(Math.abs(x), y, .104, 2.026, .060, .032);
    const mouth = .012 * bump(x, y, .005, 1.837, .075, .029);
    const chin = .014 * bump(x, y, 0, 1.763, .081, .025);
    return base + bridge + tip + alae + cheeks + mouth + chin - sockets;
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
  });

  part("legs", () => {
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
    surface(64, 56, (u, v) => {
      const y = 1.697 + .583 * v;
      const [, width, front, back] = profile(y);
      const angle = u * Math.PI * 2;
      const x = width * Math.sin(angle);
      const cosine = Math.cos(angle);
      const z = cosine > 0 ? faceDepth(x, y, width, front) * Math.min(1, cosine * 10) : back * cosine;
      return [x, y, z];
    }, skin, {
      tint([x, y, z], tone) {
        const front = Math.max(0, z) / .32;
        const cheeks = front * bump(Math.abs(x), y, .154, 1.923, .063, .056);
        const eyeContour = front * bump(Math.abs(x), y, .102, 2.025, .070, .035);
        const jaw = front * bump(x, y, 0, 1.763, .126, .031);
        return [
          tone[0] + .038 * cheeks - .017 * eyeContour - .008 * jaw,
          tone[1] - .012 * cheeks - .026 * eyeContour - .006 * jaw,
          tone[2] - .009 * eyeContour - .011 * jaw,
        ];
      },
    });

    for (const side of [-1, 1]) {
      oval(side * .247, 1.963, .005, .039, .071, .039, skin, side * -.13);
      oval(side * .269, 1.956, .031, .015, .034, .012, shade);
      const browCurve = u => .008 * Math.sin(Math.PI * u) + side * .0035 * (2 * u - 1);
      ribbon(side * .105, 2.074, .063, .0076, browCurve, "#352c28", .008);
      oval(side * .027, 1.924, frontAt(side * .027, 1.924) + .001, .0088, .0037, .004, "#875b4e", side * .12);
    }

    ribbon(.003, 1.840, .062, .0055, u => .002 + .004 * Math.cos(3 * Math.PI * (u - .5)), "#9d6e62", .005);
    ribbon(.003, 1.837, .064, .0018, u => .0045 * Math.sin(Math.PI * u) - .0015 * Math.sin(2 * Math.PI * u), "#755249", .008);
    ribbon(.003, 1.829, .053, .0055, u => -.0035 * Math.sin(Math.PI * u), "#b18173", .004);

    function scalp(angle, t, offset = 0) {
      const facing = Math.cos(angle);
      const front = Math.max(0, facing);
      const earLift = .039 * Math.exp(-((facing / .25) ** 2));
      const fringe = .016 * Math.sin(angle * 4.3 + .8) + .008 * Math.sin(angle * 12);
      const edgeY = 1.921 + earLift + front ** .70 * (.179 + fringe);
      const pole = Math.acos((edgeY - 2.036) / .318);
      const pitch = t * pole;
      const volume = (.009 * Math.sin(3 * angle + .9) + .006 * Math.cos(7 * angle)) * Math.sin(pitch) ** 2;
      return [
        (.300 + volume + offset - .011 * t * (1 - front)) * Math.sin(pitch) * Math.sin(angle) - .016 * (1 - t),
        2.036 + (.318 + offset + volume * .6) * Math.cos(pitch),
        -.006 + (.288 + volume + offset) * Math.sin(pitch) * facing,
      ];
    }
    surface(72, 34, (u, v) => scalp(u * Math.PI * 2, v), hair, {flip:true});

    function lock(angle, root, tip, sweep, width, material, lift) {
      surface(8, 24, (u, t) => {
        const thickness = Math.sin(Math.PI * (.06 + .93 * t)) ** .63;
        const side = (u * 2 - 1) * width * thickness;
        const turn = angle + sweep * (1 - t) ** 1.25 + .033 * Math.sin(Math.PI * t) + side;
        return scalp(turn, root + (tip - root) * t, .002 + lift * Math.sin(Math.PI * u) * thickness);
      }, material, {flip:true});
    }
    // The asymmetric fringe breaks into overlapping locks with varying lengths.
    const fringe = [
      [-1.22, .45, .99, .32, .20], [-.99, .37, 1.044, .39, .21],
      [-.76, .35, 1.055, .43, .22], [-.50, .41, 1.095, .40, .20],
      [-.27, .33, 1.10, .33, .19], [-.03, .44, 1.077, .18, .16],
      [.17, .39, 1.068, -.14, .16], [.38, .32, 1.082, -.20, .20],
      [.61, .38, 1.058, -.24, .21], [.88, .37, 1.045, -.30, .20],
      [1.12, .43, 1.039, -.29, .20], [1.34, .48, .969, -.31, .18],
    ];
    const tones = ["#252525", "#292929", "#222323", "#272829"];
    fringe.forEach(([angle, root, tip, sweep, width], i) => {
      lock(angle, root, tip, sweep, width, tones[i % tones.length], .024);
      for (const side of [-1, 1]) {
        lock(angle + side * width * .31, root + .12, tip - .045, sweep * .81,
          width * .21, tones[(i + 1) % tones.length], .020);
      }
    });
    for (let i = 0; i < 17; i++) {
      const angle = 1.48 + i * .203;
      lock(angle, .11 + i % 4 * .078, .90 + .083 * Math.sin(i * 2.6),
        -.39 + .16 * Math.cos(i * .83), .142, tones[(i + 2) % tones.length], .011);
    }
  });

  part("eyes", () => {
    for (const side of [-1, 1]) {
      const cx = side * .106;
      const cy = 2.025;
      const lidSlope = u => side * .0045 * (2 * u - 1);
      surface(30, 7, (u, v) => {
        const angle = u * Math.PI * 2;
        const dx = .054 * Math.cos(angle) * v;
        const vertical = Math.sin(angle);
        const x = cx + dx;
        const y = cy + vertical * (vertical < 0 ? .012 : .017) * v + side * dx * .082;
        return [x, y, frontAt(x, y) + .003 + .010 * (1 - v * v)];
      }, "#cbbcaf", {flip:true});
      const irisX = cx + .004;
      const irisZ = frontAt(irisX, cy) + .011;
      oval(irisX, cy + .001, irisZ, .0205, .0145, .0075, "#47352e");
      oval(irisX, cy + .001, irisZ + .006, .0105, .0103, .0038, "#211c1a");
      oval(irisX - .005, cy + .007, irisZ + .010, .0026, .0026, .0015, "#eedace", 0, .52);
      ribbon(cx, cy + .001, .055, .0042, u => .015 * Math.sin(Math.PI * u) + lidSlope(u), "#584038", .004);
      ribbon(cx, cy - .003, .053, .0028, u => -.010 * Math.sin(Math.PI * u) + lidSlope(u), "#a37464", .003);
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
    const hand = sign < 0 ? "leftHand" : "rightHand";
    part(hand, () => {
      oval(0, .066, 0, .049, .075, .031, skin);
      oval(-sign * .042, .077, .012, .019, .041, .018, skin, sign * -.36);
      if (sign > 0) {
        for (let bead = 0; bead < 11; bead++) {
          const angle = bead / 11 * Math.PI * 2;
          oval(Math.cos(angle) * .044, -.008, Math.sin(angle) * .034, .010, .009, .010,
            ["#567b72", "#bc8d57", "#cdc8aa", "#3f4035"][bead % 4]);
        }
      }
    });
    for (let finger = 0; finger < 4; finger++) {
      const length = [.057, .065, .061, .047][finger];
      part(hand + finger, () => {
        oval(0, length * .47, .004, .0112, length * .79, .017, skin);
        oval(0, length, .009, .0094, length * .19, .013, skin);
      });
    }
  }
};
