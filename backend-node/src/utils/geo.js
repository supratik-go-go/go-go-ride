/** Great-circle distance in kilometres (same formula as the Python service). */
export function haversineKm(lat1, lon1, lat2, lon2) {
  const radius = 6371
  const rad = (deg) => deg * (Math.PI / 180)
  const dLat = rad(lat2 - lat1)
  const dLon = rad(lon2 - lon1)
  const sLat = Math.sin(dLat / 2)
  const sLon = Math.sin(dLon / 2)
  const a = sLat * sLat + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * sLon * sLon
  return 2 * radius * Math.asin(Math.sqrt(a))
}
