/**
 * THE VOICE. The one line on a verdict card a person reads before deciding
 * whether to screenshot it.
 *
 * A pool of lines with the number swapped in reads as a machine by the third
 * card. So a line here knows when it is true: it is offered only when the
 * scan holds the fact it plays on (the same money buys three, the price ends
 * in .99, two other shops use the photo, it was asked at a shelf), and what
 * was said on the last cards anywhere on the site is not said again until
 * others have had their turn (pickRemark, src/lib/remark-memory.ts).
 *
 * What a line may be:
 *  1. Opinion, as sharp as it likes. The Terms frame every output as
 *     editorial opinion, and nobody shares a card that is polite.
 *  2. A fact, only one this scan measured. Never what the seller paid, where
 *     it ships from, what they intended, or what happens elsewhere.
 *  3. About the price, never the person buying or a named shop.
 *  4. Short, spoken, and with no dash in it. The figures are printed right
 *     above, so a line repeats one only when the joke needs it.
 *
 * scripts/check-content.mjs reads every line in every situation.
 */
export interface VoiceFacts {
  verdict: "HIGH_MARKUP" | "OVERPRICED" | "FAIR" | "UNVERIFIED";
  retailPrice: number;
  wholesalePrice: number;
  savings: number;
  markup: number;
  productTitle: string;
  platform?: string;
  /** How sure the match is. */
  matchConfidence?: "exact" | "likely" | "unverified";
  /** Typed in at a shelf: there is a shop, and no ad or web page. */
  priceTyped?: boolean;
  /** The asking price was converted, so its last digits are not the seller's. */
  retailOriginal?: unknown;
  /** Other shops measured to use the very same photo. */
  samePhoto?: { site: string; price: number }[];
}

interface Remark { id: string; say: string; /** Rests on something particular to this scan. */ own?: boolean }

const usd = (n: number) => `$${n.toFixed(2)}`;
const WORDS = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const word = (n: number) => WORDS[n] ?? String(n);

// Whole words of the listing's title. A guess here only costs a joke, but the
// joke lands on somebody's card, so only plain names of things are listed.
const KIND: [string, RegExp][] = [
  ["pet", /\b(dogs?|cats?|pets?|puppy|kitten|leash|litter box)\b/i],
  ["face", /\b(serum|moisturi[sz]er|cleanser|retinol|face mask|skin ?care|sunscreen|gua sha|lipstick|mascara)\b/i],
  ["gym", /\b(dumbbells?|treadmill|yoga|resistance bands?|kettlebell|workout|massage gun)\b/i],
  ["wear", /\b(dress|shirt|t-shirt|hoodie|jacket|jeans|skirt|coat|sweater|leggings)\b/i],
  ["shoes", /\b(shoes?|sneakers?|boots?|sandals|slippers)\b/i],
  ["ears", /\b(earbuds?|headphones?|earphones?|speaker)\b/i],
  ["light", /\b(lamps?|projector|night ?light|led lights?|light bar)\b/i],
  ["kitchen", /\b(blender|air fryer|frying pan|cookware|knife|kettle|coffee maker)\b/i],
  ["bag", /\b(handbag|backpack|tote bag|purse|wallet|suitcase)\b/i],
  ["sleep", /\b(pillows?|mattress|duvet|blanket|sleep mask)\b/i],
  ["neck", /\b(posture|neck|back) (corrector|stretcher|relaxer|massager|brace)\b/i],
];
const kindOf = (title: string) => KIND.find(([, words]) => words.test(title))?.[0];

const BUSTED: Record<string, string> = {
  pet: "Your pet cannot read a price tag. It was trusting you.",
  face: "Your skin will never know the difference. Your bank account will.",
  gym: "The heaviest thing here is the price. Put it down.",
  wear: "Fits beautifully. Everything except the price.",
  shoes: "Walk away. You will have the shoes for it soon enough.",
  ears: "Listen closely. That is the sound of the same product for less.",
  light: "Lovely light. Look at the price in it.",
  kitchen: "Something is cooked, and it is the price.",
  bag: "Buy the other one. You will have something to put in it.",
  sleep: "Sleep on it. You will wake up richer.",
  neck: "One look at that price and we all need the massage.",
};

