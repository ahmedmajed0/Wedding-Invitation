/* Page behaviour: fills in config.js, navigation, opening scene,
   countdown, schedule, story, RSVP, map and scroll animations. */
(function () {
  const cfg = window.WEDDING;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- personal details ---------- */
  if (!cfg.dateLabel) {
    // written from the date part only, so every visitor sees the wedding's own calendar day
    const [y, m, d] = cfg.date.slice(0, 10).split("-").map(Number);
    cfg.dateLabel = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })
      .format(new Date(y, m - 1, d));
  }
  const [yy, mm, dd] = cfg.date.slice(0, 10).split("-");
  const values = { ...cfg, place: `${cfg.venue.name}, ${cfg.venue.city}`, numDate: `${dd} · ${mm} · ${yy}`, bride: cfg.couple.bride, groom: cfg.couple.groom, i1: cfg.couple.initials[0], i2: cfg.couple.initials[1] };
  $$("[data-bind]").forEach((el) => {
    const v = el.dataset.bind.split(".").reduce((o, k) => o && o[k], values);
    if (v !== undefined) el.textContent = v;
  });
  const names = `${cfg.couple.bride} & ${cfg.couple.groom}`;
  document.title = `Sealed With Love — ${names}`;
  $('meta[name="description"]').content = `You are invited to the wedding of ${names}, ${cfg.dateLabel}.`;

  /* ---------- navigation ---------- */
  const nav = $("#siteNav");
  const onScroll = () => nav.classList.toggle("scrolled", scrollY > 40);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  $$("#navMenu a").forEach((a) => a.addEventListener("click", () => {
    const menu = bootstrap.Collapse.getInstance($("#navMenu"));
    if (menu && innerWidth < 992) menu.hide();
  }));

  // removes a section that is switched off in config.js, with its menu link
  function hideSection(id) {
    $(`#${id}`).remove();
    $(`#navMenu a[href="#${id}"]`).parentElement.remove();
  }

  /* ---------- opening scene ---------- */
  Hero.init(cfg);

  /* ---------- countdown ---------- */
  const target = new Date(cfg.date).getTime();
  const boxes = Object.fromEntries($$("[data-count]").map((el) => [el.dataset.count, el]));
  function count() {
    const s = Math.max(0, Math.floor((target - Date.now()) / 1000));
    const v = { days: Math.floor(s / 86400), hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60 };
    for (const k in v) {
      const text = String(v[k]).padStart(2, "0"), el = boxes[k];
      if (el.textContent !== text) {
        el.textContent = text;
        el.classList.remove("tick"); void el.offsetWidth; el.classList.add("tick");
      }
    }
    if (s === 0) { $("#countdown .title").textContent = "Today We Say I Do"; clearInterval(timer); }
  }
  const timer = setInterval(count, 1000); count();

  /* ---------- schedule ---------- */
  const agenda = $("#agenda"), list = $("ol", agenda), rose = $(".agenda-rose", agenda);
  cfg.schedule.forEach((item) => {
    const li = document.createElement("li");
    li.innerHTML = '<span class="a-time"></span><span class="a-what"><b></b></span>';
    $(".a-time", li).textContent = item.time;
    $("b", li).replaceWith(item.title);
    if (item.note) { const n = document.createElement("small"); n.textContent = item.note; $(".a-what", li).append(n); }
    list.append(li);
  });
  const stops = $$("li", list);
  function dropPetals(y) {
    for (let i = 0; i < 6; i++) {
      const p = document.createElement("i"); p.className = "petal"; p.style.top = `${y}px`; agenda.append(p);
      const side = i % 2 ? 1 : -1;
      gsap.fromTo(p, { scale: .3 + Math.random() * .5, rotation: Math.random() * 360 }, {
        x: side * (30 + Math.random() * 80), y: 50 + Math.random() * 90, rotation: "+=260", opacity: 0,
        duration: 1.6 + Math.random(), ease: "power1.out", onComplete: () => p.remove()
      });
    }
  }
  let reached = -1;
  function moveRose(k) {                                   // k = 0 at the first event, 1 at the last
    const at = k * (stops.length - 1), n = Math.floor(at + .08);
    agenda.style.setProperty("--done", k);
    if (n === reached) return;
    if (n > reached && reached >= 0) dropPetals(stops[n].offsetTop + stops[n].offsetHeight / 2);
    reached = n;
    stops.forEach((li, i) => { li.classList.toggle("past", i <= n); li.classList.toggle("now", i === n); });
  }
  if (window.gsap && window.ScrollTrigger && !calm && stops.length > 1) {
    gsap.registerPlugin(ScrollTrigger);
    const travel = () => stops[stops.length - 1].offsetTop - stops[0].offsetTop;
    gsap.fromTo(rose, { y: 0, rotation: 0 }, {
      y: travel, rotation: 300, ease: "none",
      onUpdate() { moveRose(this.progress()); },
      scrollTrigger: { trigger: list, start: "top 58%", end: "bottom 62%", scrub: .7, invalidateOnRefresh: true }
    });
    moveRose(0);
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  } else {
    rose.hidden = true;
    stops.forEach((li) => li.classList.add("past"));
    agenda.style.setProperty("--done", 1);
  }

  /* ---------- love story ---------- */
  const timeline = $("#timeline");
  if (!cfg.story.show) hideSection("story");
  else {
    cfg.story.items.forEach((item) => {
      const li = document.createElement("li");
      li.innerHTML = '<div class="circle"><img loading="lazy" decoding="async"></div><h3></h3><span class="year"></span><div class="more"><p></p></div>';
      const img = $("img", li); img.src = item.image; img.alt = item.title;
      $("h3", li).textContent = item.title;
      $(".year", li).textContent = item.year;
      $(".more p", li).textContent = item.text;
      timeline.append(li);
    });
    $("#storyToggle").addEventListener("click", function () {
      const open = timeline.classList.toggle("open");
      this.setAttribute("aria-expanded", open);
      this.firstChild.textContent = open ? "Close Our Story " : "Read Our Story ";
    });
  }

  /* ---------- RSVP ---------- */
  const form = $("#rsvpForm"), success = $("#success"), guests = $("#guests");
  if (cfg.rsvp.phoneRequired) {
    $("#phone").required = true;
    $("#phoneLabel").textContent = "Mobile Number *";
  }
  const seal = $("#openRsvp"), rsvpBox = $("#rsvpModal"), rsvpModal = new bootstrap.Modal(rsvpBox);
  seal.addEventListener("click", () => {                   // press the seal, then unfold the card
    if (calm || !window.gsap) return rsvpModal.show();
    seal.classList.add("pressed");
    setTimeout(() => { seal.classList.remove("pressed"); rsvpModal.show(); }, 230);
  });
  rsvpBox.addEventListener("show.bs.modal", () => {
    if (calm || !window.gsap) return;
    gsap.fromTo($(".modal-content", rsvpBox), { autoAlpha: 0, scale: .55, rotationX: -50, y: 60 },
      { autoAlpha: 1, scale: 1, rotationX: 0, y: 0, duration: .8, ease: "back.out(1.25)", clearProps: "all" });
  });
  rsvpBox.addEventListener("hidden.bs.modal", () => {      // a sent reply starts fresh next time
    if (form.hidden) { success.hidden = true; form.hidden = false; }
    seal.focus({ preventScroll: true });
  });
  function fillGuests() {
    const no = form.elements.attend.value === "no";
    guests.innerHTML = no ? '<option value="0">0</option>' : '<option value="">Select</option>' +
      Array.from({ length: cfg.rsvp.maxGuests }, (_, i) => `<option>${i + 1}</option>`).join("");
    guests.disabled = no;
  }
  $$('[name="attend"]', form).forEach((r) => r.addEventListener("change", fillGuests)); fillGuests();
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    $$("input.form-control,textarea", form).forEach((el) => (el.value = el.value.trim()));
    form.classList.add("was-validated");
    if (!form.checkValidity()) return $("input:invalid,select:invalid", form).focus();
    const data = new FormData(form);
    if (data.get("_gotcha")) return;                       // spam bot
    if (guests.disabled) data.set("guests", "0");
    const button = $('button[type="submit"]', form), error = $(".form-error", form);
    button.disabled = true; error.hidden = true;
    try {
      if (cfg.rsvp.endpoint) {
        const res = await fetch(cfg.rsvp.endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error(res.status);
      }
      const first = String(data.get("name")).split(" ")[0];
      $("p", success).textContent = data.get("attend") === "yes"
        ? `${first}, your place is saved. We can’t wait to celebrate with you.`
        : `${first}, thank you for letting us know. You will be missed.`;
      if (!cfg.rsvp.endpoint) $("p", success).append(" (Preview mode: this reply was not sent.)");
      form.hidden = true; success.hidden = false;
      form.reset(); form.classList.remove("was-validated"); fillGuests();
    } catch (err) {
      error.textContent = "Your reply could not be sent. Please check your connection and try again.";
      error.hidden = false;
    } finally { button.disabled = false; }
  });
  $("#again").addEventListener("click", () => { success.hidden = true; form.hidden = false; });

  /* ---------- dress code ---------- */
  const dress = cfg.dressCode;
  const colorNames = dress.colors.map((c) => c.name).join(", ").replace(/, ([^,]*)$/, " and $1");
  if (!dress.show) {
    hideSection("dress-code");
  } else {
    $("#dressText").textContent = dress.text.replace("{colors}", colorNames);
    const guestArt = $("#guestArt");
    guestArt.setAttribute("aria-label", `Guests in formal suits and long-sleeved gowns in ${colorNames}`);
    new IntersectionObserver(([e], io) => {                // painted just before it scrolls into view
      if (!e.isIntersecting) return;
      io.disconnect();
      Guests.paint(guestArt, dress.colors.map((c) => c.color)).catch(() => {});
    }, { rootMargin: "900px" }).observe(guestArt);
  }

  // the light paper section above the dark dress-code section gets the torn bottom edge
  const above = $("#story") || $("#schedule");
  above.classList.toggle("torn-end", dress.show);

  /* ---------- venue ---------- */
  const art = $("#venueArt");
  if (!cfg.venue.illustration) art.remove();
  else if (cfg.venue.illustration !== art.getAttribute("src")) {
    art.removeAttribute("width"); art.removeAttribute("height"); art.src = cfg.venue.illustration;
  }
  const q = encodeURIComponent(cfg.venue.mapQuery || cfg.venue.address);
  $("#map").src = cfg.venue.mapEmbedUrl || `https://www.google.com/maps?q=${q}&z=14&output=embed`;
  $("#mapLink").href = cfg.venue.mapLink || `https://www.google.com/maps/search/?api=1&query=${q}`;
  $(".map-shield").addEventListener("click", () => $("#mapFrame").classList.add("live"));

  /* ---------- add to calendar ---------- */
  const stamp = (d) => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, "");       // 20270620T130000Z
  const starts = stamp(cfg.date);
  const ends = stamp(cfg.endDate || new Date(cfg.date).getTime() + 6 * 36e5);
  const eventName = `Wedding of ${names}`;
  const eventPlace = `${cfg.venue.name}, ${cfg.venue.address}`;
  const eventText = "We can't wait to celebrate with you." + (dress.show ? ` Dress code: ${colorNames} tones.` : "");
  $("#calGoogle").href = "https://calendar.google.com/calendar/render?" + new URLSearchParams({
    action: "TEMPLATE", text: eventName, dates: `${starts}/${ends}`, location: eventPlace, details: eventText
  });
  const plain = (s) => s.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
  const fold = (s) => s.replace(/.{60}(?=.)/gu, "$&\r\n ");                          // long lines are split by the .ics rules
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sealed With Love//Wedding//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT", `UID:${starts}-wedding@sealed-with-love`, `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${starts}`, `DTEND:${ends}`,
    `SUMMARY:${plain(eventName)}`, `LOCATION:${plain(eventPlace)}`, `DESCRIPTION:${plain(eventText)}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-P1D", `DESCRIPTION:${plain(eventName)}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", ""].map(fold).join("\r\n");
  $("#calFile").href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  $("#calToggle").addEventListener("click", function () {
    const box = $("#calChoices");
    box.hidden = !box.hidden;
    this.setAttribute("aria-expanded", !box.hidden);
  });

  /* ---------- hashtag ---------- */
  const tag = $("#hashtag");
  if (!cfg.hashtag) $("#hashtagBox").remove();
  else {
    tag.textContent = "#" + cfg.hashtag.replace(/^#/, "");
    tag.addEventListener("click", async () => {
      let ok = true;
      try { await navigator.clipboard.writeText(tag.textContent); }
      catch (e) {                                          // older browsers
        const r = document.createRange(); r.selectNodeContents(tag);
        const s = getSelection(); s.removeAllRanges(); s.addRange(r);
        ok = document.execCommand("copy"); if (ok) s.removeAllRanges();
      }
      $("#copied").textContent = ok ? "Copied" : "Press and hold to copy";
      setTimeout(() => ($("#copied").textContent = ""), 2200);
    });
  }

  /* ---------- scroll animations ---------- */
  if (window.gsap && window.ScrollTrigger && !calm) {
    gsap.registerPlugin(ScrollTrigger);
    $$("[data-reveal]").forEach((el) => gsap.from(el, {
      y: 36, autoAlpha: 0, duration: 1, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 90%", once: true }
    }));
    if (cfg.story.show) {
      const story = { trigger: timeline, start: "top 82%", once: true };
      gsap.fromTo(timeline, { "--line": 0 }, { "--line": 1, duration: 1.6, ease: "power1.inOut", scrollTrigger: story });
      gsap.from($$("li", timeline), { y: 40, scale: .9, autoAlpha: 0, duration: .8, stagger: .4, ease: "back.out(1.4)", scrollTrigger: story });
    }
    // the venue is painted in from left to right, and the gold leaves drift with the scroll
    if (cfg.venue.illustration) gsap.fromTo("#venueArt", { "--p": -28 }, { "--p": 100, duration: 2.6, ease: "power1.inOut", scrollTrigger: { trigger: "#venueArt", start: "top 78%", once: true } });
    $$(".gold-leaf").forEach((leaf, i) => gsap.fromTo(leaf, { y: -40 - (i % 3) * 30 }, {
      y: 60 + (i % 4) * 45, rotation: i % 2 ? 160 : -140, ease: "none",
      scrollTrigger: { trigger: "#location", start: "top bottom", end: "bottom top", scrub: 1 }
    }));
    $$(".section .floral").forEach((el) => gsap.from(el, {
      autoAlpha: 0, duration: 1.4, scrollTrigger: { trigger: el.parentElement, start: "top 80%", once: true }
    }));
    addEventListener("load", () => ScrollTrigger.refresh());
  }
})();
