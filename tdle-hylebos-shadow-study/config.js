/* ==========================================================================
   TDLE Hylebos Creek shadow study: SETTINGS
   Frame file names are listed in frames.js (run update-frames.ps1 to rebuild it).
   ========================================================================== */
window.SHADOW_CONFIG = {
  title: "Hylebos Creek Shadow Study",
  subtitle: "Sound Transit · Tacoma Dome Link Extension",

  /* One or two sentences shown under the viewer. Set to "" to hide. */
  intro: "Each frame shows where shadows fall on Hylebos Creek at that hour. Choose the WSDOT or PTOI view and a day, step through the hours, and compare No Rail with With Rail to see the shadow the guideway adds.",

  /* Red notice laid over the bottom of every frame. Set to "" to remove it. */
  disclaimer: "PRELIMINARY SUBJECT TO REVISION",

  /* Camera views, in the order the buttons appear. "id" is the top folder under frames/ (and the #view= in links).
     name: the button label. fullName: used on the picture's label and in messages.
     note: which render set the view comes from. It isn't shown on the page; it's here for your records. */
  views: [
    { id: "south", name: "WSDOT", fullName: "WSDOT view", note: "Summer solstice: Shadow Study 7. Other days: Shadow Study 5" },
    { id: "north", name: "PTOI",  fullName: "PTOI view",  note: "Shadow Study 6" }
  ],
  defaultView: "south",

  /* Days, in the order the buttons appear. "id" is the folder name under frames/<view>/.
     tz:       optional time zone label shown after the time (e.g. "PDT"). Leave "" to hide.
     from, to: daylight window. Frames outside it are left off the page, so the full 24-hour render can be
               posted. Set to the hours when the sun is at least 5 degrees up at Hylebos Creek; below that the
               renders are effectively night. Leave both "" to show every frame. */
  days: [
    { id: "vernal-equinox",   name: "Vernal equinox",   date: "Mar 20", tz: "PDT", from: "08:00", to: "18:00" },
    { id: "summer-solstice",  name: "Summer solstice",  date: "Jun 21", tz: "PDT", from: "06:00", to: "20:00" },
    { id: "autumnal-equinox", name: "Autumnal equinox", date: "Sep 22", tz: "PDT", from: "08:00", to: "18:00" },
    { id: "winter-solstice",  name: "Winter solstice",  date: "Dec 21", tz: "PST", from: "09:00", to: "15:00" }
  ],
  defaultDay: "summer-solstice",

  /* The two conditions. "id" is the folder name inside each day's folder. */
  conditions: {
    off: { id: "no-rail",   label: "No Rail" },
    on:  { id: "with-rail", label: "With Rail" }
  },
  defaultCondition: "no-rail",

  /* Open in swipe compare (No Rail left, With Rail right, drag the divider). false opens on the No Rail / With Rail switch. */
  defaultSwipe: true,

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
