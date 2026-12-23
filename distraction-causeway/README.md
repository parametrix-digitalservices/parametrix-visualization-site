# Distraction Causeway

A first-person browser driving game about distracted driving. You steer a
rusty 1987 sedan by dragging the steering wheel, and you have to use that same
hand to type gate codes into an in-car phone, unlock it, dismiss pop-ups, run
the wipers, shoo the cat and photograph cryptids. There are seven levels, each
starting at a checkpoint, and a finish line at the end.

Not linked from the site. Until December 2026 the game was called Distracted
Death Race; `/distracted-death-race/` now forwards here.

## Holiday edition

The page currently runs as the holiday edition: lights around the windshield,
carols on the radio, snow, a Santa hat on the bobblehead, Santa as the first
photo target, and holiday billboards, calls and texts.

To switch to the regular version, open `index.html` and change

```js
const HOLIDAY_EDITION=true;
```

to `false` near the top of the game script. A URL can also override it for
one visit: `?holiday=0` turns it off and `?holiday=1` turns it on.

## Playing

- **Desktop:** click and drag the steering wheel; click the phone, the radio,
  the coffee cup, the cat or the dog.
- **Phone or tablet:** best in landscape. Drag the wheel; tap everything else.
  Only one finger counts at a time.
- **VR (Quest browser):** open this page's https address in the headset and
  press *Enter VR*. Put a controller on the wheel rim and hold the trigger to
  steer, or point at the wheel and hold the trigger. Point and pull the
  trigger to tap the phone. Squeeze the grip to re-centre the seat. VR does
  not start inside the Claude artifact viewer, which is why the game is
  hosted here.
- **Difficulty:** *Learner's Permit* (slower, wider roads, shorter codes,
  fewer distractions) or *Licensed*, chosen on the title screen.
- **Checkpoints:** after a crash, *Retry level* restarts the current level
  with your score kept. Levels you have reached can be picked on the title
  screen.
- **Going off the road:** on five of the levels the local wildlife comes to the
  wreck before the end card (not in the city, on the spikes or in VR).

## Graphics

- *Graphics: High* (desktop default): sun shadows, sharper rendering.
  It also adds a soft glow around bright things and fur on the animals, and it
  is set to drop those extras by itself if frames get slow.
  *Fast (Quest/phone)* turns shadows off, uses lighter creature models and
  lowers resolution; Quest and
  phones pick it automatically. The choice is on the title screen and is
  remembered. A URL can override it for one visit: `?q=low` or `?q=high`.
