/* 3D envelope (Three.js) and its opening timeline (GSAP).
   All textures are painted on canvases, so it also works from a local folder. */
window.Envelope = (function () {
  const W = 4, H = 2.64;                     // envelope size in world units
  let cfg, renderer, scene, camera, root, env, flapPivot, seal, card, shadow, sparks;
  let canvas, stage, running = false, visible = true, busy = false, home = { x: 0, y: 0, s: 1 };
  const pointer = { x: 0, y: 0 };
  let mirror;

  function paint(w, h, fn) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    fn(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    return t;
  }
  // fibrous paper
  function paperTexture(base, light, dark) {
    const t = paint(1024, 1024, (x, w, h) => {
      x.fillStyle = base; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 26000; i++) {
        x.strokeStyle = Math.random() > .5 ? light : dark;
        x.lineWidth = Math.random() * 1.6;
        const px = Math.random() * w, py = Math.random() * h, a = Math.random() * 7, l = 2 + Math.random() * 7;
        x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(.3, .3);
    return t;
  }
  function paper(tex) {
    return new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: .012, roughness: .82, metalness: .05 });
  }
  function polygon(points) {
    const s = new THREE.Shape();
    points.forEach(([px, py], i) => (i ? s.lineTo(px, py) : s.moveTo(px, py)));
    return new THREE.ShapeGeometry(s);
  }
  const goldMat = () => new THREE.MeshStandardMaterial({ color: 0xd9ae72, roughness: .34, metalness: .72, emissive: 0x3a2408 });
  function edge(points, z, radius, mat) {
    const path = new THREE.CurvePath();
    for (let i = 0; i < points.length - 1; i++)
      path.add(new THREE.LineCurve3(new THREE.Vector3(...points[i], z), new THREE.Vector3(...points[i + 1], z)));
    return new THREE.Mesh(new THREE.TubeGeometry(path, 240, radius, 6, false), mat);
  }

  // soft drop shadow along the V-shaped edges of a fold
  function softShadow(pts, z, spread) {
    const g = new THREE.Group();
    for (let i = 1; i <= 5; i++) {
      const m = new THREE.Mesh(polygon(pts), new THREE.MeshBasicMaterial({ color: 0x0c0004, transparent: true, opacity: .085, depthWrite: false }));
      m.scale.set(1 + (spread * i) / 14, 1 + (spread * i) / 3.5, 1);
      m.position.set(0, pts[1][1] > 0 ? -.02 : 0, z + i * .0005);
      g.add(m);
    }
    return g;
  }

  function cardTexture() {
    return paint(1500, 1000, (x, w, h) => {
      x.fillStyle = "#FFF2E5"; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        x.fillStyle = Math.random() > .5 ? "rgba(150,100,60,.07)" : "rgba(255,255,255,.35)";
        x.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
      x.strokeStyle = "#b98a4e";
      x.lineWidth = 6; x.strokeRect(34, 34, w - 68, h - 68);
      x.lineWidth = 2; x.strokeRect(52, 52, w - 104, h - 104);
      [[52, 52, 1, 1], [w - 52, 52, -1, 1], [52, h - 52, 1, -1], [w - 52, h - 52, -1, -1]].forEach(([px, py, sx, sy]) => {
        x.save(); x.translate(px, py); x.scale(sx, sy);
        for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(0, 0, 48 + k * 22, 0, Math.PI / 2); x.stroke(); }
        x.restore();
      });
      x.textAlign = "center"; x.fillStyle = "#3B0718";
      const line = (text, y, font, color) => {
        x.fillStyle = color || "#3B0718"; x.font = font;
        x.fillText(text, w / 2, y, w - 220);
      };
      line("Together with their families", 210, "italic 56px 'Cormorant Garamond', serif");
      line(`${cfg.couple.bride} & ${cfg.couple.groom}`, 465, "190px 'Great Vibes', cursive");
      line("invite you to celebrate their wedding", 585, "italic 54px 'Cormorant Garamond', serif");
      line("♥", 670, "40px serif", "#b98a4e");
      line(cfg.dateLabel, 765, "600 62px 'Cormorant Garamond', serif");
      line(`${cfg.ceremony.time}  ·  ${cfg.ceremony.place}`, 850, "46px 'Cormorant Garamond', serif");
    });
  }

  function buildSeal() {
    const group = new THREE.Group();
    const shape = new THREE.Shape();
    for (let i = 0; i <= 120; i++) {
      const a = (i / 120) * Math.PI * 2;
      const r = .43 + Math.sin(a * 5 + 1) * .014 + Math.sin(a * 9) * .012 + Math.sin(a * 2) * .012;
      shape[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    const wax = new THREE.MeshStandardMaterial({ color: 0xd8a56c, roughness: .36, metalness: .55, emissive: 0x2a1606 });
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .05, bevelEnabled: true, bevelSize: .035, bevelThickness: .045, bevelSegments: 5 }), wax);
    const [a, b] = cfg.couple.initials;
    const stamp = (bump) => paint(512, 512, (x) => {
      x.fillStyle = bump ? "#777" : "#d9a86e"; x.fillRect(0, 0, 512, 512);
      x.textAlign = "center"; x.textBaseline = "middle";
      x.strokeStyle = bump ? "#fff" : "#f4d5a2"; x.lineWidth = 14;
      x.beginPath(); x.arc(256, 256, 214, 0, 7); x.stroke();
      x.lineWidth = 4; x.beginPath(); x.arc(256, 256, 190, 0, 7); x.stroke();
      x.font = "200px 'Great Vibes', cursive";
      const text = `${a}&${b}`;
      if (!bump) { x.fillStyle = "#6e4118"; x.fillText(text, 260, 276, 340); }
      x.fillStyle = bump ? "#fff" : "#f7dcae"; x.fillText(text, 254, 268, 340);
    });
    const bumpTex = stamp(true); bumpTex.encoding = THREE.LinearEncoding;
    const face = new THREE.Mesh(new THREE.CircleGeometry(.345, 64), new THREE.MeshStandardMaterial({
      map: stamp(false), bumpMap: bumpTex, bumpScale: .03, roughness: .38, metalness: .5, emissive: 0x1e1004 }));
    face.position.z = .1;
    group.add(body, face);
    group.traverse((o) => { if (o.material) o.material.transparent = true; });
    return group;
  }

  function build() {
    const outer = paperTexture("#5c0a23", "rgba(190,80,105,.20)", "rgba(25,0,8,.28)");
    const inner = paperTexture("#4c0a1f", "rgba(232,197,138,.14)", "rgba(10,0,3,.3)");
    const gold = goldMat();
    env = new THREE.Group();

    const l = -W / 2, r = W / 2, t = H / 2, b = -H / 2;
    const back = new THREE.Mesh(polygon([[l, b], [r, b], [r, t], [l, t]]), paper(inner));
    back.position.z = -.02;

    const sideMat = paper(outer), bottomMat = paper(outer);
    bottomMat.color.set(0xd9c8cd);
    const rightMat = paper(outer); rightMat.color.set(0xcbb8be);
    const left = new THREE.Mesh(polygon([[l, b], [.04, -.1], [l, t]]), sideMat);
    const right = new THREE.Mesh(polygon([[r, b], [r, t], [-.04, -.1]]), rightMat);
    const bottom = new THREE.Mesh(polygon([[l, b], [r, b], [0, .14]]), bottomMat);
    left.position.z = right.position.z = .05; bottom.position.z = .065;
    env.add(softShadow([[l, b], [0, .14], [r, b]], .06, .06));
    env.add(back, left, right, bottom);
    env.add(edge([[l, b], [r, b], [r, t]], .06, .011, gold), edge([[r, t], [l, t], [l, b]], -.01, .011, gold));
    env.add(edge([[l, b], [0, .14], [r, b]], .072, .008, gold));

    // top flap, hinged along the top edge
    flapPivot = new THREE.Group();
    flapPivot.position.set(0, t, .09);
    const d = 1.68, pts = [[l, 0], [-.16, -d + .08], [0, -d], [.16, -d + .08], [r, 0]];
    const flapOuter = paper(outer); flapOuter.color.set(0xfff4f4);
    const front = new THREE.Mesh(polygon(pts), flapOuter);
    const liningMat = paper(inner); liningMat.side = THREE.BackSide; liningMat.color.set(0xffe2d0);
    const lining = new THREE.Mesh(polygon(pts), liningMat);
    lining.position.z = -.004;
    const flapShade = softShadow(pts, -.014, .11);
    flapPivot.add(flapShade, front, lining, edge(pts, .004, .014, gold));
    flapPivot.userData.shade = flapShade;
    env.add(flapPivot);

    seal = buildSeal();
    seal.position.set(0, t - d + .2, .12);
    env.add(seal);

    card = new THREE.Mesh(new THREE.PlaneGeometry(3.66, 2.44),
      new THREE.MeshBasicMaterial({ map: cardTexture(), toneMapped: false }));
    card.position.set(0, -.06, .02);
    env.add(card);

    env.traverse((o) => { if (o.isMesh && o !== card && !o.material.isMeshBasicMaterial) { o.castShadow = true; o.receiveShadow = true; } });

    // faint reflection on the polished surface below
    mirror = env.clone(true);
    mirror.traverse((o) => {
      if (!o.isMesh) return;
      if (o.geometry.type === "PlaneGeometry") { o.visible = false; return; }   // the hidden card
      o.material = o.material.clone(); o.material.transparent = true;
      o.material.opacity *= .08; o.material.depthWrite = false; o.castShadow = o.receiveShadow = false;
    });
    mirror.scale.y = -1; mirror.position.y = -H - .16;

    shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.6, .7), new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false, map: paint(256, 256, (x) => {
        const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
        g.addColorStop(0, "rgba(8,0,3,.85)"); g.addColorStop(1, "rgba(8,0,3,0)");
        x.fillStyle = g; x.fillRect(0, 0, 256, 256);
      }) }));
    shadow.position.set(0, b - .12, -.1);

    // gold burst when the seal breaks
    const n = 140, pos = new Float32Array(n * 3), dir = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 7, v = .3 + Math.random() * 1.4;
      dir.push([Math.cos(a) * v, Math.sin(a) * v, Math.random() * .8]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    sparks = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffdca0, size: .045, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    sparks.userData = { dir, t: 0 };
    sparks.position.copy(seal.position);
    env.add(sparks);

    root = new THREE.Group();
    root.add(env, shadow, mirror);
    scene.add(root);
  }

  function visibleHeightAt(z) { return 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.position.z - z); }

  // keep the envelope inside the #envelopeStage box at any screen size
  function layout() {
    const host = canvas.parentElement.getBoundingClientRect();
    const box = stage.getBoundingClientRect();
    renderer.setSize(host.width, host.height, false);
    camera.aspect = host.width / host.height;
    camera.updateProjectionMatrix();
    const perPx = visibleHeightAt(0) / host.height;
    home.x = (box.left - host.left + box.width / 2 - host.width / 2) * perPx;
    home.y = -(box.top - host.top + box.height * .46 - host.height / 2) * perPx;
    const fill = host.width < host.height ? .9 : .82;
    home.s = Math.min((box.width * fill * perPx) / W, (box.height * .7 * perPx) / H);
    if (!busy) { root.position.set(home.x, home.y, 0); root.scale.setScalar(home.s); }
  }

  function render(time) {
    if (!running) return;
    requestAnimationFrame(render);
    if (!visible) return;
    if (!busy) {
      env.rotation.y += (.2 + pointer.x * .14 - env.rotation.y) * .05;
      env.rotation.x += (-.04 + pointer.y * .07 - env.rotation.x) * .05;
      env.position.y = Math.sin(time / 1300) * .035;
    }
    flapPivot.userData.shade.visible = flapPivot.rotation.x > -.25;
    mirror.rotation.set(-env.rotation.x, env.rotation.y, 0);
    const s = sparks.userData;
    if (s.t > 0 && s.t < 1) {
      const p = sparks.geometry.attributes.position;
      s.dir.forEach((v, i) => p.setXYZ(i, v[0] * s.t, v[1] * s.t - s.t * s.t * .5, v[2] * s.t));
      p.needsUpdate = true;
      sparks.material.opacity = 1 - s.t;
    } else sparks.material.opacity = 0;
    renderer.render(scene, camera);
  }

  async function init(config) {
    cfg = config;
    canvas = document.getElementById("envelopeCanvas");
    stage = document.getElementById("envelopeStage");
    if (!window.THREE || !window.gsap) return false;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch (e) { return false; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // wait for the script font so the seal and card use it
    try {
      await Promise.race([
        Promise.all(["190px 'Great Vibes'", "56px 'Cormorant Garamond'", "italic 56px 'Cormorant Garamond'", "600 62px 'Cormorant Garamond'"]
          .map((f) => document.fonts.load(f))),
        new Promise((r) => setTimeout(r, 2500))
      ]);
    } catch (e) { /* fall back to system fonts */ }

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(32, 1, .1, 60);
    camera.position.z = 10;
    scene.add(new THREE.HemisphereLight(0xfff0e4, 0x2a0410, .5));
    const key = new THREE.DirectionalLight(0xffdcb8, .8);
    key.position.set(3, 4, 5); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0005; key.shadow.radius = 5;
    Object.assign(key.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6 });
    const rim = new THREE.PointLight(0xff9d8a, .55, 14); rim.position.set(-4, 2, 2);
    const glint = new THREE.PointLight(0xffe2b0, .45, 10); glint.position.set(1, -1, 2.5);
    scene.add(key, rim, glint);

    build();
    layout();
    new ResizeObserver(layout).observe(canvas.parentElement);
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);
    addEventListener("pointermove", (e) => {
      pointer.x = e.clientX / innerWidth - .5; pointer.y = e.clientY / innerHeight - .5;
    }, { passive: true });
    running = true;
    requestAnimationFrame(render);
    return true;
  }

  // 1 seal breaks, 2 flap opens, 3 card rises, 4 card comes to the camera, 5 hand over
  function open(onDone) {
    busy = true;
    const roses = stage.querySelectorAll(".env-rose");
    const copy = document.querySelector(".hero-copy");
    const veil = document.getElementById("veil");
    const s = home.s;
    // final card size: fits 88% of the width or 74% of the height
    const z = 2.2, vh = visibleHeightAt(z), vw = vh * camera.aspect;
    const cardScale = Math.min((vw * .88) / 3.66, (vh * .74) / 2.44);
    const tl = gsap.timeline({ onComplete: onDone });

    tl.set(mirror, { visible: false }, .2)
      .to(env.rotation, { x: 0, y: 0, duration: .7, ease: "power2.out" }, 0)
      .to(env.position, { y: 0, duration: .7 }, 0)
      .to(seal.scale, { x: 1.18, y: 1.18, duration: .3, ease: "power2.out" }, .1)
      .to(seal.scale, { x: .2, y: .2, z: .2, duration: .55, ease: "back.in(2)" }, .4)
      .to(seal.rotation, { z: 1.2, duration: .55 }, .4)
      .to(seal.children.map((c) => c.material), { opacity: 0, duration: .35 }, .6)
      .fromTo(sparks.userData, { t: 0 }, { t: 1, duration: 1.3, ease: "power2.out" }, .55)
      .set(seal, { visible: false }, .96)
      .to(flapPivot.rotation, { x: -Math.PI * .985, duration: 1.25, ease: "power2.inOut" }, 1)
      .to(flapPivot.position, { z: -.16, duration: .35 }, 1.9)
      // make room so the open envelope and rising card stay on screen
      .to(root.position, { y: Math.min(home.y - .75 * s, visibleHeightAt(0) / 2 - 3.6 * s), duration: 1.2, ease: "power2.inOut" }, 1.3)
      .to(card.position, { y: 2.2, duration: 1.3, ease: "power2.inOut" }, 2.15)
      .to(roses, { autoAlpha: 0, y: 40, duration: .9 }, 2.6)
      .to(copy, { autoAlpha: 0, duration: .6 }, 2.6)
      .add(() => scene.attach(card), 3.45)
      .add(() => {
        canvas.style.zIndex = 5;
        gsap.to(card.position, { x: 0, y: 0, z, duration: 1.7, ease: "power3.inOut" });
        gsap.to(card.rotation, { x: 0, y: 0, z: 0, duration: 1.7, ease: "power3.inOut" });
        gsap.to(card.scale, { x: cardScale, y: cardScale, duration: 1.7, ease: "power3.inOut" });
      }, 3.46)
      .to(root.position, { y: home.y - 7, duration: 1.3, ease: "power2.in" }, 3.55)
      .to(veil, { opacity: 1, duration: .8, ease: "power1.in" }, 6.4);
    return tl;
  }

  // put everything back so the invitation can be opened again
  function reset() {
    if (!env) return;
    gsap.killTweensOf([card.position, card.rotation, card.scale]);
    env.add(card);
    card.position.set(0, -.06, .02); card.rotation.set(0, 0, 0); card.scale.set(1, 1, 1);
    flapPivot.rotation.x = 0; flapPivot.position.z = .09;
    mirror.visible = true;
    seal.visible = true; seal.scale.set(1, 1, 1); seal.rotation.z = 0;
    seal.children.forEach((c) => (c.material.opacity = 1));
    sparks.userData.t = 0;
    canvas.style.zIndex = "";
    gsap.set(stage.querySelectorAll(".env-rose"), { clearProps: "opacity,visibility,translate,rotate,scale,transform" });
    gsap.set([document.querySelector(".hero-copy")], { clearProps: "opacity,visibility" });
    document.getElementById("veil").style.opacity = 0;
    busy = false;
    layout();
  }

  return { init, open, reset };
})();
