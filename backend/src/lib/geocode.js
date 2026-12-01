// Géocodage via le service de l'IGN (Géoplateforme, ex-API Adresse) : gratuit, sans clé, données officielles françaises
const GEOCODE_URL = 'https://data.geopf.fr/geocodage/search'
const TIMEOUT_MS = 3000

/**
 * Renvoie les coordonnées d'une commune à partir de sa ville et de son code postal.
 * Ne lève jamais d'erreur : si le service ne répond pas, l'annonce est enregistrée sans coordonnées.
 */
export async function geocodeCity(city, postalCode) {
  const params = new URLSearchParams({
    q: city,
    postcode: postalCode,
    type: 'municipality',
    limit: '1',
  })

  try {
    const res = await fetch(`${GEOCODE_URL}?${params}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok) return { latitude: null, longitude: null }

    const body = await res.json()
    const coords = body.features?.[0]?.geometry?.coordinates
    if (!coords) return { latitude: null, longitude: null }

    // GeoJSON : [longitude, latitude]
    const [longitude, latitude] = coords
    return { latitude, longitude }
  } catch {
    return { latitude: null, longitude: null }
  }
}
