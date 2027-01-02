"use client";

import { useRef, useState, useEffect } from "react";
import VerdictCard, { VerdictData, VerdictType, CardMode, MatchConfidence } from "@/components/VerdictCard";
import CardFinish, { savedFinish, type Finish } from "@/components/CardFinish";
import SoundToggle from "@/components/SoundToggle";
import { Brand } from "@/components/SiteNav";
import EvidencePanel from "@/components/EvidencePanel";
import OfferCompare from "@/components/OfferCompare";
import SamePhoto from "@/components/SamePhoto";
import MatchIt from "@/components/MatchIt";
import YourFilm from "@/components/YourFilm";
import { canFilm } from "@/lib/your-film";
import WarnNext from "@/components/WarnNext";
import { untrueListPrice } from "@/lib/offer-facts";
import { matchProof, warnComment } from "@/lib/match-request";
import type { OfferFacts } from "@/lib/offer-facts";
import type { ScanEvidence } from "@/lib/live-events";
import { track } from "@/lib/track";
import { conversionNote, shareCaption } from "@/lib/verdict-copy";

interface ScanResult {
  found: boolean;
  shippingNote?: string;
  priceNote?: string;
  /** What each shop states about delivery, returns and reviews. */
  offers?: { asking?: OfferFacts; found?: OfferFacts };
  /** What was searched, compared and ruled out. Missing on answers cached before it was recorded. */
  evidence?: ScanEvidence;
  /** Present once the verdict has a permanent record in the ledger. */
  scanId?: string | null;
  /** The line on the card. */
  remark?: string;
  /** What a "wrong product" report is filed against: the ledger id, or a reference for this answer. */
  scanRef?: string;
  mode: CardMode;
  matchConfidence: MatchConfidence;
  priceSource: "screenshot" | "estimated" | "shopping";
  sourceProduct: {
    title: string; price: number; currency: string;
    imageUrl: string; productUrl: string; affiliateUrl: string;
    linkIsDirect?: boolean;
    /** The link can earn us a commission: said beside the button. */
    linkPays?: boolean;
    platform: string;
  };
  analysis: {
    retailEstimate: number; markup: number;
    verdict: VerdictType;
    savings: number; savingsPercent: number;
    confidence: "high" | "medium" | "low";
    retailSource: "screenshot" | "estimated" | "shopping";
    retailOriginal?: { amount: number; currency: string; rate: number; asOf: string };
    /** The asking price was typed in by the person scanning. */
    priceTyped?: boolean;
  };
}

