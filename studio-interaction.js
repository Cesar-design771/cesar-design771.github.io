function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
function mix(a, b, t) { return a + (b - a) * t; }
function between(a, b, t) { return a.map((value, i) => mix(value, b[i], t)); }
function smooth(t) {
  const u = clamp(t, 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
}

function interval(time, start, end, enter, exit = enter) {
  return smooth((time - start) / enter) * smooth((end - time) / exit);
}

const studioCycle = 22;
const portraitMaterials = {
  head: 1, lips: 1, scalp: 2, hair: 3, eyes: 4, irisLeft: 4, irisRight: 4,
};
const typingRhythm = [
  [[.09, 1], [.37, 2], [.56, 1], [.91, 3], [1.32, 0], [1.51, 2], [1.89, 1], [2.26, 2]],
  [[.21, 2], [.48, 1], [.73, 2], [1.07, 0], [1.20, 1], [1.67, 3], [2.02, 2], [2.18, 1]],
];

function keyPresses(clock, hand) {
  const time = Math.max(0, clock - 10) % 2.46;
  const fingers = [0, 0, 0, 0];
  for (const [at, finger] of typingRhythm[hand]) {
    fingers[finger] = Math.max(fingers[finger], interval(time, at - .055, at + .095, .052, .08));
  }
  return fingers;
}

function rotation(yaw = 0, pitch = 0, at = [0, 0, 0]) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const p = Math.cos(pitch);
  const q = Math.sin(pitch);
  return { axes: [[c, 0, -s], [s * q, p, c * q], [s * p, -q, c * p]], at };
}

function applyAxes(basis, point) {
  return add(add(times(basis[0], point[0]), times(basis[1], point[1])), times(basis[2], point[2]));
}

function combine(parent, child) {
  return {
    axes: child.axes.map(axis => applyAxes(parent.axes, axis)),
    at: add(parent.at, applyAxes(parent.axes, child.at)),
  };
}

function pivoted(transform, pivot) {
  return { axes: transform.axes, at: subtract(pivot, applyAxes(transform.axes, pivot)) };
}

function limb(from, to) {
  const lengthAxis = subtract(to, from);
  const y = unit(lengthAxis);
  const guide = Math.abs(y[2]) < .92 ? [0, 0, 1] : [0, 1, 0];
  const x = unit(cross(y, guide));
  return { axes: [x, lengthAxis, cross(x, y)], at: from };
}

