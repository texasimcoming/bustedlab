import Link from "next/link";

/** The end of every page: what we stand for, and every place there is to go. */
const GROUPS = [
  { title: "The scanner", links: [["Scan a product", "/"], ["How it works", "/#how"], ["The rules", "/#rules"], ["The Index", "/the-index"], ["The film", "/#film"], ["Unlimited, $4.99", "/#price"]] },
  { title: "The small print", links: [["Terms", "/terms"], ["Privacy", "/privacy"], ["DMCA", "/dmca"], ["Email us", "mailto:support@bustedlab.com"]] },
];

export default function SiteFooter({ line = true }: { line?: boolean }) {
  return (
    <footer className="site-footer" data-bare={line ? undefined : ""}>
      {line && <p className="foot-line"><span>The real price was hiding.</span> <span>Now you can see it.</span></p>}
      <div className="foot-groups">
        {GROUPS.map(g => (
          <div key={g.title}>
            <h2>{g.title}</h2>
            <ul>
              {g.links.map(([label, href]) => (
                <li key={href}>{href.startsWith("/") && !href.includes("#") ? <Link href={href}>{label}</Link> : <a href={href}>{label}</a>}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="foot-note">
        All markup data represents editorial analysis of publicly available listings for similar products. Results are market intelligence, not verified facts about specific products.
      </p>
    </footer>
  );
}
