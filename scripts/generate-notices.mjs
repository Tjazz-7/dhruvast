// Writes src/notices/libraries.json: every open-source package whose code ends
// up in the app, with its license text read from its own LICENSE file. Their
// licenses (mostly MIT) ask that the notice travel with the code, so the
// Notices page shows them. Run with `npm run notices`; `npm run build` runs it
// first, and a test fails if the list falls behind package-lock.json.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'))

// Vite is a build tool, but it puts a few small helpers of its own into the
// app (for loading the Roadmap page), so its notice belongs here too.
const BUILD_TOOLS_IN_BUNDLE = ['vite']

const LICENSE_FILE = /^(licen[cs]e|copying)(\.(md|txt))?$/i

// A package of type declarations only (like @types/react) has no code to ship.
function hasCode(dir) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules') continue
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) {
      if (hasCode(path)) return true
    } else if (/\.(c|m)?js$/.test(entry)) {
      return true
    }
  }
  return false
}

function licenseText(dir, name) {
  const file = readdirSync(dir).find((entry) => LICENSE_FILE.test(entry))
  if (!file) throw new Error(`${name} has no LICENSE file to copy its notice from`)
  let text = readFileSync(join(dir, file), 'utf8').replace(/\r\n/g, '\n')
  // Vite's file also lists the licenses of code inside its own tools, which
  // don't reach the app; only the first part, Vite's own license, does.
  if (name === 'vite') text = text.split('\n# Licenses of bundled dependencies')[0].replace(/^# Vite core license\n/, '')
  return text.trim()
}

const libraries = []
const typesOnly = []
for (const [path, info] of Object.entries(lock.packages)) {
  if (!path) continue
  const name = path.replace(/^.*node_modules\//, '')
  if (info.dev && !BUILD_TOOLS_IN_BUNDLE.includes(name)) continue
  const dir = join(root, path)
  if (!existsSync(dir)) throw new Error(`${name} isn't installed; run npm install first`)
  if (!hasCode(dir)) {
    typesOnly.push(name)
    continue
  }
  libraries.push({ name, version: info.version, license: info.license, text: licenseText(dir, name) })
}

libraries.sort((a, b) => a.name.localeCompare(b.name))
typesOnly.sort()
writeFileSync(join(root, 'src/notices/libraries.json'), JSON.stringify({ libraries, typesOnly }, null, 2) + '\n')
console.log(`Wrote notices for ${libraries.length} libraries.`)
