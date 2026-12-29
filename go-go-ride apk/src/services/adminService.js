import { http, apiRaw } from '../api/client'

export const adminService = {
  /** from/to: YYYY-MM-DD; omit both for the last 7 days */
  dashboard: (params) => http.get('/admin/dashboard', params),
  activities: (params) => http.page('/admin/activities', params),
  /** Defaults to PENDING + UNDER_REVIEW; pass status for other tabs. */
  busRequests: (params) => http.page('/admin/bus-requests', params),
  /** Excel bus sheet. Without apply it only reports what each row would do. */
  importBuses(file, { apply = false, publish = true } = {}) {
    const fd = new FormData()
    fd.append('file', file)
    fd.append('publish', String(publish))
    return http.post(`/admin/buses/import${apply ? '?apply=1' : ''}`, fd)
  },
  /** Rejection requires a reason. */
  setBusStatus: (id, status, reason) => http.patch(`/admin/buses/${id}/status`, { status, reason }),
  routeRequests: (params) => http.page('/admin/route-requests', params),
  reviewRouteRequest: (id, body) => http.patch(`/admin/route-requests/${id}`, body),
  policeNumbers: (params) => http.page('/admin/police-numbers', params),
  morningQuotes: (params) => http.page('/admin/morning-quotes', params),
  addMorningQuote: (body) => http.post('/admin/morning-quotes', body),
  updateMorningQuote: (id, body) => http.patch(`/admin/morning-quotes/${id}`, body),
  deleteMorningQuote: (id) => http.del(`/admin/morning-quotes/${id}`),
  reviewPoliceNumber: (id, body) => http.patch(`/admin/police-numbers/${id}`, body),
  deletePoliceNumber: (id) => http.del(`/admin/police-numbers/${id}`),
  contentReports: (params) => http.page('/admin/content-reports', params),
  /** REMOVED hides the review or switches the listing off, KEPT leaves it or puts it back. */
  settleContentReport: (id, status) => http.patch(`/admin/content-reports/${id}`, { status }),
  ticketPhotos: (params) => http.page('/admin/ticket-photos', params),
  reviewTicketPhoto: (id, body) => http.patch(`/admin/ticket-photos/${id}`, body),
  users: (params) => http.page('/admin/users', params),
  user: (id) => http.get(`/admin/users/${id}`),
  /** SUPER_ADMIN only */
  createUser: (body) => http.post('/admin/users', body),
  updateUser: (id, body) => http.patch(`/admin/users/${id}`, body),
  /** SUPER_ADMIN only */
  deleteUser: (id) => http.del(`/admin/users/${id}`),
  /** -> { totalRevenue, totalTrips, avgOccupancy, totalDistanceKm, paymentSplit[], series[] } */
  reports: (params) => http.get('/admin/reports', params),
  async exportReport(params) {
    const res = await apiRaw('/admin/reports/export', { params })
    return res.blob()
  },
  settings: () => http.get('/admin/settings'),
  updateSettings: (body) => http.patch('/admin/settings', body),
}

export const platformService = {
  appVersion: () => http.get('/app-version'),
  /** -> { buses, routes, stops, users } */
  stats: () => http.get('/stats'),
  settings: () => http.get('/settings'),
  health: () => http.get('/health'),
}
