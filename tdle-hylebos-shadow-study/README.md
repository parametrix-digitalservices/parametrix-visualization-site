# TDLE Hylebos Creek shadow study

Hour-by-hour shadow frames of Hylebos Creek, with and without the light rail, from two camera views (WSDOT and PTOI) for four days of the year. It isn't linked from the rest of the site; share the link directly.

**Page:** `https://parametrix-digitalservices.github.io/parametrix-visualization-site/tdle-hylebos-shadow-study/`

Viewers can:

| Control | What it does |
|---|---|
| **WSDOT / PTOI** | The two camera views. WSDOT is the default. Switching keeps the day, time and comparison mode (or press V). |
| **Day buttons** | Vernal equinox, summer solstice (the default), autumnal equinox, winter solstice. Switching days keeps the same time when that day has it. A day marked `pending` is greyed out and can't be opened (currently the equinoxes and winter solstice, until their updated renders are posted). |
| **Time slider** | Press or drag anywhere along it, including the hour labels. The time shown is read from each file name. Play runs through the day; ← → step one frame. |
| **No Rail / With Rail switch** | Flips between the two conditions at the same time of day (or press R). |
| **Swipe compare** | Shows both at once with a divider; press or drag anywhere on the picture to move it (or press S). The page opens in this view; tap the switch or press S for the full-frame flip. |
| **Full screen** | Hides the page header and fits the viewer to the screen, for meetings and tablets (or press F). |

The address bar keeps the current view (`#view=north&day=winter-solstice&t=1500&rail=with-rail&swipe=0`, where `south` is the WSDOT view and `north` the PTOI view), so a copied link opens on that exact frame.

## Viewer guide

`Hylebos-Creek-Shadow-Study-Viewer-Guide.pdf` is a one-page how-to for reviewers, linked from the **Viewer guide** button in the page header. Its source is in `guide-src/`: edit `guide.html` (and replace `viewer-crop.jpg` with a fresh screenshot of the viewer if the controls change), then run `python make-pdf.py` there to rebuild the PDF.

## On a tablet

The page is built to be used full screen on an iPad or Android tablet, ideally in landscape:

- **Full screen button** (bottom right): the controls shrink to one row at the top and one at the bottom, and the picture fills the rest. Tap it again, or use the browser's own close button, to leave full screen.
- **Add to Home Screen** for a kiosk-style app with no browser bars at all. On an iPad: Safari, Share, Add to Home Screen. It opens straight into full screen, with a Parametrix icon labelled "Shadow Study".
- Buttons, the switch, the divider handle and the slider are sized for fingers on touch screens, and the slider and divider respond to a tap anywhere along them, not just on the handle.
- Each day's frames for the current view load in the background once the page opens, about 28 MB. Load the page once on Wi-Fi before a meeting so flipping and Play are instant.

## Folder layout

```
tdle-hylebos-shadow-study/
├── config.js            title, views, growth stages, day names and dates, labels, time format, optional password
├── frames.js            list of frame files (made by update-frames.ps1)
├── update-frames.ps1    rebuilds frames.js from the frames folders
├── index.html, viewer.js, viewer.css
├── manifest.webmanifest, icons/   home-screen app settings and icon
├── Hylebos-Creek-Shadow-Study-Viewer-Guide.pdf, guide-src/   one-page viewer guide and its source
└── frames/
    ├── south/                         WSDOT view: Shadow Study 7 (summer), Shadow Study 5 (other days)
    │   ├── vernal-equinox/    no-rail/   with-rail/
    │   ├── summer-solstice/                         growth stages only (see below)
    │   │   ├── 10-year/       no-rail/   with-rail/
    │   │   ├── 20-year/       no-rail/   with-rail/
    │   │   └── 50-year/       no-rail/   with-rail/
    │   ├── autumnal-equinox/  no-rail/   with-rail/
    │   └── winter-solstice/   no-rail/   with-rail/
    └── north/                         PTOI view: Shadow Study 10 (summer), Shadow Study 6 (other days)
        └── (same four days)
```

