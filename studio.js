// Geometría del estudio en unidades de escena, con Y como eje vertical.
const paint = {
  wood: "#955339", darkWood: "#683726", trim: "#cc8456", wall: "#aa7960",
  wallLight: "#c29776", light: "#ffcb81", lit: "#ffad52", screen: "#211b20",
  metal: "#3d3031", rug: "#c77e60", cream: "#edd2ac", plant: "#64704b",
  pot: "#ab5538",
};

function add(a, b) { return a.map((value, i) => value + b[i]); }
function subtract(a, b) { return a.map((value, i) => value - b[i]); }
function times(vector, factor) { return vector.map(value => value * factor); }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function unit(vector) {
  const length = Math.hypot(...vector);
  return length > 1e-8 ? times(vector, 1 / length) : [0, 1, 0];
}

const vertexSize = 12;

function geometry() {
  const data = [];
  const parts = {};
  function part(name, build) {
    const first = data.length / vertexSize;
    build();
    parts[name] = [first, data.length / vertexSize - first];
  }
  function material(hex) {
    return [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16) / 255);
  }
  function vertex(point, normal, color, glow, u = 0, v = 0) {
    data.push(...point, ...normal, ...color, glow, u, v);
  }
  function box(x, y, z, width, height, depth, hex, glow = 0) {
    const color = material(hex);
    const corners = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
    ].map(([a, b, c]) => [x + a * width / 2, y + b * height / 2, z + c * depth / 2]);
    const faces = [
      [[0, 3, 2, 1], [0, 0, -1]], [[4, 5, 6, 7], [0, 0, 1]],
      [[0, 4, 7, 3], [-1, 0, 0]], [[1, 2, 6, 5], [1, 0, 0]],
      [[0, 1, 5, 4], [0, -1, 0]], [[3, 7, 6, 2], [0, 1, 0]],
    ];
    for (const [[a, b, c, d], normal] of faces) {
      for (const index of [a, b, c, a, c, d]) vertex(corners[index], normal, color, glow);
    }
  }
  function oval(x, y, z, rx, ry, rz, hex, angle = 0, glow = 0) {
    const color = material(hex);
    const rings = 10;
    const slices = 16;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    function point(row, col) {
      const pitch = row * Math.PI / rings;
      const turn = col * Math.PI * 2 / slices;
      const a = Math.sin(pitch) * Math.cos(turn);
      const b = Math.cos(pitch);
      const c = Math.sin(pitch) * Math.sin(turn);
      return [
        [x + a * rx * cos - b * ry * sin, y + a * rx * sin + b * ry * cos, z + c * rz],
        unit([a / rx * cos - b / ry * sin, a / rx * sin + b / ry * cos, c / rz]),
      ];
    }
    for (let row = 0; row < rings; row++) {
      for (let col = 0; col < slices; col++) {
        const a = point(row, col);
        const b = point(row + 1, col);
        const c = point(row + 1, col + 1);
        const d = point(row, col + 1);
        for (const [position, normal] of [a, b, c, a, c, d]) vertex(position, normal, color, glow);
      }
    }
  }
  function surface(columns, rows, sample, hex, {flip = false, tint} = {}) {
    const color = material(hex);
    const step = .001;
    const points = [];
    for (let row = 0; row <= rows; row++) {
      for (let col = 0; col <= columns; col++) {
        const u = col / columns;
        const v = row / rows;
        const du = subtract(sample(Math.min(1, u + step), v), sample(Math.max(0, u - step), v));
        const dv = subtract(sample(u, Math.min(1, v + step)), sample(u, Math.max(0, v - step)));
        const normal = unit(flip ? cross(dv, du) : cross(du, dv));
        const point = sample(u, v);
        points.push([point, normal, tint ? tint(point, color, u, v) : color, u, v]);
      }
    }
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const a = row * (columns + 1) + col;
        const b = a + columns + 1;
        for (const index of [a, b, b + 1, a, b + 1, a + 1]) {
          const [position, normal, tone, u, v] = points[index];
          vertex(position, normal, tone, 0, u, v);
        }
      }
    }
  }
  const { wood, darkWood, trim, wall, wallLight, light, lit, screen, metal, rug, cream, plant, pot } = paint;

  // Base, alfombra modular, pared trasera y ventanal.
  box(0, -.2, 0, 5.85, .32, 4.9, wood);
  box(0, -.4, 0, 5.7, .12, 4.75, "#a75330");
  box(0, -.025, 0, 5.61, .11, 4.66, "#b18b67");
  for (let plank = -4; plank <= 4; plank++) box(plank * .6, .033, 0, .012, .008, 4.62, "#947253");
  box(.54, .062, .61, 3.94, .055, 2.85, rug);
  box(.54, .094, 1.49, 3.8, .009, .62, "#ba674b");
  box(.54, .095, .95, 3.8, .01, .35, "#e0ab80");
  box(.54, .095, -.08, 3.8, .01, .13, "#ebbc94");
  box(0, 1.81, -2.22, 5.72, 3.6, .17, wall);
  box(0, .135, -2.11, 5.68, .2, .08, darkWood);
  box(-2.75, 1.81, -.68, .18, 3.6, 3.04, wallLight);
  box(-2.64, 2.06, -.69, .045, 2.47, 2.48, darkWood);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      box(-2.605, 1.29 + .77 * row, -1.46 + .77 * col, .03, .7, .7, row === 0 ? lit : light, .7);
    }
  }
  box(-2.49, .8, -.69, .32, .1, 2.67, trim);

  // Escritorio, cajones, pantallas y estantes.
  box(.52, 1.28, -1.43, 4.05, .18, 1.37, wood);
  box(.52, 1.3, -.735, 4.02, .12, .035, trim);
  box(-1.35, .63, -1.43, .14, 1.2, 1.18, darkWood);
  box(1.95, .63, -1.47, 1.02, 1.18, 1.15, darkWood);
  for (let drawer = 0; drawer < 3; drawer++) {
    const y = .25 + .36 * drawer;
    box(1.95, y, -.884, .9, .3, .11, wood);
    box(1.95, y + .07, -.816, .28, .035, .028, metal);
  }
  box(.47, 2.85, -1.89, 3.9, .14, .51, wood);
  box(.47, 2.769, -1.72, 3.42, .018, .035, lit, .85);
  for (const x of [-.61, .91]) {
    box(x, 1.4, -1.58, .48, .07, .35, metal);
    box(x, 1.64, -1.66, .1, .48, .13, metal);
    box(x, 2.03, -1.66, 1.44, .86, .115, metal);
    box(x, 2.03, -1.592, 1.32, .74, .03, screen);
    for (let line = 0; line < 6; line++) {
      const width = .30 + ((line * 17) % 7) * .095;
      box(x - .51 + width / 2 + (line % 3) * .06, 2.26 - line * .086, -1.57, width, .022, .012,
        line % 3 === 0 ? lit : line % 3 === 1 ? "#ae997b" : "#b27a63", .4);
    }
  }
  box(.37, 1.376, -.98, 1.05, .026, .46, "#664c40");
  box(.27, 1.416, -.94, .72, .045, .29, metal);
  for (let row = 0; row < 3; row++) {
    for (let key = 0; key < 10; key++) {
      box(-.04 + key * .065, 1.445, -1.02 + row * .08, .045, .017, .045, "#8f7462");
    }
  }
  oval(.88, 1.435, -1.01, .095, .05, .137, metal);
  oval(1.51, 1.48, -1.12, .115, .12, .112, cream);
  oval(1.51, 1.57, -1.12, .088, .017, .085, "#733e2c");
  box(2.15, 1.4, -1.72, .36, .08, .36, metal);
  oval(2.15, 1.89, -1.72, .043, .49, .04, metal, .2);
  oval(1.95, 2.31, -1.70, .225, .14, .24, metal, .19);
  for (let book = 0; book < 4; book++) {
    box(-.5 + book * .14, 3.074, -1.92, .12, .3, .28, [cream, pot, darkWood, "#db9869"][book]);
  }
  box(1.23, 3.16, -2.09, .58, .55, .07, darkWood);
  box(1.23, 3.16, -2.046, .5, .47, .028, cream);
  oval(1.29, 3.11, -2.028, .14, .15, .017, pot);

  function pottedPlant(x, y, z, size) {
    oval(x, y + .17 * size, z, .23 * size, .2 * size, .23 * size, pot);
    oval(x, y + .29 * size, z, .21 * size, .04 * size, .21 * size, darkWood);
    for (let leaf = 0; leaf < 8; leaf++) {
      const turn = leaf * 2.4;
      oval(x + Math.cos(turn) * .22 * size, y + (.43 + leaf * .032) * size,
        z + Math.sin(turn) * .22 * size, .11 * size, .24 * size, .10 * size,
        leaf % 2 ? plant : "#849158", Math.cos(turn) * .92);
    }
  }
  pottedPlant(-1.06, 2.93, -1.87, .85);
  pottedPlant(1.99, 2.93, -1.86, .62);
  box(-2.23, .47, -.51, .84, .89, 2.01, darkWood);
  box(-2.23, .94, -.51, .87, .13, 2.04, wood);
  for (let slat = 0; slat < 13; slat++) {
    box(-1.797, .52, -1.42 + slat * .152, .032, .68, .077, wood);
  }
  pottedPlant(-2.24, 1.01, -.09, 1.05);
  oval(-2.24, 1.18, .35, .155, .155, .155, light, 0, .82);

  oval(-.21, .110, .01, .59, .016, .53, "#9d6956");
  parts.room = [0, data.length / vertexSize];
  part("lamp", () => {
    oval(1.95, 2.24, -1.70, .18, .067, .18, light, .18, .85);
    oval(1.77, 1.375, -1.62, .53, .011, .36, "#bd855d", 0, .45);
  });
  part("typingFeedback", () => {
    box(-1.018, 1.83, -1.558, .023, .034, .014, "#ffe0a6", 1);
    box(.155, 1.455, -.94, .038, .007, .038, "#f2ae77", 1);
    box(.35, 1.455, -.94, .038, .007, .038, "#f2ae77", 1);
  });
  part("chair", () => {
    oval(0, .48, 0, .092, .36, .1, metal);
    box(0, .18, 0, .74, .09, .092, metal);
    box(0, .18, 0, .092, .09, .74, metal);
    for (const [x, z] of [[-.36, 0], [.36, 0], [0, -.355], [0, .36]]) {
      oval(x, .155, z, .072, .072, .064, metal);
    }
    oval(0, .803, 0, .463, .145, .343, "#504447");
    oval(0, 1.119, -.287, .417, .435, .104, "#4c4043");
    for (const x of [-.393, .393]) {
      box(x, .964, -.021, .069, .24, .12, metal);
      oval(x, 1.074, .015, .068, .045, .213, "#655455");
    }
  });
  window.buildPortfolioAvatar({ part, surface, oval });
  return { data: new Float32Array(data), parts };
}

