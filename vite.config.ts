import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'
import { gym } from './src/config/gym.config.ts'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Builds <title>, meta, Open Graph and LocalBusiness/HealthClub JSON-LD from gym.config.ts. */
function gymSeo(): Plugin {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const hhmm = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`
  const ld = {
    '@context': 'https://schema.org',
    '@type': ['HealthClub', 'LocalBusiness'],
    name: gym.name,
    description: gym.seo.description,
    url: gym.seo.url,
    image: gym.seo.ogImage,
    telephone: gym.phones.map((p) => p.display.replace(/\s/g, '')),
    priceRange: '₹₹',
    foundingDate: String(gym.founded),
    address: {
      '@type': 'PostalAddress',
      streetAddress: `${gym.address.line1}, ${gym.address.line2}`,
      addressLocality: `${gym.address.locality}, ${gym.address.city}`,
      addressRegion: gym.address.state,
      postalCode: gym.address.pin,
      addressCountry: 'IN',
    },
    geo: { '@type': 'GeoCoordinates', latitude: gym.geo.lat, longitude: gym.geo.lng },
    hasMap: gym.mapsUrl,
    openingHoursSpecification: Object.entries(gym.hours)
      .filter(([, h]) => h.open !== null && h.close !== null)
      .map(([d, h]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: days[Number(d)], opens: hhmm(h.open!), closes: hhmm(h.close!) })),
    sameAs: [`https://www.instagram.com/${gym.instagram.handle}/`, gym.proof.ratingUrl],
    amenityFeature: gym.facilities.map((f) => ({ '@type': 'LocationFeatureSpecification', name: f.name, value: true })),
    makesOffer: gym.plans.map((p) => ({ '@type': 'Offer', name: `${p.name} membership`, price: p.price, priceCurrency: 'INR' })),
  }
  const head = `
    <title>${esc(gym.seo.title)}</title>
    <meta name="description" content="${esc(gym.seo.description)}" />
    <link rel="canonical" href="${gym.seo.url}" />
    <meta name="geo.region" content="IN-KA" />
    <meta name="geo.placename" content="${esc(gym.address.locality)}, ${esc(gym.address.city)}" />
    <meta name="geo.position" content="${gym.geo.lat};${gym.geo.lng}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${esc(gym.name)}" />
    <meta property="og:title" content="${esc(gym.seo.title)}" />
    <meta property="og:description" content="${esc(gym.seo.description)}" />
    <meta property="og:url" content="${gym.seo.url}" />
    <meta property="og:image" content="${gym.seo.ogImage}" />
    <meta property="og:image:secure_url" content="${gym.seo.ogImage}" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(gym.name)}, ${esc(gym.area)}" />
    <meta property="og:locale" content="en_IN" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(gym.seo.title)}" />
    <meta name="twitter:description" content="${esc(gym.seo.description)}" />
    <meta name="twitter:image" content="${gym.seo.ogImage}" />
    <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`
  return {
    name: 'gym-seo',
    transformIndexHtml(html) {
      return html.replace('<!--gym-seo-->', head)
    },
  }
}

/** DEV ONLY: lets the browser save a generated Open Graph image to public/og.png. Not part of the build. */
function devSaveOg(): Plugin {
  return {
    name: 'dev-save-og',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__dev/save-og', async (req, res) => {
        const host = req.headers.host ?? ''
        if (req.method !== 'POST' || !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) { res.statusCode = 403; return res.end() }
        const chunks: Buffer[] = []
        let size = 0
        for await (const c of req) { size += (c as Buffer).length; if (size > 3_000_000) { res.statusCode = 413; return res.end() } chunks.push(c as Buffer) }
        const buf = Buffer.concat(chunks)
        if (buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') { res.statusCode = 400; return res.end('not a png') }
        const { writeFileSync } = await import('node:fs')
        writeFileSync(new URL('./public/og.png', import.meta.url), buf)
        res.end('saved')
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), gymSeo(), devSaveOg()],
})
