import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, parse } from 'node:path'
import ttf2woff2 from 'ttf2woff2'

const fontFiles = [
  'public/fonts/MiSansVF.ttf',
  'public/fonts/JetBrainsMono[wght].ttf',
]

for (const fontPath of fontFiles) {
  const input = await readFile(fontPath)
  const output = ttf2woff2(input)
  const { dir, name } = parse(fontPath)
  const outputPath = join(dir, `${name}.woff2`)

  await mkdir(dirname(outputPath), { recursive: true })
  await writeFile(outputPath, output)
  console.log(`Generated ${outputPath}`)
}