const vertexSource = `
attribute vec3 position;
attribute vec3 normal;
attribute vec3 color;
attribute float glow;
attribute vec2 detailUv;
uniform vec3 right;
uniform vec3 up;
uniform mediump vec3 forward;
uniform vec3 cameraCenter;
uniform vec2 viewportScale;
uniform mat4 model;
uniform mat3 normalModel;
uniform float gain;
uniform float expression;
varying vec3 litColor;
varying mediump vec3 portraitColor;
varying mediump vec3 portraitNormal;
varying mediump vec3 localPoint;
varying mediump vec2 strandUv;
varying mediump float highlight;
void main() {
  vec3 local = position;
  float mouth = (1.0 - smoothstep(0.012, 0.045, abs(local.y - 1.837))) * smoothstep(0.15, 0.22, local.z);
  float corner = smoothstep(0.019, 0.066, abs(local.x - 0.004));
  local.y += expression * 0.007 * mouth * corner;
  vec3 center = (model * vec4(local, 1.0)).xyz - cameraCenter;
  vec3 direction = normalize(normalModel * normal);
  gl_Position = vec4(dot(center, right) * viewportScale.x, dot(center, up) * viewportScale.y,
    -dot(center, forward) * 0.1, 1.0);
  float light = max(0.0, dot(direction, normalize(vec3(0.15, 0.87, 0.48))));
  float fill = max(0.0, dot(direction, normalize(vec3(-0.88, 0.18, 0.42))));
  vec3 shaded = color * (0.53 + 0.51 * light + 0.20 * fill);
  litColor = mix(shaded, color, glow) * gain;
  portraitColor = color;
  portraitNormal = direction;
  localPoint = position;
  strandUv = detailUv;
  highlight = glow;
}`;

