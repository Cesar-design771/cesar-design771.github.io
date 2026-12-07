// Geometría del estudio en unidades de escena, con Y como eje vertical.
const paint = {
  wood: "#955339", darkWood: "#683726", trim: "#cc8456", wall: "#aa7960",
  wallLight: "#c29776", light: "#ffcb81", lit: "#ffad52", screen: "#211b20",
  metal: "#3d3031", rug: "#c77e60", cream: "#edd2ac", plant: "#64704b",
  pot: "#ab5538", skin: "#c58a63", shirt: "#dc923e", hair: "#332323",
  pants: "#4b3631",
};

function subtract(a, b) { return a.map((value, i) => value - b[i]); }
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function unit(vector) {
  const length = Math.hypot(...vector);
  return vector.map(value => value / length);
}

const vertexSize = 11;
const motion = { upperArm: 1, forearm: 2, lamp: 3 };

function geometry() {
  const data = [];
  function material(hex) {
    return [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16) / 255);
  }
  function vertex(point, normal, color, glow, part = 0) {
    data.push(...point, ...normal, ...color, glow, part);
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
  function oval(x, y, z, rx, ry, rz, hex, angle = 0, glow = 0, part = 0) {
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
        for (const [position, normal] of [a, b, c, a, c, d]) vertex(position, normal, color, glow, part);
      }
    }
  }
  const { wood, darkWood, trim, wall, wallLight, light, lit, screen, metal, rug, cream, plant, pot, skin, shirt, hair, pants } = paint;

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
  box(.37, 1.376, -1.02, 1.05, .026, .46, "#664c40");
  box(.27, 1.416, -1.02, .72, .045, .29, metal);
  for (let row = 0; row < 3; row++) {
    for (let key = 0; key < 10; key++) {
      box(-.04 + key * .065, 1.445, -1.10 + row * .08, .045, .017, .045, "#8f7462");
    }
  }
  oval(.88, 1.435, -1.01, .095, .05, .137, metal);
  oval(1.51, 1.48, -1.12, .115, .12, .112, cream);
  oval(1.51, 1.57, -1.12, .088, .017, .085, "#733e2c");
  box(2.15, 1.4, -1.72, .36, .08, .36, metal);
  oval(2.15, 1.89, -1.72, .043, .49, .04, metal, .2);
  oval(1.95, 2.31, -1.70, .225, .14, .24, metal, .19);
  oval(1.95, 2.24, -1.70, .18, .067, .18, light, .18, .85, motion.lamp);
  oval(1.77, 1.375, -1.62, .53, .011, .36, "#bd855d", 0, .45, motion.lamp);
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

  // Silla y avatar provisional. La geometría y los colores son editables.
  oval(-.34, .113, .32, .75, .018, .51, "#99604e");
  oval(-.39, .48, .31, .092, .36, .1, metal);
  box(-.39, .18, .31, .74, .09, .092, metal);
  box(-.39, .18, .31, .092, .09, .74, metal);
  for (const [x, z] of [[-.75, .31], [-.03, .31], [-.39, -.045], [-.39, .67]]) {
    oval(x, .155, z, .072, .072, .064, metal);
  }
  oval(-.4, .82, .29, .51, .17, .46, "#504042");
  oval(-.4, 1.22, -.05, .47, .56, .15, "#4c3b3e");
  for (const x of [-.87, .07]) {
    box(x, 1.005, .34, .10, .15, .12, metal);
    oval(x, 1.12, .34, .083, .055, .23, metal);
  }
  oval(-.4, 1.25, .26, .37, .46, .26, shirt, -.10);
  oval(-.42, 1.63, .28, .12, .16, .11, skin);
  oval(-.41, 1.91, .30, .30, .33, .28, skin);
  oval(-.43, 2.09, .27, .322, .197, .283, hair, .10);
  for (const [x, y, angle] of [[-.58, 2.10, -.38], [-.44, 2.16, -.52], [-.30, 2.15, -.61], [-.18, 2.07, .40]]) {
    oval(x, y, .43, .104, .138, .154, hair, angle);
  }
  oval(-.702, 1.89, .32, .073, .091, .065, skin);
  oval(-.117, 1.89, .32, .073, .091, .065, skin);
  for (const x of [-.51, -.31]) oval(x, 1.94, .558, .022, .034, .025, hair);
  oval(-.385, 1.875, .577, .046, .043, .048, "#b57450");
  oval(-.382, 1.812, .552, .056, .013, .021, "#773e32", .14);
  oval(-.73, 1.21, .386, .12, .26, .13, shirt, -.31);
  oval(-.10, 1.26, .451, .115, .23, .13, shirt, .43, 0, motion.upperArm);
  oval(-.67, 1.045, .59, .11, .078, .21, shirt, -.13);
  oval(-.035, 1.12, .64, .095, .09, .19, shirt, .2, 0, motion.forearm);
  oval(-.61, 1.05, .779, .088, .064, .101, skin);
  oval(-.005, 1.14, .80, .084, .06, .095, skin, 0, 0, motion.forearm);
  oval(-.072, 1.185, .814, .041, .035, .063, skin, .24, 0, motion.forearm);
  oval(-.43, .89, .46, .34, .15, .27, pants);
  oval(-.56, .82, .68, .15, .14, .37, pants, .1);
  oval(-.19, .84, .73, .15, .14, .36, pants, -.14);
  oval(-.57, .56, .94, .13, .32, .134, pants);
  oval(-.16, .53, 1.02, .13, .31, .138, pants, .12);
  oval(-.565, .235, 1.05, .147, .091, .21, cream);
  oval(-.12, .237, 1.14, .147, .091, .21, cream);
  return new Float32Array(data);
}

