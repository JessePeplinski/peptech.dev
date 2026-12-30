import type { Metadata } from "next";
import { siteMeta } from "@/lib/seo";
import Recap from "./recap";

const title = "Our year on Twitch · Pep Tech Dev Wrapped 2026";
const description =
  "I started streaming to build things with Brent. Then you all showed up. Relive the year and find your name in the credits.";
const preview = {
  url: "/wrapped/social-2026.png",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: "Pep Tech Dev’s 2026 Twitch recap. A pixel heart glows on a retro monitor beside 45,350 messages and 470 chatters.",
};

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/wrapped" },
  openGraph: {
    title,
    description,
    url: "/wrapped",
    type: "website",
    siteName: siteMeta.name,
    images: [preview],
  },
  twitter: {
    card: "summary_large_image",
    site: siteMeta.handle,
    creator: siteMeta.handle,
    title,
    description,
    images: [preview],
  },
  robots: { index: false, follow: false },
};

export default function Wrapped() {
  return <Recap />;
}
