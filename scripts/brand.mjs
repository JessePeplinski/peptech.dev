// Source artwork in 100-unit coordinates. Paths keep exports independent of fonts.
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile, utimes } from "node:fs/promises";
import sharp from "sharp";

const dir = "public/brand";
await mkdir(dir, { recursive: true });
const css = await readFile("src/app/globals.css", "utf8");
const palette = [
  ["Signal orange", "brand-orange", "Logo and active words"],
  ["Burnt orange", "brand-burnt", "Motion trails and gradients"],
  ["Midnight", "background", "Dark backgrounds and ink"],
  ["Frost", "foreground", "Headlines and captions"],
].map(([name, token, use]) => {
  const hex = css.match(
    new RegExp("--" + token + ":\\s*(#[0-9a-f]{6})", "i"),
  )?.[1];
  if (!hex) throw Error("Missing site color " + token);
  return { name, token, use, hex: hex.toUpperCase() };
});
const [orange, burnt, navy, white] = palette.map(({ hex }) => hex);

// Terminal P. The prompt is cut out so the background shows through.
function symbol(ink) {
  return `<path fill="${ink}" fill-rule="evenodd" d="M12 94V6H57C103 6 103 71 57 71H37V94ZM36 26L44 18L66 38.5L44 59L36 51L50 38.5Z"/>`;
}

const alphabet = {
  P: "M0 0H42L54 12V39L42 51H17V72H0ZM17 16V35H34L37 32V19L34 16Z",
  E: "M0 0H51V16H17V28H46V43H17V56H51V72H0Z",
  T: "M0 0H55V16H36V72H19V16H0Z",
  C: "M12 0H43L55 12V26H38V20L34 16H21L17 20V52L21 56H34L38 52V46H55V60L43 72H12L0 60V12Z",
  H: "M0 0H17V28H38V0H55V72H38V44H17V72H0Z",
  D: "M0 0H42L56 14V58L42 72H0ZM17 16V56H33L39 50V22L33 16Z",
  V: "M0 0H18L30 49L42 0H60L40 72H20Z",
};

function logo(ink, accent) {
  const letters = Array.from("PEPTECHDEV", (letter, i) => {
    const x = [0, 62, 121, 199, 262, 321, 385, 464, 529, 587][i];
    return `<path transform="translate(${x} 0)" fill="${i < 7 ? ink : accent}" d="${alphabet[letter]}"/>`;
  });
  return (
    symbol(accent) +
    `<g fill-rule="evenodd" transform="translate(136 16) skewX(-11) scale(.95)">${letters.join("")}</g>`
  );
}

const files = [];
async function emit(file, data) {
  const path = dir + "/" + file;
  await writeFile(path, data);
  // Fixed archive timestamps avoid churn when rebuilding identical assets.
  await utimes(path, 946684800, 946684800);
  files.push(file);
}
for (const [id, width, body] of [
  ["logo-dark", 752, logo(white, orange)],
  ["logo-light", 752, logo(navy, burnt)],
  ["mark", 100, symbol(orange)],
  ["mark-ink", 100, symbol(navy)],
  ["mark-white", 100, symbol(white)],
  [
    "avatar",
    100,
    `<rect width="100" height="100" fill="${navy}"/><g transform="translate(14 14) scale(.72)">${symbol(orange)}</g>`,
  ],
]) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 100" width="${width}" height="100"><title>Pep Tech Dev</title>${body}</svg>\n`;
  await emit(id + ".svg", svg);
  const size = width === 100 ? 1024 : 3008;
  await emit(
    id + ".png",
    await sharp(Buffer.from(svg), { density: 900 })
      .resize(size)
      .png()
      .toBuffer(),
  );
}
await emit("palette.json", JSON.stringify(palette, null, 2) + "\n");
await emit(
  "colors.css",
  ":root {\n" +
    palette.map((p) => "  --pep-" + p.token + ": " + p.hex + ";").join("\n") +
    "\n}\n",
);
await emit("usage.md", await readFile("src/app/brand/usage.md"));
const archive = execFileSync("zip", ["-X", "-q", "-", ...files], {
  cwd: dir,
  env: { ...process.env, TZ: "UTC" },
});
await writeFile(dir + "/pep-tech-dev.zip", archive);
