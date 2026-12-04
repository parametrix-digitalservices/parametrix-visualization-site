/* ==========================================================================
   TDLE Hylebos Creek shadow study: SETTINGS
   Frame file names are listed in frames.js (run update-frames.ps1 to rebuild it).
   ========================================================================== */
window.SHADOW_CONFIG = {
  title: "Hylebos Creek Shadow Study",
  subtitle: "Sound Transit · Tacoma Dome Link Extension",

  /* One or two sentences shown under the viewer. Set to "" to hide. */
  intro: "Each frame shows where shadows fall on Hylebos Creek at that hour. Pick a day, step through the hours, and switch between No Rail and With Rail to see the shadow the guideway adds.",

  /* Days, in the order the buttons appear. "id" is the folder name under frames/.
     tz: optional time zone label shown after the time (e.g. "PDT"). Leave "" to hide. */
  days: [
    { id: "vernal-equinox",   name: "Vernal equinox",   date: "Mar 20", tz: "" },
    { id: "summer-solstice",  name: "Summer solstice",  date: "Jun 21", tz: "" },
    { id: "autumnal-equinox", name: "Autumnal equinox", date: "Sep 22", tz: "" },
    { id: "winter-solstice",  name: "Winter solstice",  date: "Dec 21", tz: "" }
  ],
  defaultDay: "summer-solstice",

  /* The two conditions. "id" is the sub-folder name inside each day's folder. */
  conditions: {
    off: { id: "no-rail",   label: "No Rail" },
    on:  { id: "with-rail", label: "With Rail" }
  },
  defaultCondition: "no-rail",

  /* How times are shown: "12h" (2:00 PM) or "24h" (14:00). */
  timeFormat: "12h",

  /* Seconds each frame stays on screen when Play is pressed. */
  playSeconds: 0.8,

  /* Optional courtesy password. Leave "" for no password.
     SHA-256 of passwordSalt + password, the same scheme as the TDLE review page
     (paste the review page's hash and keep the salt to reuse its password). */
  passwordHash: "",
  passwordSalt: "tdle-review:"
};
