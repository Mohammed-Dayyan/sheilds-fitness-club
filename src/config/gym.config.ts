import type { GymConfig } from './types.ts'

/*
 * Shield's Fitness Club, Basavanagudi.
 * Facts come from the gym's Instagram (@shields_basavanagudi) and its Fitpass listing.
 * Anything marked "CONFIRM" is an assumption for the demo and must be checked with the owner.
 */
export const gym: GymConfig = {
  id: 'gym_shields_basavanagudi',
  name: "Shield's Fitness Club",
  legalName: "Shield's Fitness Club",
  shortName: "Shield's",
  area: 'Basavanagudi',
  city: 'Bengaluru',
  tagline: ['Stronger', 'Fitter', 'Healthier'],
  bio: 'Unleash your strength, rhythm, and endurance at our premium fitness center.',
  hello: { kn: 'ನಮಸ್ಕಾರ ಬಸವನಗುಡಿ', en: 'Namaskara Basavanagudi' },
  founded: 2023,
  phones: [
    { display: '+91 90193 42121', raw: '919019342121', label: 'Membership line 1' },
    { display: '+91 90193 42122', raw: '919019342122', label: 'Membership line 2' },
  ],
  whatsapp: '919019342121', // CONFIRM which number has WhatsApp
  instagram: { handle: 'shields_basavanagudi', followers: 3132, posts: 300 },
  address: {
    line1: '79/1, 3rd Floor, Aishwarya Sampurna',
    line2: 'Vani Vilas Road, above KFC',
    landmark: 'Above KFC, Gandhi Bazaar',
    locality: 'Basavanagudi',
    city: 'Bengaluru',
    pin: '560004',
    state: 'Karnataka',
  },
  geo: { lat: 12.9480936, lng: 77.5690448 },
  mapsUrl: 'https://maps.google.com/?cid=13207849445702499932',
  nearby: ['Gandhi Bazaar', 'DVG Road', 'Vidyarthi Bhavan', 'Bull Temple', 'National College metro'],
  hours: {
    0: { open: 7, close: 13 },
    1: { open: 6, close: 22 },
    2: { open: 6, close: 22 },
    3: { open: 6, close: 22 },
    4: { open: 6, close: 22 },
    5: { open: 6, close: 22 },
    6: { open: 6, close: 22 },
  },
  hoursText: [
    { days: 'Mon – Sat', time: '6:00 AM – 10:00 PM' },
    { days: 'Sunday', time: '7:00 AM – 1:00 PM' },
  ],
  // GST on gym services moved from 18% to 5% (no ITC) from 22 Sep 2025. CONFIRM with their CA.
  gstRate: 0.05,
  gstNote: 'Prices exclude GST. GST applicable as per current rates.',
  plans: [
    { id: 'p_1m', name: '1 Month', months: 1, price: 2999 },
    { id: 'p_3m', name: '3 Months', months: 3, price: 5999 },
    { id: 'p_6m', name: '6 Months', months: 6, price: 7999 },
    { id: 'p_12m', name: '12 Months', months: 12, price: 10999, note: 'Best value' },
  ],
  bestValuePlanId: 'p_12m',
  offerPresets: [
    {
      key: 'anniversary', title: '3rd Anniversary', line: 'Group classes on the house. Limited slots.', season: 'Anniversary week',
      prices: { p_12m: 10999 }, perks: ['Group class membership free', 'BMI analysis free'], slogan: 'Three years strong',
      source: '3rd anniversary poster',
    },
    {
      key: 'newyear', title: 'Christmas & Year-End', line: 'No lift, no gift.', season: 'Dec – Jan',
      prices: { p_12m: 9000 }, perks: ['Annual membership at ₹9,000'], slogan: 'No lift, no gift',
      source: 'Christmas poster',
    },
    {
      key: 'diwali', title: 'Diwali Offer', line: 'Light up your fitness.', season: 'Oct – Nov',
      prices: { p_6m: 7999, p_12m: 9999 }, bonusMonths: { p_6m: 3, p_12m: 1 }, perks: ['6 months + 3 months free', '12 months + 1 month free'],
      source: 'Diwali poster',
    },
    {
      key: 'summer', title: 'Summer Offer', line: 'Beat the heat. Lock the year.', season: 'Apr – May',
      prices: { p_12m: 9999 }, perks: ['Annual at ₹9,999 + GST'], source: 'Summer poster',
    },
  ],
  defaultOfferKey: 'newyear', // the demo opens on 31 Dec 2026, so the year-end offer is live
  classes: [
    { id: 'c_zumba', name: 'Zumba', blurb: 'Latin beats, big moves, an hour that flies.', intensity: 2, coachId: 'co_rhythm' },
    { id: 'c_aero', name: 'Aerobics', blurb: 'Classic cardio steps. Builds stamina fast.', intensity: 2, coachId: 'co_rhythm' },
    { id: 'c_bolly', name: 'Bolly Beats', blurb: 'Dance fitness to Bollywood and Kannada hits.', intensity: 2, coachId: 'co_rhythm' },
    { id: 'c_yoga', name: 'Power Yoga', blurb: 'Strength-led flow. Mobility you will feel the next morning.', intensity: 2, coachId: 'co_flow' },
    { id: 'c_pilates', name: 'Pilates', blurb: 'Core, posture and control. Low impact, high burn.', intensity: 1, coachId: 'co_flow' },
    { id: 'c_snc', name: 'Strength & Conditioning', blurb: 'Kettlebells, sleds, circuits. Athlete-style work.', intensity: 3, coachId: 'co_bharathi' },
  ],
  batches: [
    { id: 'b_am', label: 'Morning', start: 7, end: 8, capacity: 20 },
    { id: 'b_pm', label: 'Evening', start: 19, end: 20, capacity: 20 },
  ],
  coaches: [
    {
      id: 'co_bharathi', name: 'Coach Bharathi BL', role: 'International athlete & coach', verified: true,
      bio: 'Leads the Kids Summer Fitness Camp and Strength & Conditioning.', specialties: ['Strength', 'Stamina', 'Kids fitness'],
    },
    {
      id: 'co_strength', name: 'Coach Nirikshith', role: 'Trainer · strength & PT', verified: true,
      bio: 'Members name him in their Google reviews: supportive, knowledgeable, and makes sure every rep is done right.', specialties: ['Strength', 'Fat loss', 'PT'],
    },
    {
      id: 'co_rhythm', name: 'Group Class Lead', role: 'Zumba · Aerobics · Bolly Beats', verified: false,
      bio: 'Runs the rhythm classes, morning and evening. Name and photo from the gym.', specialties: ['Dance fitness', 'Cardio'],
    },
    {
      id: 'co_flow', name: 'Yoga & Pilates Coach', role: 'Power Yoga · Pilates', verified: false,
      bio: 'Mobility, core and posture work. Name and photo from the gym.', specialties: ['Mobility', 'Core'],
    },
  ],
  facilities: [
    { id: 'f_eq', name: 'Modern equipment', body: 'Full strength floor, racks, dumbbells and cardio.', icon: 'Dumbbell' },
    { id: 'f_trainers', name: 'Certified trainers', body: 'Someone on the floor to correct your form.', icon: 'BadgeCheck' },
    { id: 'f_assess', name: 'Free fitness assessment', body: 'Basic assessment when you join. Know where you start.', icon: 'ClipboardCheck' },
    { id: 'f_bmi', name: 'BMI analysis', body: 'Body composition check, tracked over time.', icon: 'Activity' },
    { id: 'f_classes', name: 'Group classes', body: 'Six formats, morning and evening batches.', icon: 'Users' },
    { id: 'f_shower', name: 'Refreshing showers', body: 'Train before work, shower, go.', icon: 'ShowerHead' },
    { id: 'f_lockers', name: 'Lockers', body: 'Keep your bag and phone safe.', icon: 'Lock' },
    { id: 'f_clean', name: 'Clean & hygienic', body: 'Cleaned through the day, not just at closing.', icon: 'Sparkles' },
  ],
  kidsCamp: {
    // The 2026 camp ran 6 Apr – 29 May 2026. 2027 dates below are assumed (same weeks). CONFIRM.
    title: 'Kids Summer Fitness Camp 2027',
    start: '2027-04-05',
    end: '2027-05-28',
    ages: '6 – 14 years', // CONFIRM
    fee: 3500, // CONFIRM: sample fee for the demo
    days: 'Mon – Fri', // CONFIRM
    time: '8:30 – 10:00 AM', // CONFIRM
    coachId: 'co_bharathi',
    points: ['Strength', 'Stamina', 'Fun games', 'Healthy habits'],
    slogan: 'Future athletes built here.',
  },
  // Google Maps listing seen 31 Dec 2026: 4.7 from 367 reviews, and no website on the listing.
  proof: {
    rating: 4.7,
    ratingCount: 367,
    ratingSource: 'Google',
    ratingUrl: 'https://maps.google.com/?cid=13207849445702499932',
    second: { rating: 5.0, count: 60, source: 'Fitpass', url: 'https://fitpass.co.in/studio/shields-fitness-club-basavanagudi' },
    quotes: [
      { text: 'Being new to the whole gym experience, I’m so glad I started here! The atmosphere here is so lively, positive and welcoming.', author: 'Ritu B.', source: 'Google review', url: 'https://maps.google.com/?cid=13207849445702499932', verified: true },
      { text: 'As someone who’s deeply into fitness, I’m very selective about where I train, and Shield Fitness ticks every box.', author: 'Pranav S.', source: 'Google review', url: 'https://maps.google.com/?cid=13207849445702499932', verified: true },
      { text: 'The gym has a great atmosphere, good equipment, and is always clean and well-maintained.', author: 'Jalak J.', source: 'Google review', url: 'https://maps.google.com/?cid=13207849445702499932', verified: true },
      { text: 'All Good and Perfect', author: 'Shashikiraan', source: 'Fitpass review', url: 'https://fitpass.co.in/studio/shields-fitness-club-basavanagudi', verified: true },
    ],
  },
  seo: {
    title: "Shield's Fitness Club, Basavanagudi | Gym in Gandhi Bazaar, Bengaluru",
    description: "Gym in Basavanagudi above KFC, Vani Vilas Road, Gandhi Bazaar. Strength floor, Zumba, Power Yoga, Pilates and more. Rated 4.7 on Google (367 reviews). Open 6 AM–10 PM. Call +91 90193 42121.",
    url: 'https://sheilds-fitness-club.vercel.app/',
    ogImage: 'https://sheilds-fitness-club.vercel.app/og-shields.jpg',
    keywords: ['gym in Basavanagudi', 'gym Gandhi Bazaar', 'Zumba Basavanagudi', 'fitness centre Bengaluru 560004'],
  },
  brand: {
    logo: '/brand/logo.png', // cut from the Instagram profile picture (150px source). Ask for the original file.
    ownerTitle: "Shield's owner app",
    invoicePrefix: 'SFC',
    payLink: 'shields.link/pay',
    studio: 'Inkrupt Studios',
  },
  images: {
    // neon / floor / dumbbells: frames from their Instagram reels (pitch use only, ~340px wide). Replace with originals.
    neon: { src: '/img/neon.jpg', alt: "Neon 'SHIELDS_BASAVANAGUDI' sign with the lion crest", hint: 'Neon sign on the dark wall' },
    floor: { src: '/img/floor.jpg', alt: 'Member training on the lat pulldown, main floor', hint: 'Wide shot of the main floor' },
    dumbbells: { src: '/img/dumbbells.jpg', alt: 'Dumbbell rack along the orange wood bench', hint: 'Dumbbell rack, close up' },
    classes: { alt: 'Group class in progress', hint: 'Zumba or Bolly Beats class' },
    benches: { alt: 'Benches and racks', hint: 'Orange/wood benches and racks' },
    kids: { alt: 'Kids camp session with Coach Bharathi', hint: 'Kids camp group photo' },
    coach: { alt: 'Coach Bharathi BL', hint: 'Coach Bharathi BL, portrait' },
  },
  festivals: ['Ugadi', 'Ram Navami', 'Diwali', 'Christmas'],
}

export default gym