export default function ResultsPage({
  result, onReset, isPaid, onUpgrade, onUpgradeIntent, checkoutAvailable,
}: {
  result: ScanResult;
  onReset: () => void;
  isPaid: boolean;
  onUpgrade: () => void;
  /** False once a checkout could not be opened, so a tap on the button is answered here. */
  checkoutAvailable: boolean;
  // A pointer or focus on the upgrade button, so the checkout script can be
  // fetched before the click lands.
  onUpgradeIntent?: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  // Read before the first paint: this page only ever renders in the browser
  // (page.tsx loads it with ssr: false), so there is no server render to
  // agree with, and starting from a guess drew the phone card on a desktop
  // for one frame before swapping it.
  const [isMobile, setIsMobile] = useState(() => typeof window === "undefined" || window.innerWidth < 600);
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 600);
    // The previous version registered the listener but never ran the check,
    // so a desktop visitor got the compact phone card until they happened to
    // resize the window. Every scan on every desktop rendered the wrong
    // layout: smaller verdict type, tighter padding, a shorter photo.
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  // The result screen actually rendered: the step between the server
  // finishing a scan and anyone seeing it.
  useEffect(() => { track("result_shown"); }, []);
  // "Wrong product? Tell us": one report per result, recorded against the
  // scan (see /api/wrong-product). The link stays outside the card, so it is
  // never in a saved or shared image.
  const [reported, setReported] = useState(false);
  const [matching, setMatching] = useState(false);
  const [filming, setFilming] = useState(false);
  const reportWrongProduct = () => {
    if (reported) return;
    setReported(true);
    const scanRef = result.scanId || result.scanRef;
    if (!scanRef) return;
    fetch("/api/wrong-product", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scanId: scanRef, mode, confidence: matchConfidence }),
      keepalive: true,
    }).catch(() => {});
  };
  // The card they keep: the colour one or the black one. It turns over once
  // when they switch, so the change is seen as a second card.
  const [finish, setFinish] = useState<Finish>(savedFinish);
  const pickFinish = (next: Finish) => {
    if (next === finish) return;
    setFinish(next);
    setSaved(false);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      cardRef.current?.animate(
        [{ transform: "perspective(1100px) rotateY(-86deg)" }, { transform: "perspective(1100px) rotateY(0deg)" }],
        { duration: 420, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" },
      );
    }
  };
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const { sourceProduct: sp, analysis: an, mode, matchConfidence } = result;

  // Stable for the life of this result. Computed during render, it changed
  // on every re-render, so the id printed on the card was different from the
  // one in the image a person saved a second later.
  const [scanId] = useState(() => `SCAN #${Date.now().toString(36).toUpperCase()}`);
  // Pinned once, when this result first rendered. The card stamps itself with
  // this rather than reading the clock on every render, so the time printed on
  // the card and the time baked into the saved PNG are the same time.
  const [resolvedAt] = useState(() => Date.now());

  const verdictData: VerdictData = {
    verdict: an.verdict,
    mode,
    matchConfidence,
    retailPrice: an.retailEstimate,
    wholesalePrice: sp.price,
    markup: an.markup,
    savings: an.savings,
    productTitle: sp.title || "Product identified",
    productImageUrl: sp.imageUrl || undefined,
    productUrl: sp.productUrl || undefined,
    platform: sp.platform || undefined,
    retailSource: an.retailSource,
    retailOriginal: mode === "VERDICT" ? an.retailOriginal : undefined,
    priceTyped: mode === "VERDICT" && an.priceTyped,
    remark: result.remark,
    confidence: an.confidence,
    scanId,
    recordedAt: resolvedAt,
    isDemo: false,
  };

  // The card as a canvas, at 3x. html2canvas is loaded on first use.
  const captureCard = async (): Promise<HTMLCanvasElement | null> => {
    const { default: html2canvas } = await import("html2canvas");
    if (!cardRef.current) return null;
    // Wait for web fonts to finish loading before capture. Without this,
    // a capture that races the font load falls back to a system font for
    // that frame, producing a shared image with different typography
    // than what the visitor is actually looking at on screen.
    if (typeof document !== "undefined" && document.fonts?.ready) {
      await document.fonts.ready;
    }
    // The text offset html2canvas used to add to every saved card is fixed
    // in globals.css (search "html2canvas"): it measures fonts in the live
    // page, so an option here cannot reach it.
    return html2canvas(cardRef.current, {
      backgroundColor: "#050409", scale: 3, useCORS: true, allowTaint: true, logging: false,
    });
  };

  const toPng = (canvas: HTMLCanvasElement, name: string) => new Promise<File | null>(resolve => {
    canvas.toBlob(blob => resolve(blob ? new File([blob], name, { type: "image/png" }) : null), "image/png");
  });

  const generateCardImage = async (): Promise<File | null> => {
    try {
      const card = await captureCard();
      return card ? toPng(card, "bustedlab-verdict.png") : null;
    } catch {
      return null;
    }
  };

  // The Stories export: 1080 x 1920, the size Instagram and TikTok stories
  // use, so the card is not letterboxed into a square or cropped. The card
  // sits on the page colour and nothing else: it already carries the address.
  // It stays inside the middle 1,400 pixels, clear of what both apps lay over
  // the top and the bottom of a story.
  const generateStoryImage = async (): Promise<File | null> => {
    try {
      const card = await captureCard();
      if (!card) return null;
      const W = 1080, H = 1920;
      const story = document.createElement("canvas");
      story.width = W; story.height = H;
      const ctx = story.getContext("2d");
      if (!ctx) return null;
      ctx.fillStyle = "#050409";
      ctx.fillRect(0, 0, W, H);
      const cardW = 920;
      const cardH = Math.round(card.height * (cardW / card.width));
      const maxCardH = 1400;
      const scale = cardH > maxCardH ? maxCardH / cardH : 1;
      const drawW = Math.round(cardW * scale), drawH = Math.round(cardH * scale);
      const x = Math.round((W - drawW) / 2);
      const y = Math.round((H - drawH) / 2) - 40;
      ctx.drawImage(card, x, y, drawW, drawH);

      return toPng(story, "bustedlab-verdict-story.png");
    } catch {
      return null;
    }
  };

  // Saves an image the way each platform allows: the share sheet on phones
  // (which is how an image reaches the camera roll on iOS), a download
  // everywhere else.
  const saveImage = async (file: File) => {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "BustedLab Verdict" });
        return;
      } catch { /* user cancelled or not supported, fall through to download */ }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSave = async () => {
    // Counted on the tap, like share_tapped: whether the image then reaches
    // the camera roll is invisible to the page.
    track("card_saved");
    setSaving(true);
    try {
      const file = await generateCardImage();
      if (file) {
        await saveImage(file);
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (e) {
      console.error(e);
    }
    setSaving(false);
  };

  const [storySaving, setStorySaving] = useState(false);
  const handleStory = async () => {
    track("story_saved");
    setStorySaving(true);
    try {
      const file = await generateStoryImage();
      if (file) await saveImage(file);
    } catch (e) {
      console.error(e);
    }
    setStorySaving(false);
  };

  // The permanent address for this verdict. Present only when the ledger write
  // succeeded, so a share never points at a page that does not exist.
  // Tagged ?ref=share, so a visit that arrives on it counts for the share
  // loop wherever it was posted (src/lib/source.ts). The tag carries nothing
  // about who shared it.
  const permalink = result.scanId
    ? `${typeof window === "undefined" ? "https://bustedlab.com" : window.location.origin}/scan/${result.scanId}?ref=share`
    : "https://bustedlab.com/?ref=share";

  // What travels with the card: see shareCaption in src/lib/verdict-copy.ts.
  // The URL is the part that matters. Sharing only a PNG was a dead end: an
  // image cannot be clicked, indexed or attributed, so every repost leaked its
  // audience. The link travels with the image and lands on this exact verdict.
  const shareText = shareCaption({
    mode, savings: an.savings, markup: an.markup, wholesalePrice: sp.price, hasPermalink: !!result.scanId, verdict: an.verdict, exact: matchConfidence === "exact",
  });

  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);

  const handleShare = async () => {
    // Counted on the tap, not on completion. Whether the share sheet is then
    // confirmed or dismissed is invisible to the page on every platform, so
    // counting "completed shares" would mean counting nothing at all. This
    // measures intent to share, which is the number the growth loop turns on.
    track("share_tapped");
    setSharing(true);
    try {
      // Try sharing the actual image file first
      const file = await generateCardImage();
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: "BustedLab",
            text: shareText,
            url: permalink,
          });
          setSharing(false);
          return;
        } catch { /* cancelled, fall through */ }
      }

      // Fallback: share the link on its own. Still an entry point.
      if (navigator.share) {
        try {
          await navigator.share({ title: "BustedLab", text: shareText, url: permalink });
          setSharing(false);
          return;
        } catch { /* fall through to clipboard */ }
      }

      // Last resort: copy to clipboard
      await navigator.clipboard.writeText(`${shareText} ${permalink}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch { /* ignore */ }
    setSharing(false);
  };

  const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const filmed = mode === "VERDICT" && canFilm({ verdict: an.verdict, asking: an.retailEstimate, found: sp.price, image: sp.imageUrl });
  const isUnresolved = mode === "UNRESOLVED";
  // A price nobody can open is a claim nobody can check. Some records come
  // back without a link of their own, and then the way to it is a search for
  // that exact listing, labelled as one.
  const searchLink = !sp.affiliateUrl || sp.linkIsDirect === false;
  const sourceHref = sp.affiliateUrl || (sp.title ? `https://www.google.com/search?q=${encodeURIComponent(`${sp.title} ${sp.platform || ""}`.trim())}` : "");

  // Every price this product was measured at, the found one once.
  const twins = result.evidence?.samePhoto ?? [];
  const elsewhere = twins.some((t) => t.price === sp.price) ? twins.map((t) => t.price) : [sp.price, ...twins.map((t) => t.price)];
  const proof = matchProof({
    mode, verdict: an.verdict, matchConfidence, title: sp.title || "", image: sp.imageUrl, platform: sp.platform,
    link: sp.productUrl, linkIsDirect: sp.linkIsDirect, asking: an.retailEstimate, found: sp.price, original: an.retailOriginal,
    deliveryFee: result.offers?.found?.deliveryFee, at: resolvedAt,
  });

  return (
    <main style={{ position: "relative", zIndex: 1, minHeight: "100vh", paddingBottom: "40px", fontFamily: "var(--font-sans), sans-serif" }}>
      <div className="page-light" aria-hidden="true" />
      <nav className="site-nav">
        <Brand />
        {/* Sized so the labelled sound toggle and this button fit beside the
            wordmark on a 390px phone without wrapping. */}
        <div className="nav-right nav-result">
          <SoundToggle />
          <button onClick={onReset} className="nav-menu nav-keep">
            {/* One label for every result: a no-match ends in its own full
                "Try another scan" button, and the longer label pushed the
                nav past the edge of a 390px phone. */}
            Scan another
          </button>
        </div>
      </nav>

      <div className="res" data-wide={!isUnresolved || undefined}>
        <div className="res-card">
        <div style={{ marginBottom: "12px" }}>
          <VerdictCard data={verdictData} animate={true} compact={isMobile} finish={finish} cardRef={cardRef} sound />
        </div>
        {!isUnresolved && <CardFinish data={verdictData} finish={finish} onPick={pickFinish} />}

        {/* No product was shown on a no-match card, so there is nothing to
            call the wrong product. */}
        {!isUnresolved && (
        <p style={{ textAlign: "center", margin: "2px 0 8px", fontSize: "12px", lineHeight: "1.5", position: "relative", zIndex: 1 }}>
          {reported ? (
            <span style={{ color: "var(--text-2)" }} role="status">Thanks, noted.</span>
          ) : (
            <button
              type="button"
              onClick={reportWrongProduct}
              style={{ background: "none", border: "none", padding: "10px 6px", cursor: "pointer", fontSize: "12px", color: "var(--text-2)", textDecoration: "underline", fontFamily: "var(--font-sans), sans-serif" }}
            >
              Wrong product? Tell us
            </button>
          )}
        </p>
        )}

        {!isUnresolved && (
          <>
            {/* Its own layer: the card above is positioned, so its drop shadow
                otherwise paints on top of this row and greys the buttons out. */}
            <div className="res-actions">
              <button onClick={handleSave} disabled={saving} className={mode === "VERDICT" ? "btn-primary" : "btn-ghost"} style={{ flex: 1, padding: "15px 8px", whiteSpace: "nowrap", borderRadius: "14px", fontSize: "15px", opacity: saving ? 0.6 : 1 }}>
                {saving ? "Saving..." : saved ? "Saved" : "Save to photos"}
              </button>
              {/* 9:16, for Stories. */}
              <button onClick={handleStory} disabled={storySaving} aria-label="Save for Stories" className="btn-ghost" style={{ padding: "15px 14px", borderRadius: "14px", fontSize: "14px", fontWeight: 550, cursor: storySaving ? "default" : "pointer", opacity: storySaving ? 0.5 : 1, whiteSpace: "nowrap" }}>
                {storySaving ? "Saving..." : "Stories"}
              </button>
              <button onClick={handleShare} disabled={sharing} className="btn-ghost" style={{ padding: "15px 16px", borderRadius: "14px", fontSize: "14px", fontWeight: 550, color: copied ? "#10d9a0" : undefined, borderColor: copied ? "rgba(16,217,160,0.3)" : undefined, cursor: sharing ? "default" : "pointer", opacity: sharing ? 0.5 : 1 }}>
                {sharing ? "One moment" : copied ? "Copied" : "Share"}
              </button>
            </div>
            {filmed && (
              <button type="button" className="own-open" onClick={() => setFilming(true)}>
                <span className="own-thumb" style={{ backgroundImage: `url("${sp.imageUrl}")` }} aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                </span>
                <span><b>{an.verdict === "HIGH_MARKUP" ? "Watch it get busted" : "Watch the price get cut"}</b>Ten seconds, starring this one. Yours to post.</span>
              </button>
            )}
            {!isPaid && result.scanId && <p className="res-friend">When a friend opens what you share and scans something, you get a free scan back.</p>}
          </>
        )}
        </div>

        <div className="res-rest">
        {isUnresolved ? (
          // A no-match is the one result with nothing to do on it, so it
          // ends in the next step rather than in a dead end: the retry used
          // to live only in the nav corner.
          <div style={{ textAlign: "center", padding: "8px 0 20px" }}>
            <p style={{ fontSize: "15px", color: "var(--text-2)", lineHeight: "1.5", margin: "0 4px 20px", textWrap: "balance" }}>
              A sharp picture with the product in the middle works best. So does a link to the product&apos;s own page.
            </p>
            <button onClick={onReset} className="btn-primary" style={{ width: "100%", padding: "16px", borderRadius: "14px", fontSize: "16px" }}>
              Scan another
            </button>
            {result.evidence && <div style={{ textAlign: "left", marginTop: "20px" }}><EvidencePanel evidence={result.evidence} matched={false} /></div>}
          </div>
        ) : (
          <>
            <OfferCompare offers={result.offers} prices={mode === "VERDICT" ? { asking: an.retailEstimate, found: sp.price } : undefined}
              crossedOut={mode === "VERDICT" ? untrueListPrice(result.offers?.asking, an.retailEstimate, elsewhere) : undefined} shops={elsewhere.length} />

            {result.evidence?.samePhoto && (
              <SamePhoto shops={result.evidence.samePhoto} asking={an.retailSource === "screenshot" ? an.retailEstimate : undefined} image={sp.imageUrl} />
            )}

            {sourceHref && (
                <a
                  href={sourceHref}
                  target="_blank"
                  rel={sp.linkPays ? "noopener sponsored" : "noopener noreferrer"}
                  onClick={() => track("deal_opened")}
                  className={mode === "VERDICT" ? "btn-ghost res-go" : "btn-primary res-go"}
                >
                  {mode === "VERDICT" ? `${searchLink ? "Search for it" : "See it"} at $${sp.price.toFixed(2)}` : (
                    <>
                      {searchLink ? "Search this listing" : "Go to this price"}
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M7 17L17 7M17 7H9M17 7V15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </>
                  )}
                </a>
            )}
                {sp.linkPays && <p className="pays">If you buy there, we may earn a commission. It never changes a verdict.</p>}
                {mode === "VERDICT" && an.retailOriginal && (
                  <p style={{ fontSize: "13px", color: "var(--text-2)", textAlign: "center", lineHeight: "1.5", textWrap: "balance" }}>
                    {conversionNote(an.retailOriginal)}
                  </p>
                )}
                {mode === "VERDICT" && an.priceTyped && (
                  <p style={{ fontSize: "13px", color: "var(--text-2)", textAlign: "center", lineHeight: "1.5", textWrap: "balance" }}>
                    Asking price typed in by you.
                  </p>
                )}
                {result.priceNote && (
                  <p style={{ fontSize: "13px", color: "var(--text-2)", textAlign: "center", lineHeight: "1.5", textWrap: "balance" }}>
                    {result.priceNote}
                  </p>
                )}
                {result.shippingNote && (
                  <p style={{ fontSize: "13px", color: "var(--text-2)", textAlign: "center", lineHeight: "1.5", textWrap: "balance" }}>
                    {result.shippingNote}
                  </p>
                )}

            {proof && (
              <button type="button" className="record-link match-open" onClick={() => setMatching(true)}>
                <b>Make them match it.</b>
                <span>Hold up the proof, or send it. The worst they can say is no.</span>
              </button>
            )}

            {/* A price somebody typed in is theirs to say, not ours to hand out. */}
            {proof && !an.priceTyped && <WarnNext comment={warnComment(proof, resolvedAt)} scanId={result.scanId} />}

            {result.scanId && (
              <a
                href={`/scan/${result.scanId}`}
                className="record-link"
              >
                <b>{mode !== "VERDICT" ? "Keep this one." : an.verdict === "FAIR" ? "On the record." : "Worth it, or a rip-off?"}</b>
                <span>{mode !== "VERDICT" ? "It has its own page. Come back to it, or send it to someone."
                  : an.verdict === "FAIR" ? "They played it straight, and now it says so. Open the page."
                  : "Vote on its page. The count shows once you have."}</span>
              </a>
            )}

            {result.evidence && <EvidencePanel evidence={result.evidence} matched={result.matchConfidence !== "unverified"} />}

            {!isPaid && (
              <div className="after-scan">
                <p>Everything you buy, checked first.</p>
                <p>$4.99, once.</p>
                <button onClick={onUpgrade} onPointerEnter={onUpgradeIntent} onPointerDown={onUpgradeIntent} onFocus={onUpgradeIntent} className="btn-ghost" style={{ padding: "13px 22px", borderRadius: "12px", fontSize: "14.5px" }}>
                  Get unlimited access
                </button>
                {!checkoutAvailable && (
                  <p role="status" style={{ fontSize: "13px", color: "#fbbf24", marginTop: "12px", lineHeight: "1.5" }}>
                    Checkout is temporarily offline. Free scans reset at midnight UTC.
                  </p>
                )}
              </div>
            )}
          </>
        )}

        <div style={{ marginTop: "24px", padding: "14px 16px", borderRadius: "14px", background: "rgba(255,255,255,0.02)", border: "1px solid var(--border)" }}>
          <p style={{ fontSize: "12px", color: "var(--text-3)", lineHeight: "1.6", marginBottom: "6px" }}>
            <strong style={{ color: "var(--text-2)" }}>About these prices:</strong> All pricing data shown reflects publicly available listings for similar or comparable products. Results are editorial market analysis, not verified statements about any specific product or brand.
          </p>
          <p style={{ fontSize: "12px", color: "var(--text-3)", lineHeight: "1.6" }}>
            <strong style={{ color: "var(--text-2)" }}>Affiliate links:</strong> Some outbound links may be affiliate links. Where they are, BustedLab may earn a commission at no additional cost to you.{" "}
            <a href="/terms" style={{ color: "var(--accent-bright)", textDecoration: "underline" }}>Terms</a>
            {" "}&middot;{" "}
            <a href="/privacy" style={{ color: "var(--accent-bright)", textDecoration: "underline" }}>Privacy</a>
          </p>
        </div>
        </div>
      </div>
      {filming && (
        <YourFilm onClose={() => setFilming(false)} facts={{
          image: sp.imageUrl || "", asking: an.retailEstimate, found: sp.price, askingText: money(an.retailEstimate), foundText: money(sp.price), write: money,
          markup: Math.round(an.markup), verdict: an.verdict === "HIGH_MARKUP" ? "HIGH_MARKUP" : "OVERPRICED", exact: matchConfidence === "exact", typed: an.priceTyped,
        }} />
      )}
      {matching && proof && <MatchIt proof={proof} scanId={result.scanId} facts={{ tie: result.evidence?.tie, samePhoto: result.evidence?.samePhoto, offers: result.offers }} onClose={() => setMatching(false)} />}
    </main>
  );
}
