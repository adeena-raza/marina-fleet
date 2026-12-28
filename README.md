# Marina Fleet — front-end website

Static HTML/CSS/JS. No build step: open `login.html` or `index.html` in a browser, or serve the folder (`python3 -m http.server`).

## Pages
login · index · fleet · services · pricing · faqs · contact · sitemap · dashboard (members) · booking (members)

## Demo account
captain@marinafleet.com / Marina@2026  (or create your own on the login page)

## Structure
- assets/css/style.css  – theme (same tokens as the original: blue-600, slate, Inter + Playfair Display)
- assets/js/data.js     – vessels, add-ons, packages, FAQs (edit content here)
- assets/js/core.js     – auth/session, bookings, live feed, shared nav + footer, toast, modal
- assets/js/login.js    – login / register / forgot-password
- assets/js/pages.js    – logic for every other page

## Notes
- Front-end only: accounts, bookings and messages are stored in the browser (localStorage). Passwords are SHA-256 hashed, but this is NOT production security.
- "Live" marina data (wind, waves, vessel status, activity feed) is simulated in `Live` (core.js). Replace with API/WebSocket calls when a backend exists.
- Vessels 4-6 (Sea Breeze, Wave Runner, Majesty) are additions with gradient placeholders; add an `img` URL in data.js to use photos.
