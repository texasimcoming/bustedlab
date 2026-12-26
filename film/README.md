# The BustedLab intro film

A 78.5 second film: a 2.39:1 picture inside a 1920x1080 frame, with every subtitle on one fixed line in the black band below it. Path traced in Blender Cycles, graded and scored with our own code, with a synthetic voice.

The product in it is an astronaut star projector, and its two prices are a real scan our own engine ran on 26 December 2026: asked at $59.99, the same one at another shop for $34.00, an exact match. Both are before shipping, the lower one is another shop's price and not a wholesaler's, and the film names neither shop.

- `cut.py` the edit: shot order, lengths and the time of every spoken line. Picture and sound both read it.
- `lib.py`, `shots.py` the 3D world and its twelve shots. The tower is the price, to scale: the laser cuts it at 34.00 / 59.99 of its height, the two prices recorded in `src/content/examples.ts`. The offer shot sets the gap between them ($25.99) beside the $4.99 price, both to that same scale. In the last one the pillars that stood round it since the start turn out to be prices too; about one in six is fair, and is left standing.
- `astro.py` the astronaut: our own model, built from measurements and not from anyone's photo. `product.py` takes its pictures for the phone and the website. `r3.py` renders the shots it stands in.
- `grade.py`, `edit.py` the colour grade and the words on screen.
- `mix.py`, `score.py` the score and sound design, synthesised from nothing, so there is no music licence to clear. `master.sh` brings the mix to -14 LUFS.
- `lines.py`, `voice_takes.py`, `voice.sh` the voiceover. The voice is synthetic and belongs to nobody. `voice_ref.py` auditions the base voices.
- `feed_models.py`, `feed_products.py`, `feed_strip.py`, `feed_ui.mjs` the invented shopping feed on the phone at the start. It copies no real app; the 3D products in it are CC0, from Poly Haven.
- `photo.py`, `shot0.py`, `shot10.py` the hand that holds the phone. It is one picture (`pictures/hand.jpg`, supplied by the owner and not stored here); the phone and the screens in it are ours, matched to it to a third of a pixel, and the sleeve is carried on past the edge of the picture. `shot0.py` puts it in the room from `plate.py` with the feed running; `shot10.py` is the scan.
- `her.py`, `patch.py` the person in the hall (`pictures/woman.jpg`, supplied by the owner and not stored here): cut out, lit like the hall and stood in the finished frames of shots 2, 8, 11 and 12, so that only the part of the frame around her is rendered again. The two cut-out models are IS-Net and U2-Net (human), from the rembg project.
- `clean.py` hides two helper lights that were mirrored in the polished stone behind the prices, and renders only the stone again.
- `sign_font.py`, `sign.py` write the prices on the far pillars again in a more open cut of the same type, at twice the sharpness: at that distance the holes in the black cut's 9s close. `grade.py` brings lit lettering down to just over white before the frame is made small, so its edges stay edges.
- `visor_pos.py`, `visor.py` render the visor's patch again without the two studio lamps that crossed in it and read as a letter T. `verify.py` proves that every frame the edit needs is there and opens.
- `phone_bars.mjs` the clock, signal and battery on the phone. The phone is a generic one: no maker's logo.
- `web.py`, `hero.py`, `tower.py` make the website's own files from the same scenes: the caption track and cover, the phone in the first screen (`src/components/HeroScan.tsx`), and the tower that follows the scroll (`src/components/PriceTower.tsx`); `og.mjs` makes the picture a shared link shows; `offer_still.py` then `offer.py` make the picture beside the offer.
- The last shot (`s9`) is 40,000 blocks seen from above. After frame 56 it moves so slowly that only every third frame is rendered; `blend.py` mixes the two between.
- `shot_ui.mjs` captures the site's own verdict card for the phone shot; `mkB.py` lays it on the phone's screen.

Textures are from Poly Haven (CC0). The type is Archivo, cut as the website's own (SIL Open Font License). Paths in `lib.py` and `shot_ui.mjs` point at the machine it was rendered on; change them before running it elsewhere. Rendered frames, audio and the finished film are not stored here.