function busted(f: VoiceFacts): Remark[] {
  const gap = usd(f.savings), there = usd(f.wholesalePrice);
  const times = f.retailPrice / f.wholesalePrice;
  const units = Math.floor(times + 1e-9);
  const cents = Math.round(f.retailPrice * 100) % 100;
  const above = Math.round((f.savings / f.retailPrice) * 100);
  const twins = f.samePhoto ?? [];
  const kind = kindOf(f.productTitle);
  const wholesale = /alibaba|aliexpress|1688|dhgate|made-in-china/i.test(f.platform || "");
  const own: [string, unknown, string][] = [
    ["b-kind", kind, BUSTED[kind ?? ""]],
    ["b-spite", units >= 3 && units < 5, "One for you, one for a friend, one for spite. Same money."],
    ["b-units", units >= 2 && units <= 10, `At the other price, that money buys ${word(units)}. They were going to hand you one.`],
    ["b-shelfful", units >= 5, `Same money, ${units <= 10 ? word(units) : units} of them. Start a shop.`],
    ["b-zero", times >= 10, "A whole extra zero walked into that price and nobody stopped it."],
    ["b-double", times >= 2 && times < 3, "More than double. Go on, read it again."],
    ["b-triple", times >= 3 && times < 4, "Triple. They looked at a fair price and said it three times."],
    ["b-cent", cents >= 95 && !f.retailOriginal && !f.priceTyped, `${usd(f.retailPrice)}. Because ${usd(Math.ceil(f.retailPrice))} would have looked greedy.`],
    ["b-dollar", above >= 50, `Of every dollar in that price, ${above} cents is on top of the other shop's. You may keep those.`],
    ["b-photo", twins.length >= 1, "Even the photo is the same. Only the price got a makeover."],
    ["b-photos", twins.length >= 2 && twins.every((t) => t.price < f.retailPrice), `${word(twins.length + 1)[0].toUpperCase()}${word(twins.length + 1).slice(1)} shops, one photo, and you met the expensive one.`],
    ["b-shelf", f.priceTyped, "Back on the shelf with it. Gently. The product did nothing wrong."],
    ["b-till", f.priceTyped, "You know something now that the price tag was hoping you did not."],
    ["b-counter", f.priceTyped, "Say the other price out loud at the counter. Then wait."],
    ["b-source", wholesale, "You met the shop price. We went and met its parents."],
    ["b-dinner", f.savings >= 30 && f.savings <= 90, `${gap}. That is dinner, and you were about to buy it for someone else.`],
    ["b-rent", f.savings >= 200, `${gap} is not a markup. It is a second product, and you never get it.`],
    ["b-hundred", f.savings >= 100 && f.savings < 400, `Friendships have ended over less than ${gap}.`],
    ["b-snack", f.savings < 20, "Tiny product. Enormous appetite."],
  ];
  const always: [string, string][] = [
    ["b-shame", "Nice product. Shame about the price."],
    ["b-rest", `The first ${there} is the product. Ask them what the rest is.`],
    ["b-face", "Somebody typed that number with a straight face."],
    ["b-tab", "Close the tab. Slowly. Let it watch you leave."],
    ["b-holiday", "Your money was packing for a holiday. You were not invited."],
    ["b-math", "They did the math and hoped you would not."],
    ["b-help", "Somewhere, someone is paying this right now. Send help."],
    ["b-reward", `Keep the ${gap}. Consider it your fee for being suspicious.`],
    ["b-creative", "The price is the most creative thing about it."],
    ["b-treat", "Treat yourself, they said. Look who was getting treated."],
    ["b-course", "If this price were a person, it would sell you a course."],
    ["b-wallet", "Card back in the wallet. Good. Now breathe."],
    ["b-future", `Your future self just found ${gap} in an old jacket.`],
    ["b-silence", `Ask them where the other ${gap} goes. Enjoy the silence.`],
    ["b-rude", "A price can be perfectly legal and still be rude."],
    ["b-embarrassed", "One of these prices is embarrassed to be seen with the other."],
    ["b-friend", "Show this to whoever told you it was worth it."],
    ["b-annoyed", "It is the same thing. We checked, so you can be annoyed properly."],
    ["b-love", "Love it? Buy it. Just not at that price."],
    ["b-nerve", "The only premium material here is the nerve."],
    ["b-dream", "They priced the dream. We priced the thing."],
    ["b-aloud", "Say both numbers out loud, one after the other. Good, isn't it?"],
    ["b-font", "That is a lot of money for a nice font."],
    ["b-view", "A markup this tall should come with a view."],
    ["b-refund", "Fastest refund of your life. You never paid it."],
    ["b-group", "The group chat needs to see this."],
    ["b-bank", "Your bank sends its regards."],
    ["b-score", "Curiosity one, checkout nil."],
    ["b-taste", "You have good taste. They were counting on it."],
    ["b-nearly", "Be honest. You nearly did."],
    ["b-asking", "Nobody is stealing. They are only asking, very loudly."],
    ["b-lights", "Same product with the lights on."],
    ["b-story", "Take away the story and it costs less. We took away the story."],
    ["b-luxury", "Luxury is when it feels expensive. This is just expensive."],
    ["b-applause", "A round of applause for whoever got away with this until today."],
    ["b-gravity", "What goes up must be explained."],
    ["b-twin", "It has a twin, and the twin has manners."],
    ["b-dare", "We would love to hear them explain this one."],
    ["b-robin", "Consider this one taken back."],
    ["b-secret", "It was never a secret. It was one search away."],
  ];
  return [...own.filter(([, when]) => when).map(([id, , say]) => ({ id, say, own: true })), ...always.map(([id, say]) => ({ id, say }))];
}

