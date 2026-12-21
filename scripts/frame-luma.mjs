#!/usr/bin/env node
// Offline 6x4 frame luminance sampler for ALGORHYTHM 2027 Contrast Guard.
// Usage:
//   npm install -D sharp
//   node scripts/frame-luma.mjs
// Reads public/frames-film/v6/ and public/frames-film-portrait/v7/ and writes src/config/frame-luma.json.

import fs from "node:fs/promises"
import path from "node:path"
import sharp from "sharp"

const ROOT = process.cwd()
const COLS = 6
const ROWS = 4
const FRAME_COUNT = 424

const SETS = [
  { key: "landscape", dir: path.join(ROOT, "public", "frames-film", "v6") },
  { key: "portrait", dir: path.join(ROOT, "public", "frames-film-portrait", "v7") },
]

const OUT_FILE = path.join(ROOT, "src", "config", "frame-luma.json")

/** Compute WCAG relative-ish perceived luminance (Rec. 709) from raw 6x4 RGB pixels */
async function sampleGrid(filePath) {
  const { data, info } = await sharp(filePath)
    .resize(COLS, ROWS, { fit: "fill", kernel: sharp.kernel.cubic })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const ch = info.channels
  const grid = new Array(COLS * ROWS)
  for (let i = 0; i < COLS * ROWS; i++) {
    const r = data[i * ch] / 255
    const g = data[i * ch + 1] / 255
    const b = data[i * ch + 2] / 255
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
    grid[i] = Math.round(Math.min(1, Math.max(0, luma)) * 100) / 100
  }
  return grid
}

async function sampleSet(dir) {
  const results = new Array(FRAME_COUNT)
  const batchSize = 16
  for (let i = 0; i < FRAME_COUNT; i += batchSize) {
    const chunk = []
    for (let j = i; j < Math.min(i + batchSize, FRAME_COUNT); j++) {
      const num = String(j + 1).padStart(3, "0")
      const fp = path.join(dir, `frame_${num}.webp`)
      chunk.push(
        sampleGrid(fp)
          .then((g) => {
            results[j] = g
          })
          .catch(() => {
            results[j] = new Array(COLS * ROWS).fill(0.35)
          }),
      )
    }
    await Promise.all(chunk)
  }
  return results
}

async function main() {
  console.log("Sampling 6x4 luminance grids for 424 landscape + 424 portrait frames...")
  const out = {
    version: "v7-luma",
    cols: COLS,
    rows: ROWS,
    generatedBy: "scripts/frame-luma.mjs",
    landscape: [],
    portrait: [],
  }

  for (const s of SETS) {
    const t0 = Date.now()
    out[s.key] = await sampleSet(s.dir)
    console.log(`  ${s.key}: ${out[s.key].length} frames sampled in ${Date.now() - t0}ms`)
  }

  await fs.mkdir(path.dirname(OUT_FILE), { recursive: true })
  await fs.writeFile(OUT_FILE, JSON.stringify(out), "utf8")
  const stat = await fs.stat(OUT_FILE)
  console.log(`Wrote ${path.relative(ROOT, OUT_FILE)} (${(stat.size / 1024).toFixed(1)} KB)`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
