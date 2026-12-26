import type { Metadata } from "next";

// The page itself runs in the browser, so what search engines are told about it lives here.
export const metadata: Metadata = {
  title: "Sign in",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
