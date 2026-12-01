import { useEffect, useRef } from 'react'

// Coordonnées par défaut selon la ville (clés en minuscules pour une recherche insensible à la casse)
const CITY_COORDS = {
  lyon: [45.7640, 4.8357],
  paris: [48.8566, 2.3522],
  toulouse: [43.6047, 1.4442],
  marseille: [43.2965, 5.3698],
  bordeaux: [44.8378, -0.5792],
  nantes: [47.2184, -1.5536],
  lille: [50.6292, 3.0573],
  strasbourg: [48.5734, 7.7521],
}
const FRANCE_CENTER = [46.2276, 2.2137]
const FRANCE_ZOOM = 6
const CITY_ZOOM = 13

const getCityCoords = (name) => CITY_COORDS[String(name ?? '').trim().toLowerCase()]

// Les popups Leaflet sont rendues en HTML : on échappe les données saisies par les utilisateurs
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]))

export default function ListingsMap({ listings = [], city = '' }) {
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

    // Tuiles OpenStreetMap (URL sans sous-domaine, recommandée par OSM)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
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

  // Markers : mis à jour à chaque changement d'annonces ou de ville
  useEffect(() => {
    const L = window.L
    const map = mapInstanceRef.current
    const layer = markersLayerRef.current
    if (!L || !map || !layer) return

    layer.clearLayers()
    const filteredCityCoords = getCityCoords(city)

    // Aucune annonce : vue sur la ville filtrée si connue, sinon toute la France
    if (listings.length === 0) {
      if (filteredCityCoords) {
        const customIcon = L.divIcon({
          className: '',
          html: `<div style="
            background: #B4472C;
            color: #F9F5EC;
            font-family: 'DotGothic16', monospace;
            font-size: 12px;
            font-weight: bold;
            padding: 4px 8px;
            border: 2px solid #2A2723;
            white-space: nowrap;
            transform: rotate(-1deg);
            box-shadow: 2px 2px 0 #2A2723;
          ">📍</div>`,
          iconSize: [30, 30],
          iconAnchor: [15, 30],
        })
        L.marker(filteredCityCoords, { icon: customIcon })
          .addTo(layer)
          .bindPopup(escapeHtml(city))
        map.setView(filteredCityCoords, CITY_ZOOM)
      } else {
        map.setView(FRANCE_CENTER, FRANCE_ZOOM)
      }
      return
    }

    const points = []

    listings.forEach((listing, i) => {
      // Coordonnées approximatives basées sur la ville de l'annonce
      const baseCoords = getCityCoords(listing.city) || filteredCityCoords || FRANCE_CENTER
      const lat = baseCoords[0] + (Math.random() - 0.5) * 0.02
      const lng = baseCoords[1] + (Math.random() - 0.5) * 0.02
      points.push([lat, lng])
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

    // Cadre la vue pour afficher toutes les annonces (plusieurs villes possibles)
    map.fitBounds(points, { padding: [40, 40], maxZoom: CITY_ZOOM })
  }, [listings, city])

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