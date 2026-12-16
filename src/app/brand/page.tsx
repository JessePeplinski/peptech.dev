import type { Metadata } from "next";
import Image from "next/image";
import { ArrowDownToLine, Download } from "lucide-react";
import palette from "../../../public/brand/palette.json";
import styles from "./brand.module.css";

const description =
  "Download Jesse Peplinski’s Pep Tech Dev logos, colors and usage guide for streams, video and web.";

export const metadata: Metadata = {
  title: "Pep Tech Dev brand kit",
  description,
  alternates: { canonical: "/brand" },
  openGraph: {
    title: "Pep Tech Dev brand kit",
    description,
    url: "/brand",
    images: ["/brand/avatar.png"],
  },
};

const assets = [
  ["logo-light", "Light backgrounds", "var(--foreground)"],
  ["mark", "Terminal P", "var(--surface-raised)"],
  ["avatar", "Profile image", "var(--surface-raised)"],
  ["mark-ink", "Ink mark", "var(--brand-orange)"],
  ["mark-white", "White mark", "var(--background)"],
];

function Files({ id, label }: { id: string; label: string }) {
  return (
    <span className={styles.files}>
      {["svg", "png"].map((ext) => (
        <a
          key={ext}
          download
          href={`/brand/${id}.${ext}`}
          aria-label={`Download ${label} as ${ext.toUpperCase()}`}
        >
          {ext.toUpperCase()} <ArrowDownToLine size={14} aria-hidden />
        </a>
      ))}
    </span>
  );
}

export default function BrandPage() {
  return (
    <div className={styles.kit}>
      <div className={styles.intro}>
        <div>
          <p className={styles.kicker}>Pep Tech Dev / Identity</p>
          <h1>
            Brand kit<span>.</span>
          </h1>
          <p>
            Logos, colors and usage notes for Jesse Peplinski’s streams and
            videos.
          </p>
        </div>
        <a className={styles.download} href="/brand/pep-tech-dev.zip" download>
          <Download size={19} aria-hidden /> Download kit <small>ZIP</small>
        </a>
      </div>
      <section aria-label="Logo downloads">
        <figure>
          <div className={styles.hero}>
            <div className={styles.guides}>
              <Image
                src="/brand/logo-dark.svg"
                alt="Pep Tech Dev"
                width={752}
                height={100}
                priority
              />
            </div>
          </div>
          <figcaption>
            Dark backgrounds <Files id="logo-dark" label="Dark backgrounds" />
          </figcaption>
        </figure>
        <div className={styles.assets}>
          {assets.map(([id, label, background]) => (
            <figure key={id}>
              <div className={styles.sample} style={{ background }}>
                <Image
                  src={`/brand/${id}.svg`}
                  alt=""
                  width={id === "logo-light" ? 752 : 100}
                  height={100}
                />
              </div>
              <figcaption>
                {label}
                <Files id={id} label={label} />
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section className={styles.section}>
        <div className={styles.row}>
          <h2>Color palette</h2>
          <span className={styles.files}>
            <a href="/brand/colors.css" download>
              CSS <ArrowDownToLine size={14} aria-hidden />
            </a>
            <a href="/brand/palette.json" download>
              JSON <ArrowDownToLine size={14} aria-hidden />
            </a>
          </span>
        </div>
        <ul className={styles.swatches}>
          {palette.map(({ name, hex, use }) => (
            <li key={hex}>
              <div style={{ background: hex }} />
              <strong>{name}</strong> <code>{hex}</code>
              <p>{use}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.section}>
        <h2>Using the identity</h2>
        <div className={styles.notes}>
          <div>
            <h3>Logo placement</h3>
            <p>
              Leave a quarter of the mark’s height clear on all sides. Below 180
              px wide, use the mark alone. Keep it at least 24 px wide.
            </p>
          </div>
          <div>
            <h3>Type and captions</h3>
            <p>
              Use Inter Bold for titles, Inter Regular for copy and monospace
              for code. Highlight the current word in orange over outlined white
              captions.
            </p>
          </div>
          <div>
            <h3>Channel identity</h3>
            <p>
              Use Pep Tech Dev for Jesse’s channel. Keep the pink and blue Vibe
              Boys identity for the shared show with Brent.
            </p>
          </div>
        </div>
        <a className={styles.guide} href="/brand/usage.md" download>
          Download usage notes <ArrowDownToLine size={15} aria-hidden />
        </a>
      </section>
    </div>
  );
}
