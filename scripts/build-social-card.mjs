import sharp from "sharp";

const width = 1200;
const height = 630;
// Reuse the final campaign frame so this card stays reproducible without
// shipping the much larger high-resolution ImageGen master in the web bundle.
const background = "public/images/hero-v2/frame-05-reveal.webp";
const output = "public/og.png";

const overlay = Buffer.from(`
  <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="shade" x1="0" x2="1">
        <stop offset="0" stop-color="#100b0f" stop-opacity="0.76"/>
        <stop offset="0.58" stop-color="#100b0f" stop-opacity="0.08"/>
        <stop offset="1" stop-color="#100b0f" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#shade)"/>
    <text x="72" y="296"
      fill="#F7F2E9"
      font-family="Arial, Helvetica, sans-serif"
      font-size="76"
      font-weight="500"
      letter-spacing="13">LUMIÈRE</text>
    <line x1="74" y1="326" x2="458" y2="326"
      stroke="#B9975B" stroke-width="2"/>
    <text x="74" y="372"
      fill="#D0A0A8"
      font-family="Georgia, serif"
      font-size="28"
      letter-spacing="1.5">Woven in light.</text>
    <text x="76" y="540"
      fill="#F7F2E9"
      fill-opacity="0.65"
      font-family="Arial, Helvetica, sans-serif"
      font-size="12"
      font-weight="600"
      letter-spacing="4">INDIAN CRAFT · DRESSES · DENIM · TAILORING</text>
  </svg>
`);

await sharp(background)
  .resize(width, height, { fit: "cover", position: "centre" })
  .composite([{ input: overlay }])
  .png({ compressionLevel: 9, adaptiveFiltering: true })
  .toFile(output);

console.log(`Built ${output} at ${width}×${height}.`);
