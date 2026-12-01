import { useEffect, useRef } from 'react'

const FRANCE_CENTER = [46.2276, 2.2137]
const FRANCE_ZOOM = 6

// Les popups Leaflet sont rendues en HTML : on échappe les données saisies par les utilisateurs
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]))

const hasCoords = (l) => typeof l.latitude === 'number' && typeof l.longitude === 'number'

export default function ListingsMap({ listings = [] }) {
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const markersLayerRef = useRef(null)

  // Initialisation de la carte (une seule fois)
  useEffect(() => {
    const L = window.L
    if (!L || mapInstanceRef.current) return

    const map = L.map(mapRef.current, {
      center: FRANCE_CENTER,
      zoom: FRANCE_ZOOM,
      zoomControl: true,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://openstreetmap.org/copyright/">OpenStreetMap contributors</a>',
      maxZoom: 18,
    }).addTo(map)

    mapInstanceRef.current = map
    markersLayerRef.current = L.layerGroup().addTo(map)

    return () => {
      map.remove()
      mapInstanceRef.current = null
      markersLayerRef.current = null
    }
  }, [])

  // Markers : un par annonce, à la position géocodée de sa commune
  useEffect(() => {
    const L = window.L
    const map = mapInstanceRef.current
    const layer = markersLayerRef.current
    if (!L || !map || !layer) return

    layer.clearLayers()
    const located = listings.filter(hasCoords)

    if (located.length === 0) {
      map.setView(FRANCE_CENTER, FRANCE_ZOOM)
      return
    }

    // Plusieurs annonces d'une même commune ont les mêmes coordonnées :
    // on décale légèrement les suivantes (de façon stable) pour qu'elles restent cliquables
    const seen = new Map()

    located.forEach((listing, i) => {
      const key = `${listing.latitude},${listing.longitude}`
      const n = seen.get(key) ?? 0
      seen.set(key, n + 1)
      const angle = n * 2.4
      const offset = n === 0 ? 0 : 0.002 * Math.sqrt(n)
      const lat = listing.latitude + offset * Math.cos(angle)
      const lng = listing.longitude + offset * Math.sin(angle)

      const price = escapeHtml(listing.price)

      const priceIcon = L.divIcon({
        className: '',
        html: `<div style="
          background: #B4472C;
          color: #F9F5EC;
          font-family: 'DotGothic16', monospace;
          font-size: 13px;
          padding: 4px 8px;
          border: 1.5px solid #2A2723;
          white-space: nowrap;
          transform: rotate(${(i % 3 - 1) * 1.5}deg);
          box-shadow: 2px 2px 0 rgba(42,39,35,.3);
        ">${price} €</div>`,
        iconSize: [60, 28],
        iconAnchor: [30, 28],
      })

      L.marker([lat, lng], { icon: priceIcon })
        .addTo(layer)
        .bindPopup(`
          <div style="font-family: Karla, sans-serif; min-width: 180px;">
            <strong style="font-family: Newsreader, serif; font-size: 16px;">${escapeHtml(listing.title)}</strong>
            <br/>
            <span style="font-size: 13px; color: #6B655A;">${escapeHtml(listing.city)} · ${escapeHtml(listing.type)}</span>
            <br/>
            <span style="font-family: DotGothic16, monospace; font-size: 18px; color: #B4472C;">${price} €</span>
          </div>
        `)
    })

    // Cadre la carte pour montrer toutes les annonces
    const bounds = L.latLngBounds(located.map((l) => [l.latitude, l.longitude]))
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 })
  }, [listings])

  return (
    <div
      ref={mapRef}
      style={{
        width: '100%',
        height: '420px',
        border: '1px solid #2A2723',
        filter: 'sepia(20%) contrast(0.95)',
      }}
    />
  )
}
