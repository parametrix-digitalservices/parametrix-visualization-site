# TDLE Hylebos Creek shadow study

Hour-by-hour shadow frames of Hylebos Creek, with and without the light rail, for four days of the year. It isn't linked from the rest of the site; share the link directly.

**Page:** `https://parametrix-digitalservices.github.io/parametrix-visualization-site/tdle-hylebos-shadow-study/`

Viewers can:

| Control | What it does |
|---|---|
| **Day buttons** | Vernal equinox, summer solstice (the default), autumnal equinox, winter solstice. Switching days keeps the same time when that day has it. |
| **Time slider** | Steps through the frames. The time shown is read from each file name. Play runs through the day; ← → step one frame. |
| **No Rail / With Rail switch** | Flips between the two conditions at the same time of day (or press R). |
| **Swipe compare** | Shows both at once with a divider to drag (or press S). The page opens in this view; click the switch or press S for the full-frame flip. |
| **Full screen** | For meetings (or press F). |

The address bar keeps the current view (`#day=winter-solstice&t=1500&rail=with-rail&swipe=0`), so a copied link opens on that exact frame.

## Folder layout

```
tdle-hylebos-shadow-study/
├── config.js            title, day names and dates, labels, time format, optional password
├── frames.js            list of frame files (made by update-frames.ps1)
├── update-frames.ps1    rebuilds frames.js from the frames folders
├── index.html, viewer.js, viewer.css
└── frames/
    ├── vernal-equinox/    no-rail/   with-rail/
    ├── summer-solstice/   no-rail/   with-rail/
    ├── autumnal-equinox/  no-rail/   with-rail/
    └── winter-solstice/   no-rail/   with-rail/
```

## Posting frames

1. Export each frame as **JPG** (browsers can't show EXR or TIFF, and the 4K PNGs from After Effects are about 20 MB each). About **2560 px wide at quality 85** keeps each frame near 1 MB. Both conditions should be the same size and framing so the switch lines up.
2. Copy only the **daylight** frames into the matching `frames/<day>/<no-rail or with-rail>/` folder (see the hours below). Night frames would be hidden anyway, but they'd still add to the repository.
3. In this folder, run:
   ```
   powershell -ExecutionPolicy Bypass -File .\update-frames.ps1
   ```
   It lists how many frames it found per folder and rewrites `frames.js`.
4. Commit and push. Pages updates in a minute or two.

### Daylight hours

Renders cover all 24 hours. The page shows only the hours when the sun is at least 5° above the horizon at Hylebos Creek, because frames lower than that come out black. These hours are set as `from` and `to` on each day in `config.js`:

| Day | Shown | Frames | Sunrise / sunset |
|---|---|---|---|
| Vernal equinox · Mar 20 | 8 AM – 6 PM PDT | 11 | 7:12 AM / 7:23 PM |
| Summer solstice · Jun 21 | 6 AM – 8 PM PDT | 15 | 5:14 AM / 9:10 PM |
| Autumnal equinox · Sep 22 | 8 AM – 6 PM PDT | 11 | 6:57 AM / 7:07 PM |
| Winter solstice · Dec 21 | 9 AM – 3 PM PST | 7 | 7:54 AM / 4:22 PM |

The summer solstice renders (Shadow Study 4 and 5) confirm the cut-off: 9 PM (sun 0.4° up) is black, while 6 AM (5.8°) and 8 PM (9.2°) are dim but show sunlight on the treetops.

The summer solstice frames posted now are from **Shadow Study 5** (Pre-Final Preferred Alt). File names carry the study number so a browser never shows a cached frame from an earlier study.

### Times in file names

The page reads the time from each file name, so frames can be named however the render comes out, as long as the time is in there. All of these read correctly:

`Hylebos_Study5_NoRail_2026-06-21_1400PDT.jpg` (the names used now) · `Hylebos_NoRail_0600.jpg` · `Hylebos_NoRail_06-00.jpg` · `Hylebos_NoRail_14h30.jpg` · `Hylebos_NoRail_6AM.jpg` · `Hylebos_WithRail_Jun21_1400.jpg` · `Shadow_2026-06-21_14-00.jpg`

- When a name has more than one number that looks like a time (a date, say), the **last** one wins, and one written with AM/PM wins over a 24-hour one.
- A trailing frame number from the render queue (`….0000.jpg`) is ignored.
- No Rail and With Rail frames are paired by their time, so the two folders don't need matching names.
- If a frame shows its file name instead of a time, the page couldn't find one. Rename it, or set the time by hand in `frames.js`: `{ "file": "odd-name.jpg", "time": "14:00" }`. (Hand edits are lost the next time the script runs.)

A day with no frames shows "not posted" on its button. A time that has a No Rail frame but no With Rail frame (or the reverse) shows a notice instead of a picture.

## Settings (`config.js`)

- **`timeFormat`**: `"12h"` (2:00 PM) or `"24h"` (14:00).
- **`tz`** on each day: optional label after the time, e.g. `"PDT"` for the summer and equinox days and `"PST"` for the winter solstice.
- **`defaultDay`**, **`defaultCondition`**, **`defaultSwipe`**: what the page opens on (swipe compare is on by default).
- **`playSeconds`**: how long each frame stays up during Play.
- **`passwordHash`**: blank means no password. To reuse the TDLE review page's password, copy its `passwordHash` from `../tdle-review/config.js` and leave `passwordSalt` as `"tdle-review:"`. Like the review page, it's a courtesy lock: the repository is public, so the frames themselves can be browsed on github.com.

## Repo size

The summer solstice is 30 frames and about 28 MB. All four days come to 88 frames, roughly 85 MB. Git keeps every version ever committed, so overwrite frames only when they've really changed.