function overpriced(f: VoiceFacts): Remark[] {
  const gap = usd(f.savings);
  const cents = Math.round(f.retailPrice * 100) % 100;
  const twins = f.samePhoto ?? [];
  const own: [string, unknown, string][] = [
    ["o-cent", cents >= 95 && !f.retailOriginal && !f.priceTyped, "They gave you a cent off and thought you would not look at the rest."],
    ["o-photo", twins.length >= 1, "Same photo as the cheaper one. Slightly higher opinion of it."],
    ["o-shelf", f.priceTyped, "Show them the other price. Politely. It works more often when you smile."],
    ["o-floor", f.savings < 25, `You would pick ${gap} up off the pavement. This is easier.`],
    ["o-coffee", f.savings >= 4 && f.savings < 12, `${gap}. That is a coffee, and they would like you to buy them one.`],
    ["o-tip", f.savings >= 5, `If the ${gap} is a tip, was the service that good?`],
    ["o-half", f.markup >= 40 && f.markup < 60, "About half as much again. For about half a reason."],
  ];
  const always: [string, string][] = [
    ["o-nudge", "Not robbery. More of a nudge."],
    ["o-hopeful", `They are feeling ${gap} hopeful today.`],
    ["o-rich", "A bit rich. The price, that is."],
    ["o-also", "You could pay it. You could also not."],
    ["o-school", "This price went to a private school."],
    ["o-rounded", "Somebody rounded up and forgot to stop."],
    ["o-worse", "We have seen worse. That is no reason to pay it."],
    ["o-door", `This is how ${gap} leaves the house without saying goodbye.`],
    ["o-trick", "Nobody goes broke on one of these. They go broke on ten."],
    ["o-shrugs", "Small enough to shrug at. Shrugs add up."],
    ["o-politely", "Worth arguing about. Nicely."],
    ["o-version", `There is a version of today where you keep ${gap}.`],
    ["o-heels", "This price is wearing heels."],
    ["o-ask", "Ask them to do better. People forget they can ask."],
    ["o-hurry", "Fine if you are in a hurry. Are you in a hurry?"],
    ["o-convenience", "Call it a convenience fee. Was it convenient?"],
    ["o-not-the", "It is a price. It is not the price."],
    ["o-street", `People cross the street for ${gap}. You only have to scroll.`],
    ["o-confident", "The price woke up confident."],
    ["o-cheeky", "Cheeky. That is the word we settled on."],
    ["o-knowing", "Pay it knowing, or do not pay it."],
    ["o-soft", "Yes to the product. Let's talk about the number."],
    ["o-friendlier", "There is another tag on this. It is friendlier."],
    ["o-ambitious", "Good product. Ambitious number."],
    ["o-optional", `The last ${gap} is optional. Nobody mentions that.`],
    ["o-suggestion", "Think of the price as an opening offer."],
    ["o-garnish", "The product is the meal. The rest is garnish."],
    ["o-mirror", "A small price, standing in a tall mirror."],
    ["o-maybe", "Straight to the maybe pile."],
    ["o-raise", "The price gave itself a raise. You can say no to raises."],
    ["o-decision", "Now it is a decision and not an accident."],
    ["o-toe", "One toe over the line. We noticed the toe."],
  ];
  return [...own.filter(([, when]) => when).map(([id, , say]) => ({ id, say, own: true })), ...always.map(([id, say]) => ({ id, say }))];
}

