import { useEffect } from 'react'
import { gym } from '../config/gym.config'
import { Nav, Hero, OfferBand } from './Top'
import { Plans } from './Plans'
import { Classes, KidsCamp } from './Classes'
import { Facilities, Coaches, Gallery, Proof } from './Floor'
import { Quiet, Location, Enquiry, Footer, MobileBar } from './Visit'

/**
 * The homepage composition. This file (and the sections it imports) is the per-gym part of the site;
 * everything else is shared engine. Reorder or swap sections here for the next gym.
 */
export default function Home() {
  useEffect(() => {
    document.title = gym.seo.title
  }, [])
  return (
    <div className="[scroll-behavior:smooth]">
      <a href="#join" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-ink focus:text-base focus:px-3 focus:py-2">Skip to free trial form</a>
      <Nav />
      <main>
        <Hero />
        <OfferBand />
        <Plans />
        <Classes />
        <KidsCamp />
        <Facilities />
        <Coaches />
        <Gallery />
        <Proof />
        <Quiet />
        <Location />
        <Enquiry />
      </main>
      <Footer />
      <MobileBar />
    </div>
  )
}
