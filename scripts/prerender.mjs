// Injects the pre-rendered homepage into dist/index.html and writes dist/shell.html
// (an empty shell) for /admin and /member, so those routes never flash homepage markup.
import { readFileSync, writeFileSync, rmSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const tpl = readFileSync(`${root}dist/index.html`, 'utf8')
const { render } = await import(pathToFileURL(`${root}dist-ssr/entry-server.js`).href)
const html = render()
writeFileSync(`${root}dist/shell.html`, tpl.replace('<!--app-html-->', ''))
writeFileSync(`${root}dist/index.html`, tpl.replace('<!--app-html-->', html))
rmSync(`${root}dist-ssr`, { recursive: true, force: true })
console.log(`prerendered homepage: ${(html.length / 1024).toFixed(1)} kB of HTML`)
