// Géocode les annonces existantes qui n'ont pas encore de coordonnées.
// Usage : npm run backfill:coords  (utilise DATABASE_URL)
import prisma from '../lib/prisma.js'
import { geocodeCity } from '../lib/geocode.js'

const listings = await prisma.listing.findMany({
  where: { OR: [{ latitude: null }, { longitude: null }] },
  select: { id: true, city: true, postalCode: true },
})

let updated = 0
for (const listing of listings) {
  const { latitude, longitude } = await geocodeCity(listing.city, listing.postalCode)
  if (latitude === null) {
    console.log(`Introuvable : ${listing.city} (${listing.postalCode})`)
    continue
  }
  await prisma.listing.update({ where: { id: listing.id }, data: { latitude, longitude } })
  updated++
}

console.log(`${updated}/${listings.length} annonces géocodées`)
await prisma.$disconnect()
