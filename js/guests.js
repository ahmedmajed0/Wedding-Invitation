/* Paints the dress-code guests. The picture keeps its own colors until a color in
   config.js is changed; then that gown alone is repainted, folds and shine included. */
window.Guests = (function () {
  const DIR = "assets/images/";
  const ORIGINAL = ["#621C26", "#E9C4B7", "#4E2F28"];          // gowns as drawn, left to right
  const load = (name) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = DIR + name; });

  async function paint(canvas, colors) {
    const wanted = ORIGINAL.map((_, i) => colors[i % colors.length]);
    const changed = [0, 1, 2].filter((i) => wanted[i].toUpperCase() !== ORIGINAL[i]);
    const [base, neutral, shine, ...masks] = await Promise.all([
      load("guests.webp"),
      ...(changed.length ? ["guests-neutral.webp", "guests-shine.webp", ...changed.map((i) => `guests-gown-${i + 1}.webp`)].map(load) : [])
    ]);
    const w = canvas.width = base.width, h = canvas.height = base.height, x = canvas.getContext("2d");
    x.drawImage(base, 0, 0);
    if (!changed.length) return;

    const layer = document.createElement("canvas"); layer.width = w; layer.height = h;
    const l = layer.getContext("2d");
    const throughMask = (mask, draw) => {                      // draw something, cut to the shape of one gown
      l.globalCompositeOperation = "source-over"; l.clearRect(0, 0, w, h); draw();
      l.globalCompositeOperation = "destination-in"; l.drawImage(mask, 0, 0);
      return layer;
    };
    changed.forEach((gown, i) => {
      const mask = masks[i];
      x.globalCompositeOperation = "source-atop"; x.drawImage(throughMask(mask, () => l.drawImage(neutral, 0, 0)), 0, 0);
      x.globalCompositeOperation = "multiply"; x.drawImage(throughMask(mask, () => { l.fillStyle = wanted[gown]; l.fillRect(0, 0, w, h); }), 0, 0);
      x.globalCompositeOperation = "screen"; x.drawImage(throughMask(mask, () => l.drawImage(shine, 0, 0)), 0, 0);
    });
    // trim the soft outline back to the picture's own edge
    x.globalCompositeOperation = "destination-in"; x.drawImage(base, 0, 0);
    x.globalCompositeOperation = "source-over";
  }
  return { paint };
})();