const vertexSource = `
attribute vec3 position;
attribute vec3 normal;
attribute vec3 color;
attribute float glow;
attribute float animationPart;
uniform vec3 right;
uniform vec3 up;
uniform vec3 forward;
uniform vec2 viewportScale;
uniform float elapsed;
varying vec3 litColor;
vec2 turn(vec2 point, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return vec2(point.x * c - point.y * s, point.x * s + point.y * c);
}
void main() {
  vec3 posed = position;
  vec3 direction = normal;
  if (animationPart > 0.5 && animationPart < 2.5) {
    float cycle = mod(elapsed, 7.5);
    float greeting = smoothstep(0.45, 1.2, cycle) * (1.0 - smoothstep(2.65, 3.25, cycle));
    if (animationPart > 1.5) {
      vec2 elbow = vec2(1.06, 0.49);
      float forearmAngle = (-1.24 + 0.34 * sin((cycle - 1.05) * 11.0)) * greeting;
      posed.yz = elbow + turn(posed.yz - elbow, forearmAngle);
      direction.yz = turn(direction.yz, forearmAngle);
    }
    vec2 shoulder = vec2(-0.19, 1.46);
    float upperArmAngle = 0.76 * greeting;
    posed.xy = shoulder + turn(posed.xy - shoulder, upperArmAngle);
    direction.xy = turn(direction.xy, upperArmAngle);
  }
  vec3 center = posed - vec3(0.0, 1.58, 0.0);
  gl_Position = vec4(dot(center, right) * viewportScale.x, dot(center, up) * viewportScale.y,
    -dot(center, forward) * 0.1, 1.0);
  float light = max(0.0, dot(direction, normalize(vec3(0.15, 0.87, 0.48))));
  float fill = max(0.0, dot(direction, normalize(vec3(-0.88, 0.18, 0.42))));
  vec3 shaded = color * (0.53 + 0.51 * light + 0.20 * fill);
  litColor = mix(shaded, color, glow);
  if (animationPart > 2.5) {
    litColor *= 0.88 + 0.12 * cos(elapsed * 1.25);
  }
}`;

