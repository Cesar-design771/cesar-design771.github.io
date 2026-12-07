function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
function mix(a, b, t) { return a + (b - a) * t; }
function between(a, b, t) { return a.map((value, i) => mix(value, b[i], t)); }
function smooth(t) {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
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
  for (const [name, size, offset] of [["position", 3, 0], ["normal", 3, 3], ["color", 3, 6], ["glow", 1, 9]]) {
    const attribute = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, size, gl.FLOAT, false, vertexSize * 4, offset * 4);
  }
  const uniforms = Object.fromEntries(
    ["right", "up", "forward", "viewportScale", "cameraCenter", "model", "normalModel", "gain"]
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
  const deskAxes = rotation(deskYaw).axes;
  const identity = rotation();
  const centerKeyboard = [.27, 1.46, -.94];
  let yaw = defaultYaw;
  let pitch = defaultPitch;
  let drag = null;
  let lookX = 0;
  let lookY = 0;
  let hasVisitor = false;
  let attention = 0;
  let elapsed = 0;
  let playing = false;
  let motionAllowed = true;
  let portrait = false;
  let action = null;
  let inView = true;
  let frame = 0;
  let lastFrame;
  let projected;
  let pose = { work: 0, wave: 0 };

  function drawPart(name, transform = identity, gain = 1) {
    const [x, y, z] = transform.axes;
    gl.uniformMatrix4fv(uniforms.model, false, [...x, 0, ...y, 0, ...z, 0, ...transform.at, 1]);
    gl.uniformMatrix3fv(uniforms.normalModel, false, transform.axes.flatMap(axis => times(axis, 1 / dot(axis, axis))));
    gl.uniform1f(uniforms.gain, gain);
    gl.drawArrays(gl.TRIANGLES, ...parts[name]);
  }

  function renderAvatar(clock, work, wave) {
    const bodyYaw = mix(.29, deskYaw, work);
    const root = rotation(bodyYaw, 0, between(viewerSeat, deskSeat, work));
    const offset = yaw - bodyYaw;
    const towardVisitor = clamp(Math.atan2(Math.sin(offset), Math.cos(offset)) + lookX * .16, -.92, .92);
    const deskGlance = mix(-.08, towardVisitor, attention * .88);
    const head = rotation(mix(.21 + lookX * .34, deskGlance, work),
      mix(-lookY * .18, .16 * (1 - attention) + .025 * Math.sin(clock * 10), work));
    head.axes[0] = times(head.axes[0], .96);
    head.axes[1] = times(head.axes[1], 1.055);
    head.at = subtract(headPivot, applyAxes(head.axes, headPivot));
    const worldHead = combine(root, head);
    drawPart("chair", root);
    drawPart("torso", root);
    drawPart("head", worldHead);

    for (const side of [-1, 1]) {
      const shoulder = [side * .296, 1.445, .008];
      const keyDip = .055 * (1 + Math.sin(clock * 19 + (side < 0 ? 2 : 0))) / 2;
      const key = [side > 0 ? .11 : .42, 1.51 - keyDip, -.805];
      const deskOffset = subtract(key, deskSeat);
      const localKey = deskAxes.map(axis => dot(deskOffset, axis));
      const resting = [side * .233, 1.023, .34];
      const gesture = side > 0 ? wave : 0;
      const sway = .073 * Math.sin(clock * 13);
      const greeting = [.47 + sway, 1.79 + .025 * Math.sin(clock * 13 + 1), .23];
      const goal = between(between(resting, localKey, work), greeting, gesture);
      const { elbow, wrist } = armJoints(shoulder, goal, side);
      drawPart("sleeve", combine(root, limb(shoulder, elbow)));
      drawPart("forearm", combine(root, limb(elbow, wrist)));
      const hand = rotation(side * .10, mix(mix(1.13, 1.57, work), -.10, gesture), wrist);
      if (gesture) {
        const tilt = sway * 5 * gesture;
        const [x, y] = hand.axes;
        hand.axes[0] = add(times(x, Math.cos(tilt)), times(y, Math.sin(tilt)));
        hand.axes[1] = add(times(y, Math.cos(tilt)), times(x, -Math.sin(tilt)));
      }
      drawPart(side < 0 ? "leftHand" : "rightHand", combine(root, hand));
    }

    return add(worldHead.at, applyAxes(worldHead.axes, [0, 2.02, .10]));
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
    const forward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const right = unit(cross([0, 1, 0], forward));
    const up = cross(forward, right);
    const zoom = Math.min(width, height) * (portrait ? 1.27 : .26);
    const center = portrait ? [-.18, 1.92, .09] : [0, 1.58, 0];
    const clock = action ? action.time : elapsed;
    const cycle = elapsed % 13;
    const idle = {
      work: portrait ? 0 : smooth((cycle - 4.4) / .85) * smooth((10.9 - cycle) / .85),
      wave: smooth((cycle - .70) / .45) * smooth((2.8 - cycle) / .55),
    };
    if (action) {
      const enter = action.still ? 1 : smooth(action.time / .55);
      const exit = action.still ? 1 : smooth((action.duration - action.time) / .55);
      pose = {
        work: mix(idle.work, mix(action.from.work, Number(action.kind === "type"), enter), exit),
        wave: mix(idle.wave, mix(action.from.wave, Number(action.kind === "wave"), enter), exit),
      };
    } else {
      pose = idle;
    }
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3fv(uniforms.right, right);
    gl.uniform3fv(uniforms.up, up);
    gl.uniform3fv(uniforms.forward, forward);
    gl.uniform3fv(uniforms.cameraCenter, center);
    gl.uniform2f(uniforms.viewportScale, zoom / width, zoom / height);
    drawPart("room");
    drawPart("lamp", identity, .91 + .09 * Math.cos(elapsed * 1.25));
    if (pose.work > .75) drawPart("typingFeedback", identity, .60 + .40 * Math.sin(clock * 16) ** 2);
    const head = renderAvatar(clock, pose.work, pose.wave);

    function project(point, radius) {
      const relative = subtract(point, center);
      return {
        x: (width + dot(relative, right) * zoom) / (2 * ratio),
        y: (height - dot(relative, up) * zoom) / (2 * ratio),
        radius: Math.max(19, zoom * radius / (2 * ratio)),
      };
    }
    projected = { wave: project(head, .405), type: project(centerKeyboard, .29) };
  }

  function scheduleFrame() {
    if ((playing || (action && !action.still)) && inView && !document.hidden) {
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
      if (playing && !action) elapsed += seconds;
      if (action) {
        action.time += seconds;
        if (action.time >= action.duration) finish();
      }
      lastFrame = now;
      draw();
    }
    scheduleFrame();
  }

  function finish() {
    action = null;
    canvas.dispatchEvent(new CustomEvent("studioaction", { detail: "" }));
  }

  function setPlaying(active) {
    playing = active;
    if (!active && action && !action.still) {
      finish();
      draw();
    }
    scheduleFrame();
  }

  function act(kind) {
    action = {
      kind,
      time: motionAllowed ? 0 : 1.5,
      still: !motionAllowed,
      duration: kind === "wave" ? 2.8 : 5,
      from: pose,
    };
    canvas.dispatchEvent(new CustomEvent("studioaction", { detail: kind }));
    draw();
    scheduleFrame();
  }

  function setPortrait(active) {
    portrait = active;
    yaw = active ? .40 : defaultYaw;
    pitch = active ? .14 : defaultPitch;
    if (active && action?.kind === "type") finish();
    draw();
    scheduleFrame();
  }

  function rotate(dx, dy) {
    yaw += dx;
    pitch = clamp(pitch + dy, .06, .95);
    draw();
  }

  function targetAt(event) {
    if (!projected) return "";
    const bounds = canvas.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    return Object.keys(projected).find(kind => {
      const point = projected[kind];
      return Math.hypot(x - point.x, y - point.y) < point.radius;
    }) || "";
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
    canvas.classList.toggle("studio-hot", Boolean(targetAt(event)));
    if (!playing || !motionAllowed || event.pointerType !== "mouse") return;
    hasVisitor = true;
    const bounds = canvas.getBoundingClientRect();
    lookX = clamp((event.clientX - bounds.left) / bounds.width * 2 - 1, -1, 1);
    lookY = clamp((event.clientY - bounds.top) / bounds.height * 2 - 1, -1, 1);
  });
  canvas.addEventListener("pointerleave", () => {
    hasVisitor = false;
    lookX = 0;
    lookY = 0;
    canvas.classList.remove("studio-hot");
  });
  canvas.addEventListener("pointerup", event => {
    if (drag?.id !== event.pointerId || drag.distance > 6) return;
    const target = targetAt(event);
    if (target) act(target);
  });
  canvas.addEventListener("lostpointercapture", () => { drag = null; });
  canvas.addEventListener("keydown", event => {
    const movement = { ArrowLeft: [-.14, 0], ArrowRight: [.14, 0], ArrowUp: [0, .13], ArrowDown: [0, -.13] };
    if (!(event.key in movement)) return;
    event.preventDefault();
    rotate(...movement[event.key]);
  });
  return {
    draw, setPlaying, setPortrait, act,
    setReducedMotion(reduce) {
      motionAllowed = !reduce;
      hasVisitor = false;
      attention = 0;
      lookX = 0;
      lookY = 0;
    },
  };
};
