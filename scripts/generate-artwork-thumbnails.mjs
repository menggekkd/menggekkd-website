import { mkdir, readdir } from 'node:fs/promises'
import { dirname, extname, join, relative } from 'node:path'
import sharp from 'sharp'

const inputDir = 'public/artworks'
const outputDir = 'public/artworks-thumbs'
const maxDimension = 720
const imageExtensions = new Set(['.webp'])

async function collectImages(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...await collectImages(path))
    } else if (imageExtensions.has(extname(entry.name).toLowerCase())) {
      files.push(path)
    }
  }

  return files
}

async function generateThumbnail(inputPath) {
  const relativePath = relative(inputDir, inputPath)
  const outputPath = join(outputDir, relativePath)

  await mkdir(dirname(outputPath), { recursive: true })
  await sharp(inputPath)
    .rotate()
    .resize({
      width: maxDimension,
      height: maxDimension,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 76, effort: 4 })
    .toFile(outputPath)

  return outputPath
}

const inputs = await collectImages(inputDir)
const outputs = []

for (const input of inputs) {
  outputs.push(await generateThumbnail(input))
}

console.log(`Generated ${outputs.length} artwork thumbnails in ${outputDir}`)
