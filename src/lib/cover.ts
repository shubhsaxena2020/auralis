// Deterministic procedural cover art: a seed string always renders the same SVG,
// so demo entities get stable, varied artwork with no image assets or network calls.

function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const PALETTES = [
  ["#3ddc84", "#0f2e1e", "#0b0c0d"],
  ["#e8a33d", "#3a2410", "#0b0c0d"],
  ["#5b8def", "#0f1a33", "#0b0c0d"],
  ["#e85d75", "#33101a", "#0b0c0d"],
  ["#c084fc", "#241033", "#0b0c0d"],
  ["#4dd0c4", "#0f2b2c", "#0b0c0d"],
];

export function coverDataUri(seed: string, size = 300): string {
  const h = hash(seed);
  const palette = PALETTES[h % PALETTES.length];
  const shapeCount = 3 + (h % 3);
  const shapes: string[] = [];
  for (let i = 0; i < shapeCount; i++) {
    const hh = hash(seed + i);
    const cx = (hh % 100) + (i * 37) % 100;
    const cy = ((hh >> 8) % 100) + (i * 53) % 100;
    const r = 30 + (hh % 70);
    // The first shape always uses the bright accent color at a visible
    // opacity floor, centered, so no seed can hash into an all-dark,
    // near-invisible cover. Remaining shapes keep the hash-driven variety.
    const color = i === 0 ? palette[0] : palette[(hh + i) % 2];
    const opacity = i === 0 ? "0.55" : (0.35 + ((hh >> 4) % 40) / 100).toFixed(2);
    const finalCx = i === 0 ? 50 : cx % 100;
    const finalCy = i === 0 ? 50 : cy % 100;
    shapes.push(
      `<circle cx="${finalCx}%" cy="${finalCy}%" r="${r}" fill="${color}" fill-opacity="${opacity}" />`
    );
  }
  const rotate = h % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 300 300">
    <rect width="300" height="300" fill="${palette[2]}" />
    <g transform="rotate(${rotate} 150 150)" style="filter:blur(6px)">${shapes.join("")}</g>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