function fair(f: VoiceFacts): Remark[] {
  const twins = f.samePhoto ?? [];
  const own: [string, unknown, string][] = [
    ["f-cheaper", f.savings < 0, "Cheaper here than the other place we found. Go, before they notice."],
    ["f-same", Math.abs(f.savings) < 1, "Two shops, practically one price. Almost romantic."],
    ["f-photo", twins.length >= 1, "Same photo, same price. Somebody forgot to be greedy."],
    ["f-shelf", f.priceTyped, "Take it to the counter with your head held high."],
  ];
  const always: [string, string][] = [
    ["f-angry", "We looked for something to be angry about and came back with nothing."],
    ["f-awkward", "Well, this is awkward. It is a good price."],
    ["f-wait", "Buy it. Go on. We will wait."],
    ["f-grand", "An honest price. Tell your grandchildren."],
    ["f-could", "They could have. They did not."],
    ["f-conscience", "Somebody priced this with a conscience."],
    ["f-villain", "No villain in this one."],
    ["f-kind", "Our least viral card. Our favourite kind."],
    ["f-frame", "The seller may frame this."],
    ["f-luck", "You have excellent instincts. Or excellent luck."],
    ["f-swing", "We came in swinging and hit nothing."],
    ["f-economy", "A normal price. In this economy."],
    ["f-suspicious", "Suspiciously reasonable. We looked for the catch."],
    ["f-pitchfork", "You can put the pitchfork down."],
    ["f-notes", "No notes."],
    ["f-respect", "This is what respect looks like on a price tag."],
    ["f-shrug", "The machine shrugged. That is high praise."],
    ["f-nice", "Be nice to this shop. There should be more of them."],
    ["f-tabs", "You can stop opening tabs now."],
    ["f-work", "If every price looked like this, we would be out of work."],
    ["f-boring", "Boring, in the best way a price can be."],
    ["f-behaviour", "Go ahead. Reward good behaviour."],
    ["f-twist", "The twist is that there is no twist."],
    ["f-sleep", "Buy it and sleep well."],
    ["f-paranoid", "You were right to check. You were also right to want it."],
    ["f-rare", "Rare. Take a picture."],
    ["f-handshake", "This price would look you in the eye and shake your hand."],
    ["f-deserve", "Pay them. They earned it."],
  ];
  return [...own.filter(([, when]) => when).map(([id, , say]) => ({ id, say, own: true })), ...always.map(([id, say]) => ({ id, say }))];
}