## Posting frames

1. Export each frame as **JPG** (browsers can't show EXR or TIFF, and the 4K PNGs from After Effects are about 20 MB each). About **2560 px wide at quality 85** keeps each frame near 1 MB. Both conditions should be the same size and framing so the switch lines up.
2. Copy only the **daylight** frames into the matching `frames/<south or north>/<day>/<no-rail or with-rail>/` folder (`south` = WSDOT, `north` = PTOI; see the hours below). Night frames would be hidden anyway, but they'd still add to the repository. When replacing frames, delete the old ones from the folder first.
3. In this folder, run:
   ```
   powershell -ExecutionPolicy Bypass -File .\update-frames.ps1
   ```
   It lists how many frames it found per folder and rewrites `frames.js`, with a new version stamp so nobody's browser keeps showing replaced frames.
4. Commit and push. Pages updates in a minute or two.

### Growth stages (10, 20 and 50 years)

Each view can show the same day at three stages of vegetation growth. Put a stage's frames one level further down, inside the day:

```
frames/<south or north>/<day>/<10-year, 20-year or 50-year>/<no-rail or with-rail>/
```

then run `update-frames.ps1` as usual.

- The **10 yr / 20 yr / 50 yr** buttons appear next to WSDOT / PTOI as soon as any stage has frames. Until then the page looks exactly as it does now.
- A day with stage folders shows the chosen stage. A day without them keeps showing its own `no-rail` / `with-rail` frames, and the growth buttons are dimmed while it's selected.
- A stage with only **With Rail** frames (if No Rail doesn't change with growth) borrows the day's own `no-rail` folder, so No Rail doesn't need copying three times. The same works the other way round.
- A stage that hasn't been posted yet for the current view and day shows "not posted" on its button and a notice on the picture.
- The picture's label names the stage ("WSDOT view · 20-year growth · Summer solstice · Jun 21"), links include it (`#growth=20-year`), and **G** steps through the stages.
- Once all three stages are posted for a day, delete that day's own `no-rail` / `with-rail` frames unless a stage borrows them.

### Daylight hours

Renders cover all 24 hours. The page shows only the hours when the sun is at least 5° above the horizon at Hylebos Creek, because frames lower than that come out black. These hours are set as `from` and `to` on each day in `config.js`:

| Day | Shown | Frames | Sunrise / sunset |
|---|---|---|---|
| Vernal equinox · Mar 20 | 8 AM – 6 PM PDT | 11 | 7:12 AM / 7:23 PM |
| Summer solstice · Jun 21 | 6 AM – 8 PM PDT | 15 | 5:14 AM / 9:10 PM |
| Autumnal equinox · Sep 22 | 8 AM – 6 PM PDT | 11 | 6:57 AM / 7:07 PM |
| Winter solstice · Dec 21 | 9 AM – 3 PM PST | 7 | 7:54 AM / 4:22 PM |

The renders confirm the cut-off on every date: the hour just outside each window averages under 2 (out of 255) and is effectively black, while the first and last hours inside it are dim but show sunlight on the treetops.

Posted now: all four days for both views, Pre-Final Preferred Alt. **WSDOT** (`south` folder): Shadow Study 7 for the summer solstice, Shadow Study 5 for the other three days. Study 7 is a different camera from Study 5 (closer, looking along the creek), so the WSDOT view changes angle between June and the other days until those are re-rendered from the Study 7 camera. **PTOI** (`north` folder): Shadow Study 10 for the summer solstice (new angle, posted Dec 11), Shadow Study 6 for the other three days. Study 10 is a different camera from Study 6 (closer, along the guideway), so the PTOI view also changes angle between June and the other days. **Growth stages:** the summer solstice is shown at 10, 20 and 50 years for both views (`10-year/`, `20-year/`, `50-year/`; files named `…_10yr_…`, `…_20yr_…`, `…_50yr_…`), first posted Dec 10; replaced Dec 11 with re-rendered WSDOT (Study 7) sets and the new PTOI angle (Study 10). All six sets per view were checked for one matching camera. Two sets were re-rendered before posting: the first 50-year No Rail renders showed the wrong vegetation, and the first WSDOT 20-year No Rail came from a different camera. The earlier single-stage summer frames (Dec 9 renders) were removed from the folders once all three stages were in; they're still in the git history. The Dec 21 south renders are named `ShadowStudy_Viewport_…` rather than `ShadowStudy_Shadow Study 5_…`; they were checked against the other Study 5 dates and use the same camera (no pixel shift).

### Times in file names

The page reads the time from each file name, so frames can be named however the render comes out, as long as the time is in there. All of these read correctly:

`Hylebos_South_Study7_NoRail_2026-06-21_1400PDT.jpg` (the names used now) · `Hylebos_NoRail_0600.jpg` · `Hylebos_NoRail_06-00.jpg` · `Hylebos_NoRail_14h30.jpg` · `Hylebos_NoRail_6AM.jpg` · `Hylebos_WithRail_Jun21_1400.jpg` · `Shadow_2026-06-21_14-00.jpg`

- When a name has more than one number that looks like a time (a date, say), the **last** one wins, and one written with AM/PM wins over a 24-hour one.
- A trailing frame number from the render queue (`….0000.jpg`) is ignored.
- No Rail and With Rail frames are paired by their time, so the two folders don't need matching names.
- If a frame shows its file name instead of a time, the page couldn't find one. Rename it, or set the time by hand in `frames.js`: `{ "file": "odd-name.jpg", "time": "14:00" }`. (Hand edits are lost the next time the script runs.)

A day with no frames for the current view is dimmed (and says "not posted" on wider screens). A time that has a No Rail frame but no With Rail frame (or the reverse) shows a notice instead of a picture.

## Settings (`config.js`)

- **`timeFormat`**: `"12h"` (2:00 PM) or `"24h"` (14:00).
- **`tz`** on each day: optional label after the time, e.g. `"PDT"` for the summer and equinox days and `"PST"` for the winter solstice.
- **`views`**: the camera views, in button order. `id` is the folder under `frames/`; `name` is the button label; `fullName` is used on the picture's label and in messages.
- **`growth`**: the stage buttons. `id` is the stage folder name, `name` and `sub` the button's two lines, `fullName` the wording on the picture's label. `defaultStage` is the one the page opens on (10-year). `showWhenEmpty: true` shows the buttons before any stage frames are posted.
- **`pending: true`** on a day: greys its button out and keeps it from being opened by a click, a link or the number keys; pointing at it shows `pendingNote`. Set on the vernal equinox, autumnal equinox and winter solstice (Dec 11) while their updated renders are made. Delete it from a day, or set it to `false`, once that day's new frames are posted.
- **`disclaimer`**: the red notice laid over the bottom of every frame ("PRELIMINARY SUBJECT TO REVISION"). Set to `""` to remove it. It always sits beside the time stamp along the bottom edge, never stacked above it, so the stamp stays off the creek. Its size follows the picture (about 2% of the picture's width, up to 34 px). On narrower pictures the stamp drops its date (below about 1060 px wide), then the day name (below 900 px), then the view name (below 600 px), since the buttons above show all three; on phones the notice wraps onto two lines at about 11–12 px. These steps are the `@container` rules after `.disclaimer` in `viewer.css`.
- **`defaultView`**, **`defaultDay`**, **`defaultCondition`**, **`defaultSwipe`**: what the page opens on (WSDOT view, summer solstice, swipe compare).
- **`playSeconds`**: how long each frame stays up during Play.
- **`passwordHash`**: blank means no password. To reuse the TDLE review page's password, copy its `passwordHash` from `../tdle-review/config.js` and leave `passwordSalt` as `"tdle-review:"`. Like the review page, it's a courtesy lock: the repository is public, so the frames themselves can be browsed on github.com.

## Repo size

Both views across all four days are 296 frames, about 250 MB (summer is 90 frames per view across the three growth stages; the equinoxes 22 and winter 14). Git keeps every version ever committed, so overwrite frames only when they've really changed.
