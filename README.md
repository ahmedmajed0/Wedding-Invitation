# Sealed With Love — 3D Wedding Invitation Website

The visit starts under a layer of glitter. A tap blows it away, the velvet
curtains open and the couple dances on a ring of light.

## Open it
Unzip, then double-click `index.html`. No installing and no build step.
An internet connection is needed for Google Fonts and the Google map.

## Make it yours: `js/config.js`
Open it in any text editor. It holds names, initials (logo), date,
dress code and its colours, venue, map, schedule, story, RSVP and hashtag.
Save and refresh the page.

- **Date:** `date` drives the countdown. Keep the format and set your UTC offset.
  The written date is generated automatically unless you fill `dateLabel`.
- **Map:** set `venue.mapQuery` to your address. Optionally paste a Google Maps
  embed `src` into `mapEmbedUrl` and a share link into `mapLink`.
- **Add to Calendar:** the footer button uses your names, `date`, `endDate` and venue.
  Nothing else to set up.
- **Hashtag:** set `hashtag`, or `""` to hide it.

## Our Love Story
Edit the moments in `story.items` in `config.js`. Set `story.show: false` to hide the
section and its menu link.

## Dress code
Change `dressCode.colors` in `config.js`: the three gowns and the sentence follow.
Set `show: false` to hide the section and its menu link.

## Schedule of events
Edit the `schedule` list in `config.js`: a time, a title and an optional note per
line. The rose follows however many events you add.

## Photos and film
Keep the same file names, or change the paths in `config.js`.

| File | Suggested size |
|---|---|
| `assets/video/waltz-wide.mp4` (computers) | 1920x1080, H.264 MP4, no sound |
| `assets/video/waltz-phone.mp4` (phones) | 864x1760, H.264 MP4, no sound |
| `assets/images/waltz-wide.jpg`, `waltz-phone.jpg` | first frame of each film |
| `assets/images/story/*.jpg` | 600x600 |
| `assets/images/venue-illustration.webp` (painting above the map, set in `venue.illustration`) | 1800 px wide, white or transparent background |

## RSVP (important)
Guests tap the wax seal and the form opens on top of the page.
Out of the box the form runs in **preview mode: replies are not sent anywhere**.
To receive them, create a form at a service such as Formspree and paste its URL
into `rsvp.endpoint`. Then send yourself a test reply.

The mobile number is optional. Set `rsvp.phoneRequired: true` to make it a must.

## Put it online
Upload the whole folder to Netlify, Vercel, GitHub Pages or any web host.

## Other text and colours
Headings and fixed sentences are in `index.html`. Colours are at the top of
`css/style.css`. The glitter, curtains and dance are in `js/hero.js`.

## Built with
HTML5, CSS3, JavaScript, Bootstrap 5.3 (MIT), Three.js r149 (MIT),
GSAP 3.12 (GreenSock standard license), Google Fonts (Great Vibes,
Cormorant Garamond, Jost).
