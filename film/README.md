# The BustedLab intro film

A 73.5 second film: a 2.39:1 picture inside a 1920x1080 frame, with every subtitle on one fixed line in the black band below it. It is made entirely with free tools: Blender Cycles (path traced), numpy, ffmpeg, and two open voice models.

- `cut.py` the edit: shot order, lengths and the time of every spoken line. Picture and sound both read it.
- `lib.py`, `shots.py` the 3D world and its twelve shots. The tower is the price, to scale: the laser cuts it at 4.30 / 22.99 of its height, the two prices recorded in `src/content/examples.ts`. The offer shot sets the gap between them ($18.69) beside the $4.99 price, both to that same scale. In the last one the pillars that stood round it since the start turn out to be prices too; about one in six is fair, and is left standing.
- `grade.py`, `edit.py` the colour grade and the words on screen.
- `mix.py`, `score.py` the score and sound design, synthesised from nothing, so there is no music licence to clear.
- `lines.py`, `voice_takes.py`, `voice.sh` the voiceover. The voice is synthetic and belongs to nobody. `voice_ref.py` auditions the base voices.
- `feed_models.py`, `feed_products.py`, `feed_strip.py`, `feed_ui.mjs` the invented shopping feed on the phone at the start. It copies no real app; the 3D products in it are CC0, from Poly Haven.
- `photo.py`, `shot0.py`, `shot10.py` the hand that holds the phone. It is one picture (`pictures/hand.jpg`, supplied by the owner and not stored here); the phone and the screens in it are ours, matched to it to a third of a pixel, and the sleeve is carried on past the edge of the picture. `shot0.py` puts it in the room from `plate.py` with the feed running; `shot10.py` is the scan.
- `her.py`, `patch.py` the person in the hall (`pictures/woman.jpg`, supplied by the owner and not stored here): cut out, lit like the hall and stood in the finished frames of shots 2, 8, 11 and 12, so that only the part of the frame around her is rendered again. The two cut-out models are IS-Net and U2-Net (human), from the rembg project.
- `clean.py` hides two helper lights that were mirrored in the polished stone behind $4.30 and $18.69, and renders only the stone again.
- `phone_bars.mjs` the clock, signal and battery on the phone. The phone is a generic one: no maker's logo.
- `web.py`, `hero.py`, `tower.py` make the website's own files from the same scenes: the caption track and cover, the phone in the first screen (`src/components/HeroScan.tsx`), and the tower that follows the scroll (`src/components/PriceTower.tsx`); `og.cjs` makes the picture a shared link shows; `offer_still.py` then `offer.py` make the picture beside the offer.
- The last shot (`s9`) is 40,000 blocks seen from above. After frame 56 it moves so slowly that only every third frame is rendered; `blend.py` mixes the two between.
- `shot_ui.mjs` captures the site's own verdict card for the phone shot.

Textures are from Poly Haven (CC0). The type is Geist (SIL Open Font License). Paths in `lib.py` and `shot_ui.mjs` point at the machine it was rendered on; change them before running it elsewhere. Rendered frames, audio and the finished film are not stored here.
