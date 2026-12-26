/* Opening scene: glitter cover -> velvet curtains -> first dance on a ring of light.
   Glitter is 2D canvas, curtains and gold dust are Three.js, the dance is a video
   (or a built-in 3D couple when no video is set), the sequence is GSAP. */
window.Hero = (function () {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cfg, hero, canvas, renderer, scene, camera, set, couple, pair, skirt, ring, halo, dust, beams = [], curtains = [], valance, sprinkle, film;
  let visible = true, opened = false;
  const state = { open: 0 };

  /* ---------------- helpers ---------------- */
  function paint(w, h, fn) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    fn(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    return t;
  }
  const radial = (stops) => paint(256, 256, (x) => {
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  });
  const glow = (opts) => new THREE.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }, opts));
  const std = (color, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .65, metalness: .05, side: THREE.DoubleSide }, extra));
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  function tube(parent, points, radius, mat) {
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => v(...p))), 24, radius, 8, false), mat);
    parent.add(m); return m;
  }
  function ball(parent, r, pos, mat, scale) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), mat);
    m.position.set(...pos); if (scale) m.scale.set(...scale);
    parent.add(m); return m;
  }
  // body of revolution from [radius, height] pairs, optionally pleated
  function lathe(profile, mat, pleats = 0, depth = 0) {
    const curve = new THREE.SplineCurve(profile.map((p) => new THREE.Vector2(...p)));
    const geo = new THREE.LatheGeometry(curve.getPoints(48), 96);
    if (pleats) {
      const p = geo.attributes.position, top = profile[profile.length - 1][1];
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
        const low = Math.pow(1 - Math.min(1, y / top), 1.3);
        const k = 1 + low * depth * (Math.sin(a * pleats) + .45 * Math.sin(a * pleats * 2.3 + 1.7));
        p.setX(i, x * k); p.setZ(i, z * k);
      }
      geo.computeVertexNormals();
    }
    return new THREE.Mesh(geo, mat);
  }

  /* ---------------- the couple (about 2.1 units tall) ---------------- */
  function buildCouple() {
    const gown = std(0xefd6c2, { emissive: 0x2e130b, roughness: .5 });
    const veilMat = std(0xfff6ee, { emissive: 0x6a3a28, transparent: true, opacity: .34, depthWrite: false });
    const skin = std(0xd79a78, { emissive: 0x2c1008 });
    const hairB = std(0x3a1a0e, { roughness: .5 }), hairG = std(0x140b09, { roughness: .45 });
    const suit = std(0x1b1014, { roughness: .42, metalness: .15 });
    const shirt = std(0xf6e8dc, { emissive: 0x2a1a12 });

    // bride
    const bride = new THREE.Group();
    skirt = lathe([[.74, .0], [.66, .12], [.5, .34], [.34, .62], [.2, .9], [.13, 1.14]], gown, 17, .12);
    const bodice = lathe([[.13, 1.13], [.12, 1.2], [.16, 1.36], [.165, 1.44], [.1, 1.47]], gown);
    bodice.scale.z = .75;
    // keep the front of the gown close so the groom can step in; let the train fall behind
    const sp = skirt.geometry.attributes.position;
    for (let i = 0; i < sp.count; i++) { const z = sp.getZ(i); sp.setZ(i, z > 0 ? z * .4 : z * 1.12); }
    skirt.geometry.computeVertexNormals();
    bride.add(skirt, bodice);
    ball(bride, .17, [0, 1.46, 0], skin, [1, .42, .66]);                 // shoulders
    tube(bride, [[0, 1.47, 0], [0, 1.6, -.01]], .042, skin);             // neck
    ball(bride, .105, [0, 1.68, -.01], skin, [.92, 1.08, 1]);            // head
    ball(bride, .118, [0, 1.71, -.035], hairB, [1, .98, 1]);
    ball(bride, .072, [0, 1.69, -.14], hairB);                           // chignon
    ball(bride, .022, [.06, 1.74, -.15], std(0xfff1d0, { emissive: 0x8a6a30, metalness: .8 }));
    const veil = lathe([[.46, .55], [.36, .9], [.24, 1.3], [.13, 1.68], [.02, 1.82]], veilMat, 9, .06);
    veil.geometry.dispose();
    veil.geometry = new THREE.LatheGeometry([[.5, .5], [.36, .95], [.22, 1.4], [.13, 1.7], [.02, 1.815]].map((p) => new THREE.Vector2(...p)), 40, Math.PI * .6, Math.PI * .8);
    bride.add(veil);
    bride.position.z = -.16;                                             // faces +z, toward the groom

    // groom
    const groom = new THREE.Group();
    [-.085, .085].forEach((x) => {
      tube(groom, [[x, .03, 0], [x * .95, .5, 0], [x * .8, .98, 0]], .062, suit);
      ball(groom, .065, [x, .035, -.03], suit, [.9, .55, 1.6]);
    });
    const jacket = lathe([[.17, .88], [.145, 1.08], [.17, 1.3], [.225, 1.5], [.19, 1.57], [.06, 1.61]], suit);
    jacket.scale.z = .62; groom.add(jacket);
    ball(groom, .055, [0, 1.52, -.115], shirt, [.6, 1.5, .4]);
    tube(groom, [[0, 1.58, 0], [0, 1.69, .0]], .052, skin);
    ball(groom, .11, [0, 1.79, 0], skin, [.94, 1.1, 1]);
    ball(groom, .117, [0, 1.83, .022], hairG, [1, .9, 1.02]);
    groom.position.z = .19;

    // the hold: raised hands clasped, his hand at her back, hers on his shoulder
    pair = new THREE.Group();
    pair.add(bride, groom);
    tube(pair, [[.2, 1.52, .17], [.4, 1.36, .1], [.43, 1.62, .0]], .05, suit);
    tube(pair, [[.15, 1.45, -.16], [.35, 1.4, -.12], [.43, 1.61, -.01]], .03, skin);
    ball(pair, .042, [.435, 1.64, -.005], skin);
    tube(pair, [[-.2, 1.5, .17], [-.34, 1.24, .02], [-.11, 1.24, -.22]], .05, suit);
    ball(pair, .036, [-.09, 1.24, -.23], skin);
    tube(pair, [[-.14, 1.45, -.16], [-.3, 1.34, -.04], [-.16, 1.52, .15]], .03, skin);
    couple = new THREE.Group();
    couple.add(pair);
    return couple;
  }

  /* ---------------- stage, ring of light, beams, gold dust ---------------- */
  function buildSet() {
    set = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.5, .16, 96), std(0x5a1a20, { roughness: .28, metalness: .55, emissive: 0x2a0806 }));
    disc.position.y = -.09;
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.44, 96), glow({ map: radial([[0, "rgba(255,190,140,.75)"], [.45, "rgba(255,130,90,.28)"], [1, "rgba(255,90,60,0)"]]) }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = .002;

    ring = new THREE.Group();
    const hoop = (r, t, color, opacity, y) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 160), glow({ color, opacity }));
      m.rotation.x = Math.PI / 2; m.position.y = y; ring.add(m); return m;
    };
    hoop(1.12, .014, 0xfff0cc, 1, .025);
    hoop(1.12, .04, 0xffb46a, .42, .025);
    hoop(1.12, .1, 0xff7a3c, .13, .025);
    hoop(1.45, .008, 0xe8c58a, .8, -.005);
    hoop(1.5, .006, 0xe8c58a, .5, -.16);
    // soft wall of light rising from the ring
    const mist = paint(8, 256, (x) => {
      const g = x.createLinearGradient(0, 256, 0, 0);
      g.addColorStop(0, "rgba(255,170,100,.5)"); g.addColorStop(1, "rgba(255,120,80,0)");
      x.fillStyle = g; x.fillRect(0, 0, 8, 256);
    });
    halo = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, .42, 96, 1, true), glow({ map: mist, side: THREE.DoubleSide, opacity: .65 }));
    halo.position.y = .23;
    ring.add(halo);

    // light travelling around the ring
    const spark = radial([[0, "rgba(255,250,230,1)"], [.3, "rgba(255,200,120,.5)"], [1, "rgba(255,160,80,0)"]]);
    ring.userData.comets = [0, Math.PI].map((phase) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, blending: THREE.AdditiveBlending, depthWrite: false }));
      s.scale.set(.34, .34, 1); s.userData.phase = phase; ring.add(s); return s;
    });

    const n = 260, pos = new Float32Array(n * 3), seed = [];
    for (let i = 0; i < n; i++) seed.push([Math.random() * 6.283, .15 + Math.random() * 1.35, Math.random() * 3, .05 + Math.random() * .16]);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    dust = new THREE.Points(g, new THREE.PointsMaterial({ map: spark, color: 0xffd69a, size: .07, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    dust.userData.seed = seed;

    set.add(disc, pool, ring, dust);
    set.add(buildCouple());
    scene.add(set);

    // two long shafts of light
    const shaft = paint(128, 512, (x) => {
      const g = x.createLinearGradient(0, 0, 128, 0);
      g.addColorStop(0, "rgba(255,190,140,0)"); g.addColorStop(.12, "rgba(255,210,160,.55)");
      g.addColorStop(.2, "rgba(255,170,120,.12)"); g.addColorStop(1, "rgba(255,150,100,0)");
      x.fillStyle = g; x.fillRect(0, 0, 128, 512);
      const f = x.createLinearGradient(0, 0, 0, 512);
      f.addColorStop(0, "#000"); f.addColorStop(.3, "rgba(0,0,0,0)"); f.addColorStop(.8, "rgba(0,0,0,0)"); f.addColorStop(1, "#000");
      x.globalCompositeOperation = "destination-out"; x.fillStyle = f; x.fillRect(0, 0, 128, 512);
    });
    beams = [-1, 1].map((side) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glow({ map: shaft, opacity: side < 0 ? .6 : .3 }));
      m.userData.side = side; scene.add(m); return m;
    });
  }

  /* ---------------- velvet curtains ---------------- */
  function buildCurtains() {
    const vertex = `
      uniform float open, width, height, side, time, tuck;
      varying float vU, vV, vSlope;
      void main() {
        float u = position.x + .5, w = position.y + .5;           // 0 = outer edge, 1 = inner edge
        float waist = exp(-pow((w - .36) / .2, 2.));              // tie-back
        float gather = open * min(tuck + .11 * waist - .05 * (1. - w), .96);
        float a = u * 40. + sin(u * 9.) * 1.6, amp = .09 + .09 * open;
        float fold = sin(a + sin(time * .7 + w * 3.) * .12) * amp + sin(a * 2.3 + w * 4.) * amp * .22;
        float x = side * (width * (1. - u * (1. - gather)) + .0);
        x += -side * open * sin(w * 3.14159) * u * .05;
        float y = (w - .5) * height + open * u * u * (1. - w) * .25;
        vU = u; vV = w;
        vSlope = cos(a) * (1. + open * 1.6) + cos(a * 2.3 + w * 4.) * .4;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(x, y, fold, 1.);
      }`;
    const fragment = `
      uniform float side, open;
      varying float vU, vV, vSlope;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        float s = vSlope * side;
        float lit = clamp(.5 + .42 * s, 0., 1.);
        vec3 col = mix(vec3(.022, .0, .007), vec3(.27, .008, .045), pow(lit, 2.1));
        col += vec3(.52, .05, .09) * pow(clamp(1. - abs(s - .8), 0., 1.), 5.) * .42;     // velvet sheen
        col += vec3(.16, .015, .03) * pow(clamp(1. - abs(s + .55), 0., 1.), 8.) * .5;     // bounce in the folds
        float nap = hash(floor(vec2(vU * 900., vV * 500.)));
        col *= .9 + .2 * nap;
        col *= .5 + .62 * smoothstep(0., .5, vV) - .62 * smoothstep(.6, 1., vV);
        col += vec3(.26, .07, .03) * pow(smoothstep(.72, 1., vU), 2.) * open * (1.15 - vV) * (.35 + lit);                      // glow from the stage
        col += (hash(gl_FragCoord.xy) - .5) * .022;
        float hem = smoothstep(.024, .019, vV) * smoothstep(.006, .009, vV);
        float fringe = step(vV, .006) * step(.5, fract(vU * 130.));
        col = mix(col, vec3(.91, .72, .45) * (.55 + .5 * lit), max(hem, fringe));
        if (vV < .006 && fringe < .5) discard;
        gl_FragColor = vec4(col, 1.);
      }`;
    curtains = [-1, 1].map((side) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 220, 60), new THREE.ShaderMaterial({
        vertexShader: vertex, fragmentShader: fragment, side: THREE.DoubleSide,
        uniforms: { open: { value: 0 }, tuck: { value: .8 }, width: { value: 1 }, height: { value: 1 }, side: { value: side }, time: { value: 0 } }
      }));
      m.position.z = 2.2; scene.add(m); return m;
    });
  }

  /* ---------------- draped valance with gold fringe ---------------- */
  function buildValance() {
    valance = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false,
      uniforms: { swags: { value: 5 }, ratio: { value: 8 }, time: { value: 0 } },
      vertexShader: "varying vec2 p; void main() { p = vec2(uv.x, 1. - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `
        uniform float swags, ratio, time;
        varying vec2 p;                                        // y runs downward from the top edge
        float hash(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          float f = fract(p.x * swags), sag = 4. * f * (1. - f);
          float edge = .40 + .34 * sag + .006 * sin(time * .8 + floor(p.x * swags) * 2.);
          float px = p.x * ratio;                              // same units as p.y
          float k = p.y / edge, a = k * 23. + sag * 2.;
          float lit = clamp(.5 + .5 * cos(a), 0., 1.);
          vec3 col = mix(vec3(.02, 0., .006), vec3(.27, .008, .045), pow(lit, 1.8));
          col += vec3(.5, .05, .09) * pow(lit, 9.) * .5 * (.3 + sag);
          col *= (.4 + .75 * sag) * (.3 + .8 * smoothstep(0., .7, k));
          col *= .92 + .16 * hash(gl_FragCoord.xy);
          float alpha = 1.;
          vec3 gold = vec3(.93, .72, .42);
          float below = p.y - edge;
          if (below > -.035 && below <= .012) {                // twisted cord
            float tw = .5 + .5 * sin((px + below) * 260.);
            float round_ = 1. - pow((below + .0115) / .0235, 2.);
            col = gold * (.28 + .75 * tw) * (.35 + .75 * round_) * (.6 + .5 * sag);
          } else if (below > .012) {                           // fringe
            float len = .115 + .01 * hash(vec2(floor(px * 95.), 3.));
            float th = fract(px * 95.);
            float strand = smoothstep(0., .25, th) * smoothstep(1., .7, th);
            col = gold * (.2 + .75 * strand) * (1. - .45 * smoothstep(0., len, below)) * (.55 + .5 * sag);
            alpha = below < len ? (.55 + .45 * strand) : 0.;
          }
          float shade = .62 * smoothstep(.30, 0., below - .1) * step(.1, below);
          if (alpha == 0.) { col = vec3(.03, 0., .01); alpha = shade; }
          // tassels where two swags meet
          float d = abs(f - .5) * -1. + .5; float tx = d / swags * ratio, ty = p.y - .40;
          float w = ty < .0 ? 0. : ty < .055 ? .026 : ty < .085 ? .013 : ty < .30 ? .020 + (ty - .085) * .07 : 0.;
          if (tx < w) {
            float r2 = sqrt(max(0., 1. - pow(tx / w, 2.)));
            float line = ty < .085 ? 1. : .62 + .38 * sin(tx * 700.);
            col = gold * (.22 + .85 * r2) * line; alpha = 1.;
          }
          gl_FragColor = vec4(col, alpha);
        }`
    }));
    valance.position.z = 2.6; valance.renderOrder = 5;
    scene.add(valance);
  }

  /* ---------------- gold dust and soft lights drifting in front of the film ---------------- */
  function buildSprinkle() {
    const spark = radial([[0, "rgba(255,248,226,1)"], [.22, "rgba(255,206,130,.6)"], [1, "rgba(255,160,80,0)"]]);
    const orb = radial([[0, "rgba(255,196,120,.5)"], [.7, "rgba(255,180,110,.42)"], [.86, "rgba(255,190,120,.6)"], [1, "rgba(255,170,100,0)"]]);
    sprinkle = [[90, .05, .85, spark, 1.2], [34, .1, .75, spark, 1.6], [9, .55, .1, orb, 1.9]].map(([n, size, opacity, map, z]) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const m = new THREE.Points(g, new THREE.PointsMaterial({ map, size, opacity, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
      m.userData = { z, opacity, seed: Array.from({ length: n }, () => [Math.random(), Math.random(), .006 + Math.random() * .018, Math.random() * 6.283]) };
      m.frustumCulled = false; m.renderOrder = 1; scene.add(m); return m;
    });
  }

  /* ---------------- layout & render loop ---------------- */
  const viewH = (z) => 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.position.z - z);

  function layout() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const H = viewH(0), W = H * camera.aspect;
    const s = Math.min((H * .37) / 2.1, (W * .86) / 3.05);
    if (valance) {
      const vw = viewH(2.6) * camera.aspect, vh = viewH(2.6) * (camera.aspect < .8 ? .15 : .165);
      valance.scale.set(vw * 1.01, vh, 1);
      valance.position.y = viewH(2.6) / 2 - vh / 2 + .01;
      valance.material.uniforms.ratio.value = vw / vh;
      valance.material.uniforms.swags.value = Math.max(3, Math.round(camera.aspect * 3.4) | 1);
    }
    if (film) film.pick();
    curtains.forEach((c) => (c.material.uniforms.tuck.value = camera.aspect < .8 ? .9 : .82));
    if (set) {
    set.scale.setScalar(s);
    set.position.set(0, -H * .5 + Math.max(H * .185, .74 * s), 0);
    set.rotation.x = .24;
    }
    curtains.forEach((c) => {
      const ch = viewH(2.2) * 1.05, cw = ch * camera.aspect / 1.05;
      c.material.uniforms.width.value = cw / 2 + .12;
      c.material.uniforms.height.value = ch;
    });
    beams.forEach((b) => {
      const side = b.userData.side;
      b.scale.set(Math.min(W, H) * .3, H * 1.25, 1);
      b.position.set(side * Math.min(W * .2, H * .28), -H * .08, -1.2);
      b.rotation.z = side < 0 ? .52 : .34;
    });
  }

  function animate(ms) {
    requestAnimationFrame(animate);
    if (!visible) return;
    const t = calm ? 0 : ms / 1000;
    curtains.forEach((c) => { c.material.uniforms.open.value = state.open; c.material.uniforms.time.value = t; });
    if (couple) {                        // a slow waltz: turn, rise and sway
      couple.rotation.y = 1.25 + t * .55;
      couple.position.y = Math.abs(Math.sin(t * 2.6)) * .025;
      pair.rotation.z = Math.sin(t * 1.3) * .035;
      pair.position.x = Math.sin(t * 1.3) * .05;
      const flare = 1 + Math.sin(t * 2.6) * .035;
      skirt.scale.set(flare, 1, flare);
      skirt.rotation.y = -Math.sin(t * 1.3) * .1;
    }
    valance.material.uniforms.time.value = t;
    if (sprinkle) {
      const H = viewH(1.2) * 1.1, W = H * camera.aspect;
      sprinkle.forEach((m) => {
        const p = m.geometry.attributes.position;
        m.userData.seed.forEach(([x, y, v, ph], i) => p.setXYZ(i,
          (x - .5) * W + Math.sin(t * .25 + ph) * .18, ((y + t * v) % 1 - .5) * H, m.userData.z));
        p.needsUpdate = true;
        m.material.opacity = m.userData.opacity * (.75 + .25 * Math.sin(t * .9 + m.userData.z * 5)) * state.open;
      });
    }
    if (!set) { renderer.render(scene, camera); return; }
    ring.userData.comets.forEach((s) => {
      const a = t * .9 + s.userData.phase;
      s.position.set(Math.cos(a) * 1.12, .03, Math.sin(a) * 1.12);
    });
    halo.material.opacity = .55 + Math.sin(t * 1.7) * .12;
    const p = dust.geometry.attributes.position;
    dust.userData.seed.forEach(([a, r, h, sp], i) => {
      p.setXYZ(i, Math.cos(a + t * sp) * r, (h + t * sp * .9) % 3, Math.sin(a + t * sp) * r);
    });
    p.needsUpdate = true;
    renderer.render(scene, camera);
  }

  function initStage() {
    canvas = document.getElementById("stageCanvas");
    if (!window.THREE) return false;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
    catch (e) { return false; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(30, 1, .1, 60);
    camera.position.z = 10;
    scene.add(new THREE.HemisphereLight(0xffd9c4, 0x1c0208, .36));
    const key = new THREE.DirectionalLight(0xffd2ae, .55); key.position.set(-3.5, 2.5, 2.5);
    const back = new THREE.DirectionalLight(0xff8a5a, .85); back.position.set(3, 2, -3);
    const foot = new THREE.PointLight(0xffa766, .55, 5); foot.position.set(0, -1.2, 1.4);
    scene.add(key, back, foot);
    if (cfg.hero.video) buildSprinkle(); else buildSet();
    buildCurtains();
    buildValance();
    layout();
    new ResizeObserver(layout).observe(hero);
    requestAnimationFrame(animate);
    return true;
  }

  /* ---------------- glitter cover ---------------- */
  const glitter = (function () {
    let el, ctx, w, h, base, flakes = [], burst = 0, origin = [0, 0], done = false, raf = 0;
    const COLORS = ["#fff3d6", "#f6d79a", "#e8c58a", "#ffb9a8", "#ff6b7d", "#ffffff"];
    const sprites = COLORS.map((c) => {
      const s = document.createElement("canvas"); s.width = s.height = 32;
      const x = s.getContext("2d");
      x.translate(16, 16); x.fillStyle = c; x.shadowColor = c; x.shadowBlur = 5;
      x.beginPath();
      for (let i = 0; i < 8; i++) { const r = i % 2 ? 2.2 : 10, a = i * Math.PI / 4; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      x.fill();
      return s;
    });
    function resize() {
      if (done || burst || (w === el.clientWidth && h === el.clientHeight)) return;   // the phone address bar also fires resize
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = el.clientWidth; h = el.clientHeight;
      el.width = w * dpr; el.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // packed layer of tiny grains, painted once
      base = document.createElement("canvas"); base.width = el.width; base.height = el.height;
      const x = base.getContext("2d"); x.scale(dpr, dpr);
      const g = x.createRadialGradient(w / 2, h * .42, 0, w / 2, h * .5, Math.max(w, h) * .75);
      g.addColorStop(0, "#6e0c28"); g.addColorStop(.5, "#3c0514"); g.addColorStop(1, "#120106");
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      const tones = ["#2a0410", "#9c1c3c", "#c2334f", "#6a0b25", "#d98a6a", "#f4d49a"];
      for (let i = 0; i < w * h / 14; i++) {
        const k = Math.random();
        x.fillStyle = tones[k > .985 ? 5 : k > .95 ? 4 : (Math.random() * 4) | 0];
        const s = .6 + Math.random() * 1.9, gx = Math.random() * w, gy = Math.random() * h;
        const far = Math.min(1, Math.hypot((gx - w / 2) / w, (gy - h * .45) / h) / .62);   // darker toward the edges
        x.globalAlpha = (.35 + Math.random() * .6) * (1 - .62 * far);
        x.fillRect(gx, gy, s, s);
      }
      flakes = Array.from({ length: Math.min(1500, Math.round(w * h / 620)) }, () => ({
        x: Math.random() * w, y: Math.random() * h, s: 2 + Math.pow(Math.random(), 3) * 17,
        p: Math.random() * 7, f: .7 + Math.random() * 2.6, c: (Math.random() * sprites.length) | 0, vx: 0, vy: 0
      }));
    }
    function frame(ms) {
      if (done) return;
      const t = ms / 1000;
      const k = burst ? Math.min(1, (ms - burst) / 1900) : 0;
      ctx.clearRect(0, 0, w, h);
      if (k < .75) {                                     // the packed layer clears from the tap outward
        ctx.save(); ctx.globalAlpha = 1 - k / .75;
        ctx.drawImage(base, 0, 0, w, h);
        if (k > 0) {
          const r = 30 + k * Math.hypot(w, h) * 1.4;
          ctx.globalCompositeOperation = "destination-out"; ctx.globalAlpha = 1;
          const g = ctx.createRadialGradient(origin[0], origin[1], r * .35, origin[0], origin[1], r);
          g.addColorStop(0, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        }
        ctx.restore();
      }
      flakes.forEach((q) => {
        if (burst) { q.x += q.vx; q.y += q.vy; q.vx *= .975; q.vy = q.vy * .975 + .09; }
        const twinkle = Math.pow(Math.abs(Math.sin(t * q.f + q.p)), 5);
        ctx.globalAlpha = (.22 + .78 * twinkle) * (1 - k);
        const s = q.s * (.75 + .5 * twinkle);
        ctx.drawImage(sprites[q.c], q.x - s / 2, q.y - s / 2, s, s);
      });
      if (k >= 1) { done = true; el.remove(); return; }
      raf = requestAnimationFrame(frame);
    }
    return {
      init(node) { el = node; ctx = el.getContext("2d"); resize(); addEventListener("resize", resize); frame(performance.now()); },
      blow(x, y) {
        origin = [x, y]; burst = performance.now();
        flakes.forEach((q) => {
          const dx = q.x - x, dy = q.y - y, d = Math.hypot(dx, dy) || 1, f = 3 + Math.random() * 13;
          q.vx = (dx / d) * f; q.vy = (dy / d) * f - 2;
        });
      }
    };
  })();

  /* ---------------- the first-dance film ---------------- */
  function buildFilm() {
    const el = document.getElementById("heroVideo"), h = cfg.hero;
    const phone = { src: h.videoPhone || h.video, poster: h.posterPhone || h.poster };
    const wide = { src: h.video, poster: h.poster };
    let now;
    film = {
      el,
      pick() {                                  // tall cut on phones, wide cut everywhere else
        const next = hero.clientWidth / hero.clientHeight < .72 ? phone : wide;
        if (now === next || (now && now.src === next.src)) return;
        now = next;
        if (next.poster) el.poster = next.poster;
        el.src = next.src;
        if (opened) film.play();
      },
      play() { if (!calm) el.play().catch(() => {}); }   // the poster stays if the browser blocks playback
    };
    el.hidden = false; hero.classList.add("has-video");
    film.pick();
    addEventListener("resize", film.pick);
    if (!calm && window.gsap && matchMedia("(hover: hover) and (pointer: fine)").matches) {   // gentle depth
      const x = gsap.quickTo(el, "xPercent", { duration: 1.6, ease: "power2.out" });
      const y = gsap.quickTo(el, "yPercent", { duration: 1.6, ease: "power2.out" });
      hero.addEventListener("pointermove", (e) => {
        x((.5 - e.clientX / innerWidth) * 1.6); y((.5 - e.clientY / innerHeight) * 1);
      }, { passive: true });
    }
  }

  /* ---------------- sequence ---------------- */
  function open(x, y) {
    if (opened) return;
    opened = true;
    if (film) film.play();
    const cover = document.getElementById("cover"), lines = hero.querySelectorAll(".invite > *");
    const finish = () => { hero.classList.add("opened"); document.body.classList.remove("sealed"); };
    if (calm || !window.gsap) {
      state.open = 1; cover.remove(); document.getElementById("glitter").remove(); finish();
      lines.forEach((l) => { l.style.opacity = 1; l.style.visibility = "visible"; });
      return;
    }
    glitter.blow(x, y);
    const tl = gsap.timeline({ onComplete: finish });
    if (film) tl.fromTo(film.el, { scale: 1.16 }, { scale: 1.03, duration: 6, ease: "power2.out" }, .9);
    tl.fromTo("#flare", { opacity: 0, scale: .4 }, { opacity: .9, scale: 1, duration: 1.5, ease: "power2.out" }, 1.1)
      .to("#flare", { opacity: 0, scale: 1.5, duration: 2.6, ease: "power1.inOut" }, 2.7)
      .to(cover, { autoAlpha: 0, scale: 1.04, duration: .6 }, 0)
      .set(cover, { display: "none" }, .6)
      .to(state, { open: 1, duration: 3.6, ease: "power2.inOut" }, .9)
      .fromTo(lines, { autoAlpha: 0, y: 18, filter: "blur(8px)" }, { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 1.2, stagger: .42, ease: "power2.out", clearProps: "filter,transform" }, 2.3);
  }

  // the loader leaves only after the glitter is on screen and the lettering has its fonts
  function liftLoader() {
    const loader = document.getElementById("loader");
    const fonts = ["60px 'Great Vibes'", "20px 'Cormorant Garamond'", "italic 20px 'Cormorant Garamond'"].map((f) => document.fonts.load(f));
    Promise.race([Promise.all(fonts), new Promise((ok) => setTimeout(ok, 3500))]).catch(() => {}).then(() => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        loader.classList.add("done");
        setTimeout(() => loader.remove(), 900);
      }));
    });
  }

  function init(config) {
    cfg = config;
    cfg.hero = cfg.hero || {};
    hero = document.getElementById("home");
    if (cfg.hero.video) buildFilm();
    if (!initStage()) hero.classList.add("no-webgl");
    glitter.init(document.getElementById("glitter"));
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (film && opened) visible ? film.play() : film.el.pause();
    }).observe(hero);
    const tap = (e) => {
      const r = hero.getBoundingClientRect();
      open(e.clientX ? e.clientX - r.left : r.width / 2, e.clientY ? e.clientY - r.top : r.height / 2);
    };
    document.getElementById("cover").addEventListener("click", tap);
    liftLoader();
  }

  return { init, open };
})();
