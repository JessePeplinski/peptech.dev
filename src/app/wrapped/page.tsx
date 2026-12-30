import type { Metadata } from "next";
import Recap from "./recap";

const title = "Our year in chat · 2026 Twitch Wrapped";
const description =
  "From my first stream with Brent to 45,350 messages. A thank-you to the Pep Tech Dev community.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/wrapped" },
  openGraph: {
    title,
    description,
    url: "/wrapped",
    images: ["/wrapped/heart.webp"],
  },
  twitter: {
    card: "summary",
    title,
    description,
    images: ["/wrapped/heart.webp"],
  },
  robots: { index: false, follow: false },
};

export default function Wrapped() {
  return <Recap />;
}
