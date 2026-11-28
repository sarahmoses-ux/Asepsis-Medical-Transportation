import {useEffect,useRef} from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type {Entry} from './data'

export default function CoverageMap({locations}:{locations:Entry[]}) {
  const container = useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if (!container.current) return
    const map = L.map(container.current,{scrollWheelZoom:false})
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',maxZoom:19
    }).addTo(map)
    const bounds = L.latLngBounds([])
    for (const location of locations) {
      if (location.lat===undefined||location.lng===undefined) continue
      const coordinates = L.latLng(location.lat,location.lng)
      const label = document.createElement('span')
      label.textContent = location.title
      L.marker(coordinates,{title:location.title,icon:L.divIcon({className:'map-pin',iconSize:[24,24]})}).addTo(map).bindPopup(label)
      bounds.extend(coordinates)
    }
    if (bounds.isValid()) map.fitBounds(bounds,{padding:[36,36],maxZoom:11})
    return ()=>{map.remove()}
  },[locations])
  return <div className="coverage-map" ref={container} aria-label="Interactive service area map"/>
}
