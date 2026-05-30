export const CATEGORIES = ["Keys", "Bag", "Phone", "Wallet", "Jewelry", "Electronics", "Clothing", "Pet", "Other"];
export const COLORS = ["Black", "Brown", "Red", "Blue", "Green", "White", "Gray", "Silver", "Gold", "Multi"];
export const BRANDS = ["Jansport", "Nike", "Apple", "Samsung", "Coach", "Gucci", "Generic", "Unknown"];

export const CATEGORY_EMOJI: Record<string, string> = {
  Keys: "🔑", Bag: "🎒", Phone: "📱", Wallet: "💳", Jewelry: "💍",
  Electronics: "🔌", Clothing: "👕", Pet: "🐾", Other: "📦"
};

export interface Item {
  id: string;
  type: "lost" | "found";
  category: string;
  color: string;
  brand: string;
  desc: string;
  location: string;
  lat: number;
  lng: number;
  time: number;
  status: string;
  matchScore: number | null;
  userId: string;
  radius: number | null;
  photo: string | null;
  smartTag: string | null;
  matchedTo?: string;
}

export interface Alert {
  id: string;
  text: string;
  time: number;
  radius: string;
  category: string;
}

export const SAMPLE_LOST: Item[] = [
  { id: "l1", type: "lost", category: "Bag", color: "Black", brand: "Jansport", desc: "Black Jansport backpack with laptop inside, red keychain on zipper", location: "5th Ave & 23rd St", lat: 40.7413, lng: -73.9897, time: Date.now() - 3600000 * 2, status: "searching", matchScore: null, userId: "anon_7f2a", radius: 500, photo: null, smartTag: null },
  { id: "l2", type: "lost", category: "Keys", color: "Silver", brand: "Generic", desc: "Set of 4 keys on a blue carabiner with a bottle opener", location: "Central Park West", lat: 40.7736, lng: -73.9712, time: Date.now() - 3600000 * 5, status: "searching", matchScore: null, userId: "anon_3b8c", radius: 300, photo: null, smartTag: "airtag" },
  { id: "l3", type: "lost", category: "Phone", color: "Blue", brand: "Samsung", desc: "Samsung Galaxy S24 Ultra in blue case, cracked screen protector", location: "Times Square", lat: 40.758, lng: -73.9855, time: Date.now() - 3600000 * 1, status: "searching", matchScore: null, userId: "anon_9d1e", radius: 200, photo: null, smartTag: null },
  { id: "l4", type: "lost", category: "Wallet", color: "Brown", brand: "Coach", desc: "Brown leather Coach bifold wallet with initials 'M.R.' embossed", location: "Union Square", lat: 40.7359, lng: -73.9911, time: Date.now() - 3600000 * 8, status: "matched", matchScore: 87, userId: "anon_2c4f", radius: 400, photo: null, smartTag: null },
];

export const SAMPLE_FOUND: Item[] = [
  { id: "f1", type: "found", category: "Wallet", color: "Brown", brand: "Unknown", desc: "Brown leather wallet found on bench, has initials on front", location: "Union Square Park", lat: 40.7362, lng: -73.9908, time: Date.now() - 3600000 * 6, status: "unclaimed", matchScore: 87, matchedTo: "l4", userId: "anon_5e7g", radius: null, photo: null, smartTag: null },
  { id: "f2", type: "found", category: "Keys", color: "Silver", brand: "Generic", desc: "Keyring with several keys found near dog park", location: "Central Park", lat: 40.7729, lng: -73.9720, time: Date.now() - 3600000 * 3, status: "unclaimed", matchScore: 72, matchedTo: "l2", userId: "anon_8h2j", radius: null, photo: null, smartTag: null },
];

export const SAMPLE_ALERTS: Alert[] = [
  { id: "a1", text: "🎒 A black Jansport backpack was lost near 5th Ave — keep an eye out!", time: Date.now() - 3600000 * 2, radius: "500m", category: "Bag" },
  { id: "a2", text: "🔑 Silver keys on a blue carabiner lost near Central Park West. AirTag signal detected nearby.", time: Date.now() - 3600000 * 5, radius: "300m", category: "Keys" },
  { id: "a3", text: "📱 Blue Samsung phone lost in Times Square area — reward offered!", time: Date.now() - 3600000 * 1, radius: "200m", category: "Phone" },
];

export function computeMatchScore(lost: Item, found: Item): number {
  let score = 0;
  if (lost.category === found.category) score += 35;
  if (lost.color === found.color) score += 25;
  if (lost.brand !== "Unknown" && found.brand !== "Unknown" && lost.brand === found.brand) score += 15;
  const dist = Math.sqrt(Math.pow(lost.lat - found.lat, 2) + Math.pow(lost.lng - found.lng, 2)) * 111000;
  if (dist < 200) score += 20;
  else if (dist < 500) score += 12;
  else if (dist < 1000) score += 5;
  const descWords = lost.desc.toLowerCase().split(/\s+/);
  const foundWords = found.desc.toLowerCase().split(/\s+/);
  const overlap = descWords.filter(w => w.length > 3 && foundWords.includes(w)).length;
  score += Math.min(overlap * 3, 15);
  return Math.min(score, 99);
}

export function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}