const fragmentSource = `
precision mediump float;
varying vec3 litColor;
void main() { gl_FragColor = vec4(litColor, 1.0); }
`;

function compile(gl, kind, source) {
  const shader = gl.createShader(kind);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
  return shader;
}

window.createPortfolioStudio = function createStudio(canvas) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!gl) throw Error("WebGL no está disponible");
  const program = gl.createProgram();
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  gl.useProgram(program);

  const data = geometry();
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  for (const [name, size, offset] of [["position", 3, 0], ["normal", 3, 3], ["color", 3, 6], ["glow", 1, 9], ["animationPart", 1, 10]]) {
    const attribute = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, size, gl.FLOAT, false, vertexSize * Float32Array.BYTES_PER_ELEMENT, offset * Float32Array.BYTES_PER_ELEMENT);
  }
  const rightUniform = gl.getUniformLocation(program, "right");
  const upUniform = gl.getUniformLocation(program, "up");
  const forwardUniform = gl.getUniformLocation(program, "forward");
  const scaleUniform = gl.getUniformLocation(program, "viewportScale");
  const elapsedUniform = gl.getUniformLocation(program, "elapsed");
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  const defaultYaw = .66;
  const defaultPitch = .44;
  let yaw = defaultYaw;
  let pitch = defaultPitch;
  let pointer = null;
  let previousX;
  let previousY;
  let elapsed = 0;
  let playing = false;
  let inView = true;
  let frame = 0;
  let lastFrame;

  function draw() {
    if (canvas.hidden || !canvas.clientWidth) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const forward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const right = unit(cross([0, 1, 0], forward));
    const up = cross(forward, right);
    const zoom = Math.min(width, height) * .26;
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3fv(rightUniform, right);
    gl.uniform3fv(upUniform, up);
    gl.uniform3fv(forwardUniform, forward);
    gl.uniform2f(scaleUniform, zoom / width, zoom / height);
    gl.uniform1f(elapsedUniform, elapsed);
    gl.drawArrays(gl.TRIANGLES, 0, data.length / vertexSize);
  }

  function scheduleFrame() {
    if (playing && inView && !document.hidden) {
      if (!frame) frame = requestAnimationFrame(animate);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = undefined;
    }
  }

  function animate(now) {
    frame = 0;
    lastFrame ??= now;
    const delta = now - lastFrame;
    if (delta >= 1000 / 32) {
      elapsed += Math.min(delta, 100) / 1000;
      lastFrame = now;
      draw();
    }
    scheduleFrame();
  }

  function setPlaying(active) {
    playing = active;
    scheduleFrame();
  }

  function rotate(dx, dy) {
    yaw += dx;
    pitch = Math.min(.95, Math.max(.12, pitch + dy));
    draw();
  }

  const resize = new ResizeObserver(draw);
  resize.observe(canvas);
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      scheduleFrame();
    });
    observer.observe(canvas);
  }
  document.addEventListener("visibilitychange", scheduleFrame);
  canvas.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    pointer = event.pointerId;
    previousX = event.clientX;
    previousY = event.clientY;
    canvas.setPointerCapture(pointer);
  });
  canvas.addEventListener("pointermove", event => {
    if (event.pointerId !== pointer) return;
    rotate((event.clientX - previousX) * .009, (event.clientY - previousY) * .007);
    previousX = event.clientX;
    previousY = event.clientY;
  });
  canvas.addEventListener("lostpointercapture", () => { pointer = null; });
  canvas.addEventListener("keydown", event => {
    const movement = { ArrowLeft: [-.14, 0], ArrowRight: [.14, 0], ArrowUp: [0, .13], ArrowDown: [0, -.13] };
    if (!(event.key in movement)) return;
    event.preventDefault();
    rotate(...movement[event.key]);
  });
  return { draw, setPlaying, reset() { yaw = defaultYaw; pitch = defaultPitch; draw(); } };
};
