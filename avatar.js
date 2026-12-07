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
    [1.695, .003, .005, .006],
    [1.708, .088, .121, .109],
    [1.730, .134, .164, .138],
    [1.773, .169, .195, .173],
    [1.819, .195, .213, .199],
    [1.876, .222, .231, .224],
    [1.953, .241, .243, .249],
    [2.034, .243, .245, .259],
    [2.110, .234, .250, .253],
    [2.179, .212, .233, .236],
    [2.235, .167, .183, .193],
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
    const radial = Math.sqrt(1 - side * side);
    const base = front * radial * (1 + .21 * side * side);
    const join = Math.min(1, radial / .40);
    const facialWeight = join * join * (3 - 2 * join);
    const bridge = .023 * bump(x, y, .001, 2.003, .033, .075);
    const slope = .018 * bump(x, y, .002, 1.971, .044, .049);
    const tip = .039 * bump(x, y, .003, 1.942, .051, .031);
    const wings = .012 * bump(Math.abs(x), y, .038, 1.926, .021, .016);
    const underneath = .006 * bump(Math.abs(x), y, .032, 1.919, .013, .008);
    const cheeks = .012 * bump(Math.abs(x), y, .148, 1.924, .072, .069);
    const sockets = .012 * bump(Math.abs(x), y, .104, 2.026, .063, .034);
    const mouth = .008 * bump(x, y, .005, 1.837, .082, .031);
    const chin = .007 * bump(x, y, .002, 1.749, .103, .034);
    return base + facialWeight * (bridge + slope + tip + wings + cheeks + mouth + chin - sockets - underneath);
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
    surface(72, 64, (u, v) => {
      const y = outline[0][0] + (outline.at(-1)[0] - outline[0][0]) * v;
      const [, width, front, back] = profile(y);
      const angle = u * Math.PI * 2;
      const x = width * Math.sin(angle);
      const cosine = Math.cos(angle);
      const z = cosine > 0 ? faceDepth(x, y, width, front) : back * cosine;
      const fromFront = Math.max(0, .54 - cosine) / 1.54;
      const jawLift = .044 * fromFront ** 1.35 * Math.exp(-(((y - 1.755) / .084) ** 2));
      return [x, y + jawLift, z];
    }, skin, {
      tint([x, y, z], tone) {
        const front = Math.max(0, z) / .32;
        const cheeks = front * bump(Math.abs(x), y, .154, 1.923, .063, .056);
        const eyeContour = front * bump(Math.abs(x), y, .102, 2.025, .070, .035);
        const jaw = front * bump(x, y, 0, 1.748, .149, .048);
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
      const browCurve = u => .008 * Math.sin(Math.PI * u) - side * .002 * (2 * u - 1);
      ribbon(side * .107, 2.079, .062, .0073, browCurve, "#362c28", .007);
      ribbon(side * .032, 1.920, .0113, .00165,
        u => -.0019 * Math.sin(Math.PI * u) + side * .0014 * (2 * u - 1), "#956d5d", .0015);
    }

  });

  part("lips", () => {
    const seam = u => 1.8365 + .0021 * (u - .5) + .0022 * Math.sin(Math.PI * u)
      - .0015 * Math.sin(4 * Math.PI * u);
    for (const upper of [true, false]) {
      surface(34, 8, (u, v) => {
        const x = .004 + .063 * (2 * u - 1);
        const taper = Math.sin(Math.PI * u) ** .68;
        const bow = upper ? .0081 + .0029 * Math.sin(2 * Math.PI * u) ** 2 : .0106;
        const y = seam(u) + (upper ? 1 : -1) * bow * taper * v;
        const ridge = taper * (.0042 + .0048 * Math.sin(Math.PI * v)) * (1 - .63 * v);
        return [x, y, frontAt(x, y) + ridge];
      }, skin, {
        flip: !upper,
        tint(_point, base, u, v) {
          const color = upper ? [.61, .395, .348] : [.67, .443, .386];
          const weight = Math.sin(Math.PI * u) ** .52 * (1 - v) ** .75 * (upper ? .70 : .58);
          return base.map((value, i) => value + (color[i] - value) * weight);
        },
      });
    }
    ribbon(.004, 1.8365, .062, .00140, u => seam(u) - 1.8365, "#76564d", .0052);
  });

  function scalp(angle, t, offset = 0) {
    const facing = Math.cos(angle);
    const front = Math.max(0, facing);
    const earLift = .039 * Math.exp(-((facing / .25) ** 2));
    const fringe = .011 * Math.sin(angle * 3.8 + .35) + .005 * Math.sin(angle * 11);
    const sideFall = .030 * Math.sin(angle + .08);
    const edgeY = 1.923 + earLift + front ** .70 * (.192 + fringe - sideFall);
    const pole = Math.acos((edgeY - 2.040) / .312);
    const pitch = t * pole;
    const volume = (.009 * Math.sin(3 * angle + .9) + .006 * Math.cos(7 * angle)) * Math.sin(pitch) ** 2;
    return [
      (.292 + volume + offset - .014 * t * (1 - front)) * Math.sin(pitch) * Math.sin(angle) - .022 * (1 - t),
      2.040 + (.312 + offset + volume * .6) * Math.cos(pitch),
      -.006 + (.290 + volume + offset) * Math.sin(pitch) * facing,
    ];
  }

  part("scalp", () => {
    surface(72, 36, (u, v) => scalp(2 * Math.PI * u - .27 * (1 - v), v), hair, {flip:true});
  });

  part("hair", () => {
    function lock(angle, root, tip, sweep, width, material, lift) {
      surface(9, 25, (u, t) => {
        const thickness = Math.sin(Math.PI * (.06 + .93 * t)) ** .63;
        const side = (u * 2 - 1) * width * thickness;
        const turn = angle + sweep * (1 - t) ** 1.25 + .033 * Math.sin(Math.PI * t) + side;
        const fibers = .0013 * Math.sin(u * 7 * Math.PI + .88 * Math.sin(t * 5 + angle)) * thickness;
        return scalp(turn, root + (tip - root) * t, .002 + (lift * Math.sin(Math.PI * u) * thickness) + fibers);
      }, material, {flip:true});
    }
    // The front locks sweep in one direction, with shorter ends near the raised brow.
    const fringe = [
      [-1.26, .45, .98, -.28, .18], [-1.04, .39, .99, -.34, .19],
      [-.82, .36, 1.00, -.41, .20], [-.60, .40, 1.018, -.55, .22],
      [-.39, .36, 1.028, -.64, .22], [-.16, .43, 1.052, -.70, .23],
      [.09, .38, 1.094, -.75, .24], [.32, .35, 1.092, -.72, .24],
      [.54, .38, 1.055, -.65, .23], [.78, .40, 1.071, -.54, .22],
      [1.01, .43, 1.07, -.46, .21], [1.26, .50, 1.013, -.37, .19],
    ];
    const tones = ["#252525", "#292929", "#222323", "#272829"];
    fringe.forEach(([angle, root, tip, sweep, width], i) => {
      lock(angle, root, tip, sweep, width, tones[i % tones.length], .017);
      for (const side of [-1, 1]) {
        lock(angle + side * width * .31, root + .12, tip - .045, sweep * .81,
          width * .21, tones[(i + 1) % tones.length], .015);
      }
    });
    for (let i = 0; i < 17; i++) {
      const angle = 1.48 + i * .203;
      lock(angle, .11 + i % 4 * .078, .90 + .083 * Math.sin(i * 2.6),
        -.39 + .16 * Math.cos(i * .83), .142, tones[(i + 2) % tones.length], .011);
    }
  });

  const eyeCenter = side => [side * .107, 2.025 + side * .0014];

  function eyeDepth(x, y, cx, cy) {
    const h = y < cy ? .0138 : .0205;
    const shape = ((x - cx) / .056) ** 2 + ((y - cy) / h) ** 2;
    return frontAt(x, y) + .0024 + .0112 * Math.max(0, 1 - shape);
  }

  part("eyes", () => {
    for (const side of [-1, 1]) {
      const [cx, cy] = eyeCenter(side);
      const lidSlope = u => side * .0014 * (2 * u - 1);
      const upperLid = u => .0198 * Math.sin(Math.PI * u) ** .76 + lidSlope(u);
      const lowerLid = u => -.0134 * Math.sin(Math.PI * u) ** .78 + lidSlope(u);
      surface(36, 10, (u, v) => {
        const angle = u * Math.PI * 2;
        const dx = .056 * Math.cos(angle) * v;
        const vertical = Math.sin(angle);
        const x = cx + dx;
        const y = cy + vertical * (vertical < 0 ? .0138 : .0205) * v + side * dx * .023;
        return [x, y, eyeDepth(x, y, cx, cy)];
      }, "#cdbeb1", {
        flip:true,
        tint(_point, base, u, v) {
          const shadow = v ** 2 * (.035 + .075 * Math.max(0, Math.sin(u * Math.PI * 2)));
          return [base[0] - shadow * .68, base[1] - shadow, base[2] - shadow * 1.05];
        },
      });
      ribbon(cx, cy + .006, .053, .0022, upperLid, "#a47b6d", .0028);
      ribbon(cx, cy + .0007, .056, .0028, upperLid, "#614a40", .0048);
      ribbon(cx, cy - .001, .055, .0026, lowerLid, "#a77a6c", .0035);
      const innerX = cx - side * .0495;
      oval(innerX, cy - .001, eyeDepth(innerX, cy, cx, cy), .0056, .0035, .0021, "#b38678");
    }
  });

  for (const side of [-1, 1]) {
    part(side < 0 ? "irisLeft" : "irisRight", () => {
      const [cx, cy] = eyeCenter(side);
      const irisY = cy + .0035;
      surface(48, 13, (u, v) => {
        const angle = u * 2 * Math.PI;
        const x = cx + .0209 * v * Math.cos(angle);
        const y = irisY + .0171 * v * Math.sin(angle);
        return [x, y, eyeDepth(x, y, cx, cy) + .0036 + .0021 * (1 - v * v)];
      }, "#4b362b", {
        flip:true,
        tint(_point, base, u, v) {
          const radii = Math.sin(u * 79 * Math.PI * 2 + v * 3.4) * .55
            + Math.sin(u * 47 * Math.PI * 2 - v * 5.1) * .45;
          const pupil = Math.max(0, Math.min(1, (v - .43) / .11));
          const rim = Math.max(0, (v - .81) / .19);
          const iris = .94 + .24 * radii + .13 * Math.sin(v * Math.PI);
          return base.map((value, i) => [.107, .087, .083][i] * (1 - pupil)
            + value * iris * pupil * (1 - rim * .39));
        },
      });
      const glintX = cx - .0054;
      const glintY = cy + .0098;
      oval(glintX, glintY, eyeDepth(glintX, glintY, cx, cy) + .0063,
        .0028, .0025, .0013, "#eae0d4", 0, .62);
      oval(cx + .0051, cy + .0002, eyeDepth(cx + .0051, cy + .0002, cx, cy) + .0060,
        .0011, .0013, .0008, "#af9990", 0, .42);
    });
  }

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
