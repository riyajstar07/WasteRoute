import api from "./axios";
import { shrink } from "./shrink";

const d = (p) => p.then((r) => r.data);

export const authApi = {
  login: (phone, password) => d(api.post("/auth/login", { phone, password })),
  register: (body) => d(api.post("/auth/register", body)),
  me: () => d(api.get("/auth/me")),
};
export const publicApi = { config: () => d(api.get("/public/config")) };

export const pointApi = {
  list: (lat, lng) => d(api.get("/points", { params: { lat, lng } })),
  nearest: (lat, lng, load) => d(api.get("/points/nearest-available", { params: { lat, lng, load } })),
  clear: async (id, photo, clearedTons) => {
    const f = new FormData();
    f.append("photo", await shrink(photo));
    if (clearedTons) f.append("clearedTons", clearedTons);
    return d(api.post(`/points/${id}/clear`, f));
  },
};

export const driverApi = {
  reserve: (pointId) => d(api.post("/reservations", { pointId })),
  active: () => api.get("/reservations/my-active").then((r) => (r.status === 204 ? null : r.data)),
  cancel: (id) => api.delete(`/reservations/${id}`),
  checkIn: (body) => d(api.post("/dumps", body)),
  trips: () => d(api.get("/dumps/my", { params: { size: 30 } })),
  assigned: () => d(api.get("/complaints/assigned")),
};

export const truckApi = {
  pending: (lat, lng) => d(api.get("/truck/pending-points", { params: { lat, lng } })),
  history: () => d(api.get("/truck/clearings/my")),
  assigned: () => d(api.get("/complaints/assigned")),
};

export const complaintApi = {
  create: async (photo, latitude, longitude, description, wasteType, size) => {
    const f = new FormData();
    f.append("photo", await shrink(photo));
    f.append("latitude", latitude);
    f.append("longitude", longitude);
    if (description) f.append("description", description);
    if (wasteType) f.append("wasteType", wasteType);
    if (size) f.append("size", size);
    return d(api.post("/complaints", f));
  },
  mine: () => d(api.get("/complaints/my")),
  rate: (id, stars) => d(api.post(`/complaints/${id}/rate`, { stars })),
  resolve: async (id, photo) => {
    const f = new FormData();
    f.append("photo", await shrink(photo));
    return d(api.post(`/complaints/${id}/resolve`, f));
  },
};

export const pickupApi = {
  site: () => api.get("/site").then((r) => (r.status === 204 ? null : r.data)),
  saveSite: (b) => d(api.put("/site", b)),
  mine: () => d(api.get("/pickups/my")),
  request: (b) => d(api.post("/pickups", b)),
  cancel: (id) => api.delete(`/pickups/${id}`),
  register: (month) => d(api.get("/pickups/register", { params: { month } })),
  forDriver: (lat, lng) => d(api.get("/pickups/driver", { params: { lat, lng } })),
  accept: (id) => d(api.post(`/pickups/${id}/accept`)),
  release: (id) => api.post(`/pickups/${id}/release`),
  collect: async (id, photo, body) => {
    const f = new FormData();
    f.append("photo", await shrink(photo));
    Object.entries(body).forEach(([k, v]) => f.append(k, v));
    return d(api.post(`/pickups/${id}/collect`, f));
  },
  receipt: (token) => d(api.get(`/public/receipts/${token}`)),
};

export const rewardApi = {
  wallet: () => d(api.get("/rewards/me")),
  coupons: () => d(api.get("/rewards/coupons")),
  claim: (id) => d(api.post(`/rewards/coupons/${id}/claim`)),
  leaderboard: (role) => d(api.get("/rewards/leaderboard", { params: { role } })),
};

export const aiApi = {
  command: (text, latitude, longitude) => d(api.post("/ai/command", { text, latitude, longitude })),
  chat: (message, latitude, longitude) => d(api.post("/ai/chat", { message, latitude, longitude })),
  fromPhoto: async (photo) => {
    const f = new FormData();
    f.append("photo", await shrink(photo));
    return d(api.post("/ai/complaint-from-photo", f));
  },
  adminSummary: () => d(api.get("/ai/admin-summary")),
};

export const notificationApi = {
  list: () => d(api.get("/notifications")),
  readAll: () => api.patch("/notifications/read-all"),
};

export const adminApi = {
  points: () => d(api.get("/admin/points")),
  createPoint: (b) => d(api.post("/admin/points", b)),
  updatePoint: (id, b) => d(api.put(`/admin/points/${id}`, b)),
  pointStatus: (id, active) => d(api.patch(`/admin/points/${id}/status`, { active })),
  regenerateQr: (id) => d(api.post(`/admin/points/${id}/qr/regenerate`)),
  zones: () => d(api.get("/admin/zones")),
  createZone: (name) => d(api.post("/admin/zones", { name })),
  vehicles: () => d(api.get("/admin/vehicles")),
  createVehicle: (b) => d(api.post("/admin/vehicles", b)),
  updateVehicle: (id, b) => d(api.put(`/admin/vehicles/${id}`, b)),
  vehicleStatus: (id, active) => d(api.patch(`/admin/vehicles/${id}/status`, { active })),
  users: () => d(api.get("/admin/users")),
  createUser: (b) => d(api.post("/admin/users", b)),
  userStatus: (id, status) => d(api.patch(`/admin/users/${id}/status`, { status })),
  complaints: (status) => d(api.get("/admin/complaints", { params: { status } })),
  updateComplaint: (id, b) => d(api.patch(`/admin/complaints/${id}`, b)),
  rejectComplaint: (id) => d(api.post(`/admin/complaints/${id}/reject`)),
  coupons: () => d(api.get("/admin/coupons")),
  createCoupon: (b) => d(api.post("/admin/coupons", b)),
  updateCoupon: (id, b) => d(api.patch(`/admin/coupons/${id}`, b)),
  couponClaims: () => d(api.get("/admin/coupon-claims")),
  useCoupon: (code) => d(api.post("/admin/coupon-claims/use", { code })),
  dumps: () => d(api.get("/admin/dumps")),
  summary: () => d(api.get("/dashboard/summary")),
  daily: (days = 14) => d(api.get("/dashboard/daily-waste", { params: { days } })),
  busiest: () => d(api.get("/dashboard/busiest-points")),
  exportCsv: () => api.get("/reports/export", { responseType: "blob" }).then((r) => r.data),
};
