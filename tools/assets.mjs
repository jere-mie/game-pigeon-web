import sharp from 'sharp'
import { readFileSync, writeFileSync } from 'node:fs'
const names = [
  'pool pong hoops golf darts four',
  'trail tanks chess fleet archery eights',
  'nine checkers mancala scramble shuffle reversi',
  'flood questions gomoku ice tiles boxes',
]
for (const [index, file] of process.argv.slice(2).entries()) {
  const { width, height } = await sharp(file).metadata()
  console.log(width, height)
  for (const [i, name] of names[index].split(' ').entries()) {
    await sharp(file)
      .extract({
        left: Math.round(((i % 3) * width) / 3) + 4,
        top: Math.round((Math.floor(i / 3) * height) / 2) + 4,
        width: Math.floor(width / 3) - 8,
        height: Math.floor(height / 2) - 8,
      })
      .resize(512, 384)
      .webp({ quality: 86 })
      .toFile('public/art/' + name + '.webp')
  }
}
const words = JSON.parse(
  readFileSync('node_modules/an-array-of-english-words/index.json', 'utf8'),
).filter((s) => /^[a-z]{3,16}$/.test(s))
writeFileSync('public/words.txt', words.join('\n'))
const libs = [
  'an-array-of-english-words',
  'chess.js',
  'lucide',
  '@fontsource-variable/nunito',
  '@fontsource/fredoka',
]
writeFileSync(
  'public/licenses.txt',
  libs
    .map(
      (l) =>
        l +
        '\n' +
        readFileSync('node_modules/' + l + '/' + (l === libs[0] ? 'license' : 'LICENSE'), 'utf8'),
    )
    .join('\n\n')
    .replace(/[ \t]+$/gm, ''),
)
