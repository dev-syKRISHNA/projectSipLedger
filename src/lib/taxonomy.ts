export const BOTTLE_CATEGORIES = [
  { value: "WHISKY", label: "Whisky" },
  { value: "BRANDY", label: "Brandy" },
  { value: "RUM", label: "Rum" },
  { value: "VODKA", label: "Vodka" },
  { value: "GIN", label: "Gin" },
  { value: "BEER", label: "Beer" },
  { value: "WINE", label: "Wine" },
  { value: "LIQUEUR", label: "Liqueur" },
  { value: "OTHER", label: "Other" },
] as const;

export type BottleCategoryValue = (typeof BOTTLE_CATEGORIES)[number]["value"];

export const BOTTLE_SIZES_ML = [180, 375, 500, 750, 1000] as const;

export const TASTING_NOTES = [
  "Smoky",
  "Peaty",
  "Sweet",
  "Smooth",
  "Caramel",
  "Vanilla",
  "Oak",
  "Fruity",
  "Citrus",
  "Spicy",
  "Malty",
  "Herbal",
  "Crisp",
  "Floral",
] as const;

export const MOOD_TAGS = [
  "Chill",
  "Celebratory",
  "Reflective",
  "Festive",
  "Cozy",
  "Refreshing",
] as const;

export const COMPANY_TAGS = [
  "Solo",
  "Date Night",
  "Close Friends",
  "House Party",
  "Family Dinner",
] as const;

export const TIME_TAGS = [
  "Evening",
  "Weekend",
  "Late Night",
  "Rainy Day",
  "Sunday Afternoon",
] as const;

export const HOME_MIXERS = [
  "Cola",
  "Ginger Ale",
  "Club Soda",
  "Tonic Water",
  "Fresh Lime",
  "Black Coffee",
  "Orange Juice",
  "Pineapple Juice",
  "Coconut Water",
  "Cranberry Juice",
] as const;

export const COMPLIANCE_DISCLAIMER =
  "Official state price reference only; prices and availability are subject to local retail outlets; SipLedger does not sell or deliver alcohol.";

export const EMPTY_NOTES_COPY =
  "No tasting notes yet—be the first to review.";
