export const SHOP_COORDINATES = {
  latitude: 23.8103, // Example Dhaka coordinates (Mirpur/Banani area)
  longitude: 90.4125,
};

export const GEOFENCE_RADIUS_METERS = 20;
export const SHOP_SSID = "SalonOS_Secure_2.4G";

export const CURRENCY_SYMBOL = "৳"; // BDT Taka symbol

export const COMMISSION_TIERS = [
  { limit: 10000, rate: 0.25, label: '< 10k' },
  { limit: 20000, rate: 0.30, label: '10k - 20k' },
  { limit: Infinity, rate: 0.35, label: '> 20k' },
];