function armJoints(shoulder, target, side) {
  const upper = .345;
  const lower = .362;
  const displacement = subtract(target, shoulder);
  const length = clamp(Math.hypot(...displacement), .10, upper + lower - .004);
  const along = unit(displacement);
  const reach = (upper * upper - lower * lower + length * length) / (2 * length);
  const bend = [side * .7, -1, .10];
  const outward = unit(subtract(bend, times(along, dot(bend, along))));
  return {
    elbow: add(add(shoulder, times(along, reach)), times(outward, Math.sqrt(upper * upper - reach * reach))),
    wrist: add(shoulder, times(along, length)),
  };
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

  const { data, parts } = geometry();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const attributes = [["position", 3, 0], ["normal", 3, 3], ["color", 3, 6], ["glow", 1, 9], ["detailUv", 2, 10]];
  for (const [name, size, offset] of attributes) {
    const attribute = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, size, gl.FLOAT, false, vertexSize * 4, offset * 4);
  }
  const uniforms = Object.fromEntries(
    ["right", "up", "forward", "viewportScale", "cameraCenter", "model", "normalModel",
      "gain", "portraitMaterial", "portraitDetail", "expression"]
      .map(name => [name, gl.getUniformLocation(program, name)]),
  );
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  const defaultYaw = .66;
  const defaultPitch = .44;
  const headPivot = [0, 1.74, .013];
  const viewerSeat = [-.33, 0, -.015];
  const deskSeat = [-.23, 0, -.39];
  const deskYaw = 2.45;
  const identity = rotation();
  let yaw = defaultYaw;
  let pitch = defaultPitch;
  let manualView = false;
  let resumeCloseupAt = 0;
  let cameraYaw = yaw;
  let cameraPitch = pitch;
  let drag = null;
  let lookX = 0;
  let lookY = 0;
  let hasVisitor = false;
  let attention = 0;
  let elapsed = 0;
  let playing = false;
  let inView = true;
  let frame = 0;
  let lastFrame;

  function drawPart(name, transform = identity, gain = 1, expression = 0) {
    const [x, y, z] = transform.axes;
    gl.uniformMatrix4fv(uniforms.model, false, [...x, 0, ...y, 0, ...z, 0, ...transform.at, 1]);
    gl.uniformMatrix3fv(uniforms.normalModel, false, transform.axes.flatMap(axis => times(axis, 1 / dot(axis, axis))));
    gl.uniform1f(uniforms.gain, gain);
    gl.uniform1f(uniforms.portraitMaterial, portraitMaterials[name] ?? 0);
    gl.uniform1f(uniforms.expression, expression);
    gl.drawArrays(gl.TRIANGLES, ...parts[name]);
  }

  function renderAvatar(clock, work, typing, wave, presses) {
    const bodyYaw = mix(.29, deskYaw, work) - .055 * wave;
    const root = rotation(bodyYaw, 0, between(viewerSeat, deskSeat, work));
    const breath = Math.sin(elapsed * 1.75) * .012;
    const torso = combine(root, pivoted(rotation(0, .118 * work + breath + .024 * wave), [0, .93, 0]));
    const visitorOffset = cameraYaw - bodyYaw;
    const towardVisitor = clamp(Math.atan2(Math.sin(visitorOffset), Math.cos(visitorOffset)) + lookX * .15, -.87, .87);
    const anticipateDesk = interval(clock, 7.65, 17.9, 1.7, 1.3);
    const gazeAtDesk = clamp(anticipateDesk - attention * .32, 0, 1);
    const deskGlance = mix(-.11, towardVisitor, attention * .80);
    const greetNod = interval(clock, 2.6, 3.7, .54, .52);
    const turnAhead = .47 * Math.max(0, anticipateDesk - work);
    const head = rotation(mix(.16 + lookX * .28 + .028 * Math.sin(elapsed * .82), deskGlance, work) + turnAhead,
      mix(-lookY * .145 + greetNod * .10, .145, gazeAtDesk) - .05 * work);
    const tiltHead = -.036 * wave + .018 * lookX;
    const [headX, headY] = head.axes;
    head.axes[0] = add(times(headX, Math.cos(tiltHead)), times(headY, Math.sin(tiltHead)));
    head.axes[1] = add(times(headY, Math.cos(tiltHead)), times(headX, -Math.sin(tiltHead)));
    head.axes[0] = times(head.axes[0], .99);
    head.axes[1] = times(head.axes[1], 1.035);
    const worldHead = combine(torso, pivoted(head, headPivot));
    drawPart("chair", root);
    drawPart("legs", root);
    drawPart("torso", torso);
    const smile = .63 * interval(clock, 2.71, 6.43, .9, 1.0);
    drawPart("head", worldHead, 1, smile);
    drawPart("lips", worldHead, 1, smile);
    drawPart("scalp", worldHead);
    drawPart("hair", worldHead);
    const blink = [.95, 4.73, 7.95, 11.46, 14.7, 18.22, 21.2]
      .reduce((amount, at) => amount + interval(clock, at - .085, at + .13, .075, .12), 0);
    const lids = rotation();
    lids.axes[1] = [0, 1 - blink * .91, 0];
    const eyePose = combine(worldHead, pivoted(lids, [0, 2.025, 0]));
    drawPart("eyes", eyePose);

    // The pupils lead the head on a glance and settle as the visitor comes into focus.
    const lookAside = interval(clock, 1.2, 2.8, .22, .62) * .0028 - interval(clock, 6.1, 8.5, .28, .55) * .0032;
    const eyeX = clamp(towardVisitor * .008 + lookX * .007 * attention + lookAside, -.008, .008);
    const eyeY = clamp(lookY * .005 * attention - .0043 * gazeAtDesk, -.006, .0045);
    for (const side of [-1, 1]) {
      const gaze = rotation(0, 0, [eyeX - side * .0013 * gazeAtDesk, eyeY, -side * eyeX * .25 - blink * .011]);
      drawPart(side < 0 ? "irisLeft" : "irisRight", combine(eyePose, gaze));
    }

    for (const side of [-1, 1]) {
      const shoulder = [side * .292, 1.445 + (side > 0 ? .031 * wave : 0), .008];
      const fingers = presses[side < 0 ? 0 : 1];
      const pressure = Math.max(...fingers) * typing;
      const reach = interval(clock, 8.82, 17.12, 1.60, 1.16);
      const reachShift = typing * (.016 * Math.sin(clock * 3.5 + side) + .010 * Math.sin(clock * 6.1));
      const key = [(side > 0 ? .095 : .41) + reachShift, 1.509 - pressure * .013, -.800 - pressure * .011];
      const deskOffset = subtract(key, torso.at);
      const localKey = torso.axes.map(axis => dot(deskOffset, axis));
      const resting = [side * .230, 1.013 + breath * .5, .325];
      const greetingSwing = Math.sin((clock - 3.24) * 7.5) * interval(clock, 3.18, 5.85, .45, .55);
      const greeting = [.452 + greetingSwing * .026, 1.776 + greetingSwing * .018, .239];
      const gesture = side > 0 ? wave : 0;
      const goal = between(between(resting, localKey, reach), greeting, gesture);
      const { elbow, wrist } = armJoints(shoulder, goal, side);
      drawPart("sleeve", combine(torso, limb(shoulder, elbow)));
      drawPart("forearm", combine(torso, limb(elbow, wrist)));
      const hand = rotation(mix(side * .10, -.15, gesture), mix(mix(1.14, 1.42, reach), -.13, gesture), wrist);
      const tilt = (.19 + greetingSwing * .30) * gesture;
      const [x, y] = hand.axes;
      hand.axes[0] = add(times(x, Math.cos(tilt)), times(y, Math.sin(tilt)));
      hand.axes[1] = add(times(y, Math.cos(tilt)), times(x, -Math.sin(tilt)));
      const worldHand = combine(torso, hand);
      const handName = side < 0 ? "leftHand" : "rightHand";
      drawPart(handName, worldHand);
      for (let finger = 0; finger < 4; finger++) {
        const curl = .30 * (1 - gesture) + .48 * fingers[finger] * typing - .14 * gesture;
        const spread = side * (finger - 1.5) * (.023 + .041 * gesture);
        const knuckle = [side * (finger - 1.5) * .021, .112, .004];
        drawPart(handName + finger, combine(worldHand, rotation(spread, curl, knuckle)));
      }
    }
  }

  function draw() {
    if (canvas.hidden || !canvas.clientWidth) return;
    const ratio = Math.min(devicePixelRatio || 1, 1.75);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const clock = elapsed % studioCycle;
    const framing = manualView || elapsed < resumeCloseupAt ? 0 : interval(clock, 1.25, 8.15, 1.75, 1.8);
    cameraYaw = manualView ? yaw : mix(defaultYaw, .37, framing);
    cameraPitch = manualView ? pitch : mix(defaultPitch, .15, framing);
    const forward = [Math.sin(cameraYaw) * Math.cos(cameraPitch), Math.sin(cameraPitch), Math.cos(cameraYaw) * Math.cos(cameraPitch)];
    const right = unit(cross([0, 1, 0], forward));
    const up = cross(forward, right);
    const zoom = Math.min(width, height) * mix(.26, 1.30, framing);
    const center = between([0, 1.58, 0], [-.16, 1.95, .08], framing);
    const work = interval(clock, 7.99, 18.75, 2.13, 2.03);
    const typing = interval(clock, 9.98, 16.58, .48, .48);
    const wave = interval(clock, 2.42, 6.65, .96, 1.06);
    const presses = [keyPresses(clock, 0), keyPresses(clock, 1)];
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3fv(uniforms.right, right);
    gl.uniform3fv(uniforms.up, up);
    gl.uniform3fv(uniforms.forward, forward);
    gl.uniform3fv(uniforms.cameraCenter, center);
    gl.uniform2f(uniforms.viewportScale, zoom / width, zoom / height);
    gl.uniform1f(uniforms.portraitDetail, framing);
    drawPart("room");
    drawPart("lamp", identity, .91 + .09 * Math.cos(elapsed * 1.25));
    if (typing > .12) drawPart("typingFeedback", identity, .65 + Math.max(...presses.flat()) * .35);
    renderAvatar(clock, work, typing, wave, presses);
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
      const seconds = Math.min(delta, 100) / 1000;
      attention = mix(attention, Number(hasVisitor), Math.min(1, seconds * 7));
      elapsed += seconds;
      lastFrame = now;
      draw();
    }
    scheduleFrame();
  }

  function setPlaying(active) {
    playing = active;
    scheduleFrame();
  }

  function resetView() {
    manualView = false;
    resumeCloseupAt = elapsed + studioCycle - elapsed % studioCycle;
    draw();
  }

  function rotate(dx, dy) {
    yaw = cameraYaw + dx;
    pitch = clamp(cameraPitch + dy, .06, .95);
    manualView = true;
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
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: 0 };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", event => {
    if (drag?.id === event.pointerId) {
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      drag.distance += Math.hypot(dx, dy);
      if (drag.distance > 6) rotate(dx * .009, dy * .007);
      drag.x = event.clientX;
      drag.y = event.clientY;
      return;
    }
    if (!playing || event.pointerType !== "mouse") return;
    hasVisitor = true;
    const bounds = canvas.getBoundingClientRect();
    lookX = clamp((event.clientX - bounds.left) / bounds.width * 2 - 1, -1, 1);
    lookY = clamp((event.clientY - bounds.top) / bounds.height * 2 - 1, -1, 1);
  });
  canvas.addEventListener("pointerleave", () => {
    hasVisitor = false;
    lookX = 0;
    lookY = 0;
  });
  canvas.addEventListener("lostpointercapture", () => { drag = null; });
  canvas.addEventListener("keydown", event => {
    const movement = { ArrowLeft: [-.14, 0], ArrowRight: [.14, 0], ArrowUp: [0, .13], ArrowDown: [0, -.13] };
    if (!(event.key in movement)) return;
    event.preventDefault();
    rotate(...movement[event.key]);
  });
  return { draw, setPlaying, resetView };
};
