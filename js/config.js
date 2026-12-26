/* =============================================================
   SEALED WITH LOVE — your wedding details
   This is the only file you need to edit for names, dates,
   places, photos, video, map and RSVP. Save, then refresh.
   ============================================================= */
window.WEDDING = {
  couple: {
    bride: "Sophia",
    groom: "Daniel",
    initials: ["S", "D"]            // logo
  },

  // Countdown target. Format: YYYY-MM-DDTHH:MM:SS+UTC offset
  date: "2027-06-20T16:00:00+03:00",
  // When the party ends. Used by the "Add to Calendar" button
  endDate: "2027-06-21T00:00:00+03:00",
  // Leave "" to write the date automatically (e.g. "Sunday, June 20, 2027")
  dateLabel: "",

  // Dress code. "note" is optional. Change the colours to match your wedding.
  dressCode: {
    title: "Formal Attire",
    text: "We kindly ask our guests to join us in burgundy, blush and gold tones for the celebration.",
    note: "Please leave white for the bride.",
    colors: [
      { name: "Burgundy",  color: "#7A1232" },
      { name: "Blush",     color: "#E8B7B0" },
      { name: "Gold",      color: "#D4A460" },
      { name: "Black",     color: "#1C1216" }
    ],
    image: "assets/images/dress-code.webp"
  },

  venue: {
    name: "Royal Palace",
    city: "Cairo",
    address: "123 Wedding Street, Cairo",
    time: "4:00 PM",
    // Picture of the venue above the map. Use your own (white or transparent
    // background works best), or "" for no picture
    illustration: "assets/images/venue-illustration.webp",
    // What the embedded map searches for (address or "lat,lng")
    mapQuery: "Cairo, Egypt",
    // Optional: paste your own Google Maps "Embed a map" src here
    mapEmbedUrl: "",
    // Optional: your own Google Maps share link for the button
    mapLink: ""
  },

  // Opening scene: the first-dance film behind the curtains.
  // Use one MP4 for computers (16:9) and one for phones (tall). If you only have
  // one, put it in "video" and leave "videoPhone" and "posterPhone" as "".
  // Set "video" to "" for the built-in 3D dancing couple instead.
  hero: {
    video:       "assets/video/first-dance-wide.mp4",
    videoPhone:  "assets/video/first-dance-phone.mp4",
    poster:      "assets/images/first-dance-wide.jpg",
    posterPhone: "assets/images/first-dance-phone.jpg"
  },

  // Schedule of events, in order. "note" is optional; add or remove lines freely.
  schedule: [
    { time: "3:30 PM", title: "Guest Arrival",  note: "Welcome drinks" },
    { time: "4:00 PM", title: "The Ceremony",   note: "Palace Garden" },
    { time: "5:30 PM", title: "Cocktail Hour",  note: "Photos in the garden" },
    { time: "7:00 PM", title: "Dinner Reception", note: "Grand Hall" },
    { time: "9:00 PM", title: "First Dance",    note: "And dancing all night" }
  ],

  story: [
    { title: "How We Met",     year: "2019", image: "assets/images/story/how-we-met.jpg",
      text: "Two coffees, one small table and a conversation that neither of us wanted to end." },
    { title: "The First Date", year: "2019", image: "assets/images/story/first-date.jpg",
      text: "We watched the sun go down and stayed long after the sky turned dark." },
    { title: "The Proposal",   year: "2026", image: "assets/images/story/proposal.jpg",
      text: "One question, one ring, and the easiest yes of our lives." }
  ],

  rsvp: {
    // IMPORTANT: while this is "", RSVPs are NOT sent to anyone (demo mode).
    // Paste a form endpoint (Formspree, Getform, your own API) to receive them.
    endpoint: "",
    maxGuests: 6
  },

  // Shown in the footer; guests tap it to copy. Use "" to hide it.
  hashtag: "#SophiaAndDaniel2027"
};