const fragmentSource = `
precision mediump float;
varying vec3 litColor;
varying vec3 portraitColor;
varying vec3 portraitNormal;
varying vec3 localPoint;
varying vec2 strandUv;
varying float highlight;
uniform mediump vec3 forward;
uniform float portraitMaterial;
uniform float portraitDetail;

float hashGrain(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 19.19);
  return fract((p.x + p.y) * p.z);
}

float skinGrain(vec3 p) {
  vec3 cell = floor(p);
  vec3 f = fract(p);
  vec3 w = f * f * (3.0 - 2.0 * f);
  float nearBottom = mix(hashGrain(cell), hashGrain(cell + vec3(1, 0, 0)), w.x);
  float nearTop = mix(hashGrain(cell + vec3(0, 1, 0)), hashGrain(cell + vec3(1, 1, 0)), w.x);
  float farBottom = mix(hashGrain(cell + vec3(0, 0, 1)), hashGrain(cell + vec3(1, 0, 1)), w.x);
  float farTop = mix(hashGrain(cell + vec3(0, 1, 1)), hashGrain(cell + vec3(1, 1, 1)), w.x);
  return mix(mix(nearBottom, nearTop, w.y), mix(farBottom, farTop, w.y), w.z);
}

void main() {
  if (portraitMaterial < 0.5) {
    gl_FragColor = vec4(litColor, 1.0);
    return;
  }
  vec3 n = normalize(portraitNormal);
  vec3 key = normalize(vec3(-0.25, 0.80, 0.58));
  vec3 fill = normalize(vec3(0.65, 0.10, 0.76));
  vec3 halfway = normalize(key + forward);
  float keyLight = smoothstep(-0.36, 1.0, dot(n, key));
  float fillLight = max(0.0, dot(n, fill));
  float softSpecular = max(0.0, dot(n, halfway));
  float facing = max(0.0, dot(n, forward));
  vec3 appearance;

  if (portraitMaterial < 1.5) {
    vec3 grainPoint = (localPoint - vec3(0.0, 1.91, 0.0)) * 131.0;
    float grain = skinGrain(grainPoint) - 0.5;
    float light = 0.62 + 0.39 * keyLight + 0.10 * fillLight;
    float sheen = pow(softSpecular, 24.0) * 0.026;
    appearance = portraitColor * (light + 0.020 * grain * portraitDetail)
      + vec3(1.0, 0.83, 0.73) * sheen;
  } else if (portraitMaterial < 3.5) {
    float density = portraitMaterial < 2.5 ? 66.0 : 7.0;
    float phase = strandUv.x * density * 6.283
      + 0.56 * sin(strandUv.y * 5.2 + strandUv.x * 12.0);
    float filament = smoothstep(0.10, 0.93, cos(phase));
    float lowlight = cos(phase * 0.5 - strandUv.y * 2.4);
    float ribbon = 0.65 + 0.35 * cos(strandUv.y * 6.4 - 1.68);
    float sheen = pow(softSpecular, 10.0) * (0.050 + filament * 0.027 * portraitDetail) * ribbon;
    float rim = (1.0 - facing) * keyLight * 0.014;
    appearance = portraitColor * (0.60 + 0.59 * keyLight + 0.12 * fillLight
      + portraitDetail * (0.17 * filament + 0.07 * lowlight))
      + vec3(0.87, 0.92, 1.0) * (sheen + rim);
  } else {
    appearance = portraitColor * (0.63 + 0.40 * keyLight + 0.10 * fillLight);
    appearance = mix(appearance, portraitColor, highlight);
  }
  gl_FragColor = vec4(appearance, 1.0);
}
`;

function compile(gl, kind, source) {
  const shader = gl.createShader(kind);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
  return shader;
}