- Most of the road is drawn in the browser: asphalt with worn markings,
  raised pavement markers and rumble strips, W-beam guardrail on posts, F-shape
  concrete barriers on the bridge and Skyway, reflector posts on the no-rail
  levels, and road signs
  in MUTCD shapes and colours (curve warnings and chevrons placed from the
  road's own curvature, speed limits, mile markers, No Texting While Driving).
- Gate codes appear on amber LED message boards on steel truss gantries, with
  a cantilever LED sign 170 m before each gate.
- The world around the road: moving clouds per level, reflective rippling
  water on the shark and gator levels, a baked mountain panorama
  (`tex/mountains.webp`), hills beyond the creature zone with rocks, shrubs and
  grass that move in the wind, acacias on the savanna, bald cypress with moss
  in the swamp, and city blocks around the Skyway.
- The animals, the cryptids, the cat, the dog, the mosquitoes, the truck retread,
  the city traffic and the steering wheel are sculpted models in `cre/`, made with our own scripts (no third-party
  models). Each one loads in the background while you play; until it arrives,
  or if it fails to load, the game shows a simple stand-in. Jimmy Hoffa
  is recognisable by costume only and has a generic face.
- Photo-scanned textures from Poly Haven (CC0) on the road, cliff, concrete
  and ground: Asphalt 02, Cliff Side, Dirty Concrete, Dry Ground Rocks, Dry
  Ground 01, Cracked Red Ground, Coast Sand Rocks 02 and Brown Mud 02. If they
  fail to load, the game keeps its drawn textures.
- The car interior (dash, gauge pod, vents, woodgrain, pillars, visors,
  mirror, doors, bench seat, floor, hood and hood ornament) was modelled in
  3ds Max by `car_interior.py`, exported as glTF and stored as embedded
  glTF in `car.json` (the Claude artifact viewer does not serve `.glb`). If it
  fails to load, the game keeps its box-built cabin. Its soft interior shading
  is baked into `tex/car_ao.webp`.

## Levels

1. Sunset Cliffs: two lanes, a cliff wall and a guardrail, sharks below
2. Gator Bayou Bridge: a long bridge with gaps in the rails, gators below
3. Savanna Safari Ridge: lions and elephants below
4. Snake Spine Ridge: one lane, no rails
5. Downtown Skyway: an unfinished elevated freeway between skyscrapers
6. Spike Pit Pass: narrower and hillier
7. The Void Ribbon: the last and narrowest

## Power-ups (drive over them)

Gate pass (opens the next locked gate), slow-mo, lane assist (12 seconds of
self-steering), repair (+1 hit), Do Not Disturb (30 seconds without calls or
pop-ups), airbag (saves you from one fall) and cash.

## Distractions

- Phone: calls (some call right back), texts, a decoy verification code,
  lock screen with Face ID or a hold-to-unlock fingerprint pad, an OS update
  that locks the phone if you choose *Install now*, and pop-ups such as a
  survey, cookie consent and app ratings.
- Car: tipping coffee (tap the cup to save it, or it soaks your phone and
  you have to wipe the screen), an "Air Horn Hour" radio takeover, a cat on the
  dashboard and a dog that bumps the wheel.
- Windshield (clear it with *WIPERS* on the phone): a mosquito swarm that splats
  on the glass one bug at a time, a shredded truck tire retread, or a loose
  sheet of bubble wrap that flies up off the road. The wipers clean only where
  the blades pass and leave smears.
- Cryptid checkpoints need a photo from the phone camera: Bigfoot, Yeti, a
  UFO, a giant squid, Santa (holiday edition only), a lost kite surfer
  being blown across the road, the Loch Ness Monster, Jimmy Hoffa, Mothman or the
  Jackalope.

## Files

- `index.html`: HTML, CSS and the game code.
- `car.json`: the car interior model (glTF with embedded data).
- `tex/`: photo textures as WebP (colour, normal and roughness for each), the
  mountain panorama, the interior shading and the mosquito splats
  (`splats.webp`).
- `cre/`: the sculpted models, three files each: `NAME.json` (shape, joints and a
  lighter version for distance), `NAME_c.webp` (colour) and `NAME_n.webp`
  (surface detail). About 14 MB in total.
- `preview.jpg`: the picture LinkedIn and other sites show for a shared link.
- `car_interior.py`: the 3ds Max script that builds and exports the
  interior. Run it in 3ds Max 2027 (Python); it writes `car_interior.glb` and a
  `.max` file to `Documents\DDR-assets`. The game file was then compressed with
  glTF-Transform (`optimize --compress quantize --palette false`) and converted
  to embedded glTF. A second texture layout was added afterwards for the baked
  shading.

The page loads three.js
0.170.0 from cdn.jsdelivr.net and the Oswald, Overpass and Rubik Dirt fonts from
Google Fonts, so it needs an internet connection. Sounds and music are synthesized in
the browser; the carols are public-domain tunes (Jingle Bells, Deck the Halls,
We Wish You a Merry Christmas). Best score, difficulty and unlocked levels are
kept in the browser's local storage.

## Facts used on the end screen

From NHTSA's distracted driving page (https://www.nhtsa.gov/distracteddriving):
3,208 people killed in crashes involving distracted drivers in 2024; 315,167
injured in 2024; and reading or sending a text takes your eyes off the road
for about 5 seconds, which at 55 mph is the length of a football field.
