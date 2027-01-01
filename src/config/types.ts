// Shape of a gym config. A new gym = a new gym.config.ts + theme.css + homepage (src/site/Home.tsx).

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6 // 0 = Sunday

export interface DayHours {
  /** 24h decimal hours, e.g. 6 = 6:00 AM, 22 = 10:00 PM. null = closed */
  open: number | null
  close: number | null
}

export interface PlanConfig {
  id: string
  name: string
  months: number
  price: number // before GST
  note?: string
}

export interface OfferPreset {
  key: string
  title: string
  line: string
  /** prices by plan id (before GST) for the plans the offer covers */
  prices: Record<string, number>
  /** extra free months by plan id */
  bonusMonths?: Record<string, number>
  perks: string[]
  season: string // e.g. "Oct–Nov"
  slogan?: string
  source: string // where it came from (their poster)
}

export interface ClassType {
  id: string
  name: string
  blurb: string
  intensity: 1 | 2 | 3
  /** who usually leads it (coach id) */
  coachId?: string
}

export interface BatchConfig {
  id: string
  label: string // "Morning"
  start: number // 7 = 7:00
  end: number
  capacity: number
}

export interface CoachConfig {
  id: string
  name: string
  role: string
  bio: string
  specialties: string[]
  verified: boolean // true = named on the gym's own posters/profile
  photo?: string
}

export interface ReviewQuote {
  text: string
  author: string
  source: string
  url?: string
  verified: boolean
}

export interface GymConfig {
  id: string
  name: string
  legalName: string
  shortName: string
  area: string
  city: string
  tagline: string[]
  bio: string
  hello: { kn: string; en: string }
  founded: number
  phones: { display: string; raw: string; label: string }[]
  whatsapp: string // raw digits incl. country code
  instagram: { handle: string; followers: number; posts: number }
  address: { line1: string; line2: string; landmark: string; locality: string; city: string; pin: string; state: string }
  geo: { lat: number; lng: number }
  mapsUrl: string
  nearby: string[]
  hours: Record<Weekday, DayHours>
  hoursText: { days: string; time: string }[]
  gstRate: number
  gstNote: string
  plans: PlanConfig[]
  bestValuePlanId: string
  offerPresets: OfferPreset[]
  defaultOfferKey: string
  classes: ClassType[]
  batches: BatchConfig[]
  coaches: CoachConfig[]
  facilities: { id: string; name: string; body: string; icon: string }[]
  kidsCamp: {
    title: string
    start: string // ISO date
    end: string
    ages: string
    fee: number
    days: string
    time: string
    coachId: string
    points: string[]
    slogan: string
  }
  proof: {
    rating: number
    ratingCount: number
    ratingSource: string
    ratingUrl: string
    second?: { rating: number; count: number; source: string; url: string }
    quotes: ReviewQuote[]
  }
  seo: { title: string; description: string; url: string; ogImage: string; keywords: string[] }
  brand: { logo?: string; ownerTitle: string; invoicePrefix: string; payLink: string; studio: string }
  images: Record<string, { src?: string; alt: string; hint: string }>
  festivals: string[]
}
