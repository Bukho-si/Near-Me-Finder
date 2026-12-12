export type DetectableVertical =
  | "SERVICES"
  | "SHOPS_DEALS"
  | "RESTAURANTS"
  | "PROPERTY"
  | "PERSONAL"
  | "JOBS"
  | "EVENTS"
  | "SPORTS_ACTIVITIES";

export const VERTICAL_LABELS: Record<DetectableVertical, string> = {
  SERVICES: "Services",
  SHOPS_DEALS: "Shops & Deals",
  RESTAURANTS: "Restaurants",
  PROPERTY: "Property",
  PERSONAL: "Personal",
  JOBS: "Jobs",
  EVENTS: "Events",
  SPORTS_ACTIVITIES: "Sports & Activities",
};

const KEYWORDS: Record<DetectableVertical, string[]> = {
  PROPERTY: [
    "room", "apartment", "flat", "house", "rent", "rental", "bedroom",
    "deposit", "furnished", "landlord", "tenant", "bachelor", "sectional title",
    "to let", "for rent", "2 bed", "3 bed", "granny flat", "garden flat",
  ],
  JOBS: [
    "job", "hiring", "vacancy", "salary", "cv", "apply", "shift",
    "full-time", "part-time", "learnership", "internship", "position available",
    "urgently needed", "driver wanted", "cashier", "receptionist",
  ],
  EVENTS: [
    "event", "ticket", "concert", "comedy", "market", "festival", "venue",
    "lineup", "performance", "tickets available", "doors open", "show",
    "gig", "night out", "matric dance", "celebration", "party",
  ],
  SHOPS_DEALS: [
    "selling", "for sale", "used", "second-hand", "phone", "laptop", "charger",
    "stock", "available", "item", "brand new", "price", "cash only",
    "delivery available", "collection", "whatsapp to buy",
  ],
  SERVICES: [
    "repair", "cleaning", "paint", "painter", "plumber", "electrician",
    "tutor", "mechanic", "quote", "installation", "maintenance", "driver",
    "security", "catering", "photography", "design", "building",
  ],
  RESTAURANTS: [
    "restaurant", "menu", "takeaway", "delivery", "kota", "shisanyama",
    "coffee", "pizza", "burger", "braai", "diner", "bistro", "cafe",
    "open daily", "now serving", "order now",
  ],
  PERSONAL: [
    "looking for", "plus-one", "companion", "travel buddy", "gym partner",
    "new in town", "friendship", "meet up", "date", "companion",
    "activity partner", "study partner",
  ],
  SPORTS_ACTIVITIES: [
    "soccer", "running", "gym", "hiking", "cycling", "yoga", "boxing",
    "netball", "club", "training", "fitness", "football", "cricket",
    "swimming", "marathon", "5k", "bootcamp", "crossfit",
  ],
};

export interface DetectionResult {
  predictedVertical: DetectableVertical | null;
  confidence: "high" | "medium" | "low" | "none";
  matchedKeywords: string[];
  suggestionMessage: string | null;
}

export function detectListingCategory({
  title,
  description,
  selectedVertical,
}: {
  title: string;
  description: string;
  selectedVertical: string;
}): DetectionResult {
  const text = `${title} ${description}`.toLowerCase();

  const scores: Record<DetectableVertical, string[]> = {} as Record<DetectableVertical, string[]>;
  for (const [v, keywords] of Object.entries(KEYWORDS) as [DetectableVertical, string[]][]) {
    scores[v] = keywords.filter(kw => text.includes(kw.toLowerCase()));
  }

  let bestVertical: DetectableVertical | null = null;
  let bestCount = 0;
  for (const [v, matched] of Object.entries(scores) as [DetectableVertical, string[]][]) {
    if (matched.length > bestCount) {
      bestCount = matched.length;
      bestVertical = v;
    }
  }

  if (!bestVertical || bestCount === 0) {
    return { predictedVertical: null, confidence: "none", matchedKeywords: [], suggestionMessage: null };
  }

  const confidence: "high" | "medium" | "low" =
    bestCount >= 3 ? "high" : bestCount >= 2 ? "medium" : "low";
  const matchedKeywords = scores[bestVertical];

  if (bestVertical === selectedVertical) {
    return { predictedVertical: bestVertical, confidence, matchedKeywords, suggestionMessage: null };
  }

  const predicted = VERTICAL_LABELS[bestVertical];
  const selected = VERTICAL_LABELS[selectedVertical as DetectableVertical] ?? selectedVertical;
  const suggestionMessage = `This looks like a ${predicted} listing. You selected ${selected}.`;

  return { predictedVertical: bestVertical, confidence, matchedKeywords, suggestionMessage };
}