/**
 * A closest match is not proven identical (the card says so under the line),
 * so nothing here may say it is, call the price the lowest there is, or
 * promise it is in stock. An exact match nobody asked a verdict on may.
 */
function finder(f: VoiceFacts): Remark[] {
  const price = usd(f.wholesalePrice);
  const at = f.platform ? ` on ${f.platform}` : "";
  const lines: [string, string][] = f.matchConfidence === "exact" ? [
    ["x-same", "Same product. The best price we found for it."],
    ["x-more", "If anyone asks more than this, ask them why."],
    ["x-found", `Found it${at}. You can stop looking.`],
    ["x-number", `Remember this number: ${price}. Now go shopping.`],
    ["x-pocket", "Keep this in your pocket for the next shop that tries."],
    ["x-start", "Start here. Pay more only for a reason."],
    ["x-homework", "Your homework is done. You are welcome."],
    ["x-line", `${price} is the line. Anything above it owes you an explanation.`],
  ] : [
    ["c-photos", "Hold the photos side by side before you decide."],
    ["c-cousin", `Could be its twin. Could be its cousin. ${price} either way.`],
    ["c-explain", "If yours costs more, let it explain why."],
    ["c-compare", "Now you have something to compare against."],
    ["c-details", `Closest one we found${at}. Check the size, the material, the seller.`],
    ["c-reason", `We would want a reason to pay more than ${price}.`],
    ["c-start", "Start here. Go up only for a reason."],
    ["c-birth", "Separated at birth? You be the judge."],
    ["c-questions", "Near enough to ask questions."],
    ["c-bookmark", "Keep this one open while you look at the other."],
    ["c-zoom", "Zoom in. The difference, if there is one, is in the details."],
    ["c-double", "A very good double. Look twice."],
    ["c-lineup", `Picked out of a line up${at}. Take a proper look.`],
    ["c-doubt", "We are not certain, so we will not pretend. Look for yourself."],
    ["c-name", `If the difference is only a name, the name costs whatever is above ${price}.`],
    ["c-eyes", "The machine got you this close. Your eyes do the rest."],
  ];
  return lines.map(([id, say]) => ({ id, say }));
}

/** A visual match is a match on looks and shape: the card says so, and its line may not say more. */
const sure = (f: VoiceFacts, remarks: Remark[]) =>
  f.matchConfidence === "likely" ? remarks.filter((r) => !/\bsame (thing|product)\b|\btwin\b/i.test(r.say)) : remarks;

export function remarksFor(f: VoiceFacts): Remark[] {
  switch (f.verdict) {
    case "HIGH_MARKUP": return sure(f, busted(f));
    case "OVERPRICED": return sure(f, overpriced(f));
    case "FAIR": return sure(f, fair(f));
    default: return finder(f);
  }
}

// FNV-1a: one letter's difference gives an unrelated number, so two scans a
// cent apart do not get neighbouring lines.
function seedOf(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/**
 * The line for one scan. `recent` is what the last cards said, newest first:
 * a line in it is passed over as long as another is left, oldest first when
 * none is. Lines that play on this scan's own facts come first more often than
 * not, because they are the ones nobody could have written in advance.
 */
export function pickRemark(f: VoiceFacts, recent: readonly string[] = [], salt = ""): Remark {
  const all = remarksFor(f);
  const fresh = all.filter((r) => !recent.includes(r.id));
  if (!fresh.length) return all.reduce((a, b) => (recent.indexOf(b.id) > recent.indexOf(a.id) ? b : a));
  const seed = seedOf(`${f.productTitle}|${f.retailPrice}|${f.wholesalePrice}|${salt}`);
  const own = fresh.filter((r) => r.own);
  const from = own.length && seed % 100 < 65 ? own : fresh;
  return from[Math.floor(seed / 100) % from.length];
}
