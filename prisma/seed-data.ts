export type SeedUserRole = "MEMBER" | "CURATOR" | "ADMIN";
export type SeedBottleCategory =
  | "WHISKY"
  | "BRANDY"
  | "RUM"
  | "VODKA"
  | "GIN"
  | "BEER"
  | "WINE"
  | "LIQUEUR"
  | "OTHER";
export type SeedListType = "IMFL" | "BEER_WINE" | "FMFL" | "ALL";
export type SeedDrinkType = "COCKTAIL" | "MOCKTAIL";
export type SeedRecipeTier = "CURATOR_FEATURED" | "COMMUNITY";

export interface SeedState {
  code: string;
  name: string;
  authorityName: string;
  legalDrinkingAge: number;
}

export interface SeedUser {
  name: string;
  email: string;
  password: string;
  handle: string;
  bio: string | null;
  role: SeedUserRole;
  dateOfBirth: string;
  homeStateCode: string;
}

export interface SeedBottle {
  slug: string;
  name: string;
  normalizedName: string;
  category: SeedBottleCategory;
  subCategory: string | null;
  description: string | null;
  curatedTastingNotes: string[];
  curatedOccasions: string[];
}

export interface SeedStateListing {
  bottleSlug: string;
  stateCode: string;
  listType: SeedListType;
  productCode: string;
  rawDescription: string;
  sizeMl: number;
  strengthProof: number | null;
  mrp: number;
  previousMrp: number | null;
  isActive: boolean;
  priceListDate: string;
}

export interface SeedReview {
  bottleSlug: string;
  userEmail: string;
  rating: number;
  body: string;
  tastingNotes: string[];
  moodTags: string[];
  companyTags: string[];
  timeTags: string[];
}

export type SeedRecipeIngredient = {
  name: string;
  amount: string;
  isHomeMixer: boolean;
};

export interface SeedRecipe {
  title: string;
  slug: string;
  drinkType: SeedDrinkType;
  tier: SeedRecipeTier;
  bottleSlug: string | null;
  authorEmail: string;
  summary: string;
  ingredients: SeedRecipeIngredient[];
  steps: string[];
  homeMixers: string[];
  prepMinutes: number;
}

export interface SeedRecipeLike {
  userEmail: string;
  recipeSlug: string;
}

export interface SeedFavoriteBottle {
  userEmail: string;
  bottleSlug: string;
}

export const STARTER_SEED_DATA: {
  states: SeedState[];
  users: SeedUser[];
  bottles: SeedBottle[];
  listings: SeedStateListing[];
  reviews: SeedReview[];
  recipes: SeedRecipe[];
  recipeLikes: SeedRecipeLike[];
  favoriteBottles: SeedFavoriteBottle[];
} = {
  states: [
    {
      code: "KL",
      name: "Kerala",
      authorityName: "KSBC / BEVCO",
      legalDrinkingAge: 23,
    },
  ],

  users: [
    {
      name: "SipLedger Admin",
      email: "admin@sipledger.local",
      password: "Admin@1234",
      handle: "sipledger-admin",
      bio: "Platform governance & state price list maintainer.",
      role: "ADMIN",
      dateOfBirth: "1992-05-15",
      homeStateCode: "KL",
    },
    {
      name: "Chandan Mendiratta",
      email: "curator@sipledger.local",
      password: "Curator@1234",
      handle: "mixitupwithmendi",
      bio: "Whisky educator, cocktail creator & tasting storyteller.",
      role: "CURATOR",
      dateOfBirth: "1991-08-20",
      homeStateCode: "KL",
    },
    {
      name: "Arjun Nair",
      email: "member@sipledger.local",
      password: "Member@1234",
      handle: "arjunnair",
      bio: "Weekend dram explorer based in Kochi.",
      role: "MEMBER",
      dateOfBirth: "1997-04-10",
      homeStateCode: "KL",
    },
    {
      name: "Meera Menon",
      email: "meera@sipledger.local",
      password: "Member@1234",
      handle: "meeramenon",
      bio: "Home bartender & botanical gin enthusiast.",
      role: "MEMBER",
      dateOfBirth: "1998-11-02",
      homeStateCode: "KL",
    },
  ],

  bottles: [
    {
      slug: "old-monk-xxx-rum",
      name: "Old Monk XXX Dark Rum",
      normalizedName: "old monk xxx dark rum",
      category: "RUM",
      subCategory: "Dark Rum",
      description:
        "Iconic Indian vatted dark rum aged in oak barrels with rich molasses, vanilla, and warm spice.",
      curatedTastingNotes: ["Caramel", "Vanilla", "Sweet", "Spicy"],
      curatedOccasions: ["Rainy Day", "Close Friends", "Weekend"],
    },
    {
      slug: "mansion-house-french-brandy",
      name: "Mansion House French Brandy",
      normalizedName: "mansion house french brandy",
      category: "BRANDY",
      subCategory: "VSOP Style Brandy",
      description:
        "Smooth everyday Indian brandy popular across Kerala for neat pours or simple citrus highballs.",
      curatedTastingNotes: ["Smooth", "Fruity", "Caramel", "Oak"],
      curatedOccasions: ["Evening", "Chill", "Close Friends"],
    },
    {
      slug: "jameson-irish-whiskey",
      name: "Jameson Irish Whiskey",
      normalizedName: "jameson irish whiskey",
      category: "WHISKY",
      subCategory: "Triple Distilled Irish Whiskey",
      description:
        "Approachable triple-distilled Irish whiskey balancing orchard fruit, toasted wood, and gentle spice.",
      curatedTastingNotes: ["Smooth", "Vanilla", "Oak", "Spicy"],
      curatedOccasions: ["Weekend", "Celebratory", "Close Friends"],
    },
    {
      slug: "amrut-fusion-single-malt",
      name: "Amrut Fusion Single Malt Whisky",
      normalizedName: "amrut fusion single malt whisky",
      category: "WHISKY",
      subCategory: "Indian Single Malt",
      description:
        "World-acclaimed Indian single malt marrying unpeated Indian barley with peated Scottish barley.",
      curatedTastingNotes: ["Peaty", "Smoky", "Malty", "Spicy"],
      curatedOccasions: ["Reflective", "Solo", "Late Night"],
    },
    {
      slug: "paul-john-brilliance",
      name: "Paul John Brilliance Single Malt",
      normalizedName: "paul john brilliance single malt",
      category: "WHISKY",
      subCategory: "Unpeated Indian Single Malt",
      description:
        "Goan single malt distilled from Indian six-row barley and matured in ex-bourbon casks.",
      curatedTastingNotes: ["Sweet", "Vanilla", "Malty", "Fruity"],
      curatedOccasions: ["Evening", "Date Night", "Celebratory"],
    },
    {
      slug: "jaisalmer-indian-craft-gin",
      name: "Jaisalmer Indian Craft Gin",
      normalizedName: "jaisalmer indian craft gin",
      category: "GIN",
      subCategory: "Indian Craft Gin",
      description:
        "Triple-distilled grain spirit infused with 11 botanicals including Darjeeling green tea, lemongrass, and coriander.",
      curatedTastingNotes: ["Herbal", "Citrus", "Floral", "Crisp"],
      curatedOccasions: ["Refreshing", "Sunday Afternoon", "Date Night"],
    },
    {
      slug: "greater-than-london-dry-gin",
      name: "Greater Than London Dry Gin",
      normalizedName: "greater than london dry gin",
      category: "GIN",
      subCategory: "London Dry Gin",
      description:
        "Crisp Goan craft London Dry gin built around juniper, ginger, lemongrass, and sweet orange peel.",
      curatedTastingNotes: ["Crisp", "Citrus", "Herbal"],
      curatedOccasions: ["House Party", "Refreshing", "Weekend"],
    },
    {
      slug: "magic-moments-pure-grain-vodka",
      name: "Magic Moments Pure Grain Vodka",
      normalizedName: "magic moments pure grain vodka",
      category: "VODKA",
      subCategory: "Grain Vodka",
      description:
        "Clean triple-distilled grain vodka suited for crisp citrus and juice mixers.",
      curatedTastingNotes: ["Crisp", "Smooth"],
      curatedOccasions: ["House Party", "Weekend"],
    },
    {
      slug: "kingfisher-strong-premium-beer",
      name: "Kingfisher Strong Premium Beer",
      normalizedName: "kingfisher strong premium beer",
      category: "BEER",
      subCategory: "Strong Lager",
      description:
        "Full-bodied Indian strong lager with crisp carbonation and malty finish.",
      curatedTastingNotes: ["Malty", "Crisp"],
      curatedOccasions: ["House Party", "Sunday Afternoon", "Close Friends"],
    },
    {
      slug: "sula-chenin-blanc",
      name: "Sula Chenin Blanc",
      normalizedName: "sula chenin blanc",
      category: "WINE",
      subCategory: "White Wine",
      description:
        "Easy-drinking Nashik white wine with bright tropical fruit, green apple, and balanced acidity.",
      curatedTastingNotes: ["Fruity", "Citrus", "Crisp", "Floral"],
      curatedOccasions: ["Date Night", "Family Dinner", "Sunday Afternoon"],
    },
    {
      slug: "mcdowells-no1-luxury-whisky",
      name: "McDowell's No.1 Luxury Whisky",
      normalizedName: "mcdowells no1 luxury whisky",
      category: "WHISKY",
      subCategory: "Indian Blended Whisky",
      description: null,
      curatedTastingNotes: [],
      curatedOccasions: [],
    },
    {
      slug: "honey-bee-brandy",
      name: "Honey Bee Brandy",
      normalizedName: "honey bee brandy",
      category: "BRANDY",
      subCategory: "Indian Brandy",
      description: null,
      curatedTastingNotes: [],
      curatedOccasions: [],
    },
  ],

  listings: [
    // Old Monk XXX Dark Rum (multi-size + price drop)
    {
      bottleSlug: "old-monk-xxx-rum",
      stateCode: "KL",
      listType: "IMFL",
      productCode: "KL-IMFL-1001-180",
      rawDescription: "OLD MONK XXX RUM 180ML",
      sizeMl: 180,
      strengthProof: 75.0,
      mrp: 165,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },
    {
      bottleSlug: "old-monk-xxx-rum",
      stateCode: "KL",
      listType: "IMFL",
      productCode: "KL-IMFL-1001-375",
      rawDescription: "OLD MONK XXX RUM 375ML",
      sizeMl: 375,
      strengthProof: 75.0,
      mrp: 330,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },
    {
      bottleSlug: "old-monk-xxx-rum",
      stateCode: "KL",
      listType: "IMFL",
      productCode: "KL-IMFL-1001-750",
      rawDescription: "OLD MONK XXX RUM 750ML",
      sizeMl: 750,
      strengthProof: 75.0,
      mrp: 640,
      previousMrp: 660,
      isActive: true,
      priceListDate: "2026-12-01",
    },
    {
      bottleSlug: "old-monk-xxx-rum",
      stateCode: "KL",
      listType: "IMFL",
      productCode: "KL-IMFL-1001-1000",
      rawDescription: "OLD MONK XXX RUM 1000ML",
      sizeMl: 1000,
      strengthProof: 75.0,
      mrp: 860,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },

    // Mansion House French Brandy (multi-size)
    {
      bottleSlug: "mansion-house-french-brandy",
      stateCode: "KL",
      listType: "IMFL",
      productCode: "KL-IMFL-1042-180",
      rawDescription: "MANSION HOUSE FRENCH BRANDY 180ML",
      sizeMl: 180,
      strengthProof: 75.0,
      mrp: 240,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },
    {
      bottleSlug: "mansion-house-french-brandy",
      stateCode: "KL",
      listType: "IMFL",
      productCode: "KL-IMFL-1042-375",
      rawDescription: "MANSION HOUSE FRENCH BRANDY 375ML",
      sizeMl: 375,
      strengthProof: 75.0,
      mrp: 480,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },
    {
      bottleSlug: "mansion-house-french-brandy",
      stateCode: "KL",
      listType: "IMFL",
      productCode: "KL-IMFL-1042-750",
      rawDescription: "MANSION HOUSE FRENCH BRANDY 750ML",
      sizeMl: 750,
      strengthProof: 75.0,
      mrp: 950,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },

    // Jameson Irish Whiskey (FMFL + price hike delta)
    {
      bottleSlug: "jameson-irish-whiskey",
      stateCode: "KL",
      listType: "FMFL",
      productCode: "KL-FMFL-2010-750",
      rawDescription: "JAMESON IRISH WHISKEY 750ML",
      sizeMl: 750,
      strengthProof: 70.0,
      mrp: 2150,
      previousMrp: 2050,
      isActive: true,
      priceListDate: "2026-12-01",
    },
    {
      bottleSlug: "jameson-irish-whiskey",
      stateCode: "KL",
      listType: "FMFL",
      productCode: "KL-FMFL-2010-1000",
      rawDescription: "JAMESON IRISH WHISKEY 1000ML",
      sizeMl: 1000,
      strengthProof: 70.0,
      mrp: 2850,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },

    // Amrut Fusion Single Malt
    {
      bottleSlug: "amrut-fusion-single-malt",
      stateCode: "KL",
      listType: "IMFL",
      productCode: "KL-IMFL-1180-750",
      rawDescription: "AMRUT FUSION SINGLE MALT WHISKY 750ML",
      sizeMl: 750,
      strengthProof: 87.5,
      mrp: 3650,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },

    // Paul John Brilliance
    {
      bottleSlug: "paul-john-brilliance",
      stateCode: "KL",
      listType: "IMFL",
      productCode: "KL-IMFL-1195-750",
      rawDescription: "PAUL JOHN BRILLIANCE SINGLE MALT 750ML",
      sizeMl: 750,
      strengthProof: 80.5,
      mrp: 3100,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },

    // Jaisalmer Indian Craft Gin
    {
      bottleSlug: "jaisalmer-indian-craft-gin",
      stateCode: "KL",
      listType: "IMFL",
      productCode: "KL-IMFL-1230-750",
      rawDescription: "JAISALMER INDIAN CRAFT GIN 750ML",
      sizeMl: 750,
      strengthProof: 75.0,
      mrp: 2950,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },

    // Greater Than London Dry Gin
    {
      bottleSlug: "greater-than-london-dry-gin",
      stateCode: "KL",
      listType: "IMFL",
      productCode: "KL-IMFL-1244-750",
      rawDescription: "GREATER THAN LONDON DRY GIN 750ML",
      sizeMl: 750,
      strengthProof: 75.0,
      mrp: 1180,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },

    // Magic Moments Pure Grain Vodka (multi-size)
    {
      bottleSlug: "magic-moments-pure-grain-vodka",
      stateCode: "KL",
      listType: "IMFL",
      productCode: "KL-IMFL-1305-180",
      rawDescription: "MAGIC MOMENTS PURE GRAIN VODKA 180ML",
      sizeMl: 180,
      strengthProof: 75.0,
      mrp: 220,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },
    {
      bottleSlug: "magic-moments-pure-grain-vodka",
      stateCode: "KL",
      listType: "IMFL",
      productCode: "KL-IMFL-1305-375",
      rawDescription: "MAGIC MOMENTS PURE GRAIN VODKA 375ML",
      sizeMl: 375,
      strengthProof: 75.0,
      mrp: 440,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },
    {
      bottleSlug: "magic-moments-pure-grain-vodka",
      stateCode: "KL",
      listType: "IMFL",
      productCode: "KL-IMFL-1305-750",
      rawDescription: "MAGIC MOMENTS PURE GRAIN VODKA 750ML",
      sizeMl: 750,
      strengthProof: 75.0,
      mrp: 870,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },

    // Kingfisher Strong Premium Beer (BEER_WINE)
    {
      bottleSlug: "kingfisher-strong-premium-beer",
      stateCode: "KL",
      listType: "BEER_WINE",
      productCode: "KL-BW-3002-500",
      rawDescription: "KINGFISHER STRONG PREMIUM BEER 500ML CAN",
      sizeMl: 500,
      strengthProof: 14.0,
      mrp: 150,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },

    // Sula Chenin Blanc (BEER_WINE)
    {
      bottleSlug: "sula-chenin-blanc",
      stateCode: "KL",
      listType: "BEER_WINE",
      productCode: "KL-BW-3115-375",
      rawDescription: "SULA CHENIN BLANC WHITE WINE 375ML",
      sizeMl: 375,
      strengthProof: 21.0,
      mrp: 520,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },
    {
      bottleSlug: "sula-chenin-blanc",
      stateCode: "KL",
      listType: "BEER_WINE",
      productCode: "KL-BW-3115-750",
      rawDescription: "SULA CHENIN BLANC WHITE WINE 750ML",
      sizeMl: 750,
      strengthProof: 21.0,
      mrp: 980,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },

    // Un-enriched bottle 1: McDowell's No.1 Luxury Whisky
    {
      bottleSlug: "mcdowells-no1-luxury-whisky",
      stateCode: "KL",
      listType: "IMFL",
      productCode: "KL-IMFL-1401-375",
      rawDescription: "MCDOWELLS NO 1 LUXURY WHISKY 375ML",
      sizeMl: 375,
      strengthProof: 75.0,
      mrp: 390,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },
    {
      bottleSlug: "mcdowells-no1-luxury-whisky",
      stateCode: "KL",
      listType: "IMFL",
      productCode: "KL-IMFL-1401-750",
      rawDescription: "MCDOWELLS NO 1 LUXURY WHISKY 750ML",
      sizeMl: 750,
      strengthProof: 75.0,
      mrp: 780,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },

    // Un-enriched bottle 2: Honey Bee Brandy
    {
      bottleSlug: "honey-bee-brandy",
      stateCode: "KL",
      listType: "IMFL",
      productCode: "KL-IMFL-1420-375",
      rawDescription: "HONEY BEE BRANDY 375ML",
      sizeMl: 375,
      strengthProof: 75.0,
      mrp: 360,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },
    {
      bottleSlug: "honey-bee-brandy",
      stateCode: "KL",
      listType: "IMFL",
      productCode: "KL-IMFL-1420-750",
      rawDescription: "HONEY BEE BRANDY 750ML",
      sizeMl: 750,
      strengthProof: 75.0,
      mrp: 710,
      previousMrp: null,
      isActive: true,
      priceListDate: "2026-12-01",
    },
  ],

  reviews: [
    {
      bottleSlug: "old-monk-xxx-rum",
      userEmail: "curator@sipledger.local",
      rating: 5,
      body: "Rich caramelized jaggery, toasted vanilla pod, and clove warmth. Best enjoyed with a single large ice cube or ginger ale in monsoon weather.",
      tastingNotes: ["Caramel", "Vanilla", "Spicy"],
      moodTags: ["Cozy", "Chill"],
      companyTags: ["Close Friends"],
      timeTags: ["Rainy Day", "Evening"],
    },
    {
      bottleSlug: "old-monk-xxx-rum",
      userEmail: "member@sipledger.local",
      rating: 4,
      body: "Unbeatable value at the Kerala MRP. Sweet molasses nose that holds up really well with cold cola and fresh lime.",
      tastingNotes: ["Sweet", "Caramel"],
      moodTags: ["Chill"],
      companyTags: ["House Party", "Close Friends"],
      timeTags: ["Weekend"],
    },
    {
      bottleSlug: "jameson-irish-whiskey",
      userEmail: "curator@sipledger.local",
      rating: 5,
      body: "Silky grain-and-pot-still balance with baked apple, light vanilla oak, and zero harsh burn. Effortless neat or in a ginger highball.",
      tastingNotes: ["Smooth", "Vanilla", "Oak"],
      moodTags: ["Celebratory", "Chill"],
      companyTags: ["Close Friends", "Date Night"],
      timeTags: ["Weekend", "Evening"],
    },
    {
      bottleSlug: "jameson-irish-whiskey",
      userEmail: "meera@sipledger.local",
      rating: 4,
      body: "Easy crowd-pleaser for house gatherings. A splash of ginger ale and lime wakes up the orchard fruit notes.",
      tastingNotes: ["Smooth", "Fruity"],
      moodTags: ["Refreshing"],
      companyTags: ["House Party"],
      timeTags: ["Weekend"],
    },
    {
      bottleSlug: "amrut-fusion-single-malt",
      userEmail: "curator@sipledger.local",
      rating: 5,
      body: "Bold tropical oak, dark chocolate, and a gentle campfire peat ribbon. Needs just two drops of water to open up the spice.",
      tastingNotes: ["Peaty", "Smoky", "Spicy", "Oak"],
      moodTags: ["Reflective"],
      companyTags: ["Solo"],
      timeTags: ["Late Night"],
    },
    {
      bottleSlug: "jaisalmer-indian-craft-gin",
      userEmail: "curator@sipledger.local",
      rating: 5,
      body: "Bright lemongrass and Darjeeling green tea aromatics layered over classic juniper. Exceptional with chilled tonic and orange peel.",
      tastingNotes: ["Herbal", "Citrus", "Floral"],
      moodTags: ["Refreshing"],
      companyTags: ["Date Night"],
      timeTags: ["Sunday Afternoon"],
    },
    {
      bottleSlug: "jaisalmer-indian-craft-gin",
      userEmail: "meera@sipledger.local",
      rating: 5,
      body: "Fragrant and crisp without overpowering juniper. One of the cleanest Indian craft gins for weekend sundowners.",
      tastingNotes: ["Crisp", "Citrus"],
      moodTags: ["Refreshing", "Chill"],
      companyTags: ["Close Friends"],
      timeTags: ["Sunday Afternoon"],
    },
    {
      bottleSlug: "mansion-house-french-brandy",
      userEmail: "member@sipledger.local",
      rating: 4,
      body: "Dependable smooth brandy with gentle grape sweetness and warm oak finish. Great budget bottle for quiet evenings.",
      tastingNotes: ["Smooth", "Fruity", "Caramel"],
      moodTags: ["Cozy"],
      companyTags: ["Solo", "Close Friends"],
      timeTags: ["Evening"],
    },
    {
      bottleSlug: "paul-john-brilliance",
      userEmail: "member@sipledger.local",
      rating: 4,
      body: "Honeyed barley, vanilla custard, and mild baking spice. Very approachable introduction to Indian single malts.",
      tastingNotes: ["Sweet", "Vanilla", "Malty"],
      moodTags: ["Celebratory"],
      companyTags: ["Date Night"],
      timeTags: ["Evening"],
    },
    {
      bottleSlug: "greater-than-london-dry-gin",
      userEmail: "meera@sipledger.local",
      rating: 4,
      body: "Clean citrus-forward dry gin at a fair state price. Works nicely with tonic water or club soda and fresh lime.",
      tastingNotes: ["Crisp", "Citrus", "Herbal"],
      moodTags: ["Refreshing"],
      companyTags: ["House Party"],
      timeTags: ["Weekend"],
    },
  ],

  recipes: [
    {
      title: "Spiced Monsoon Old Monk Highball",
      slug: "spiced-monk-monsoon-highball",
      drinkType: "COCKTAIL",
      tier: "CURATOR_FEATURED",
      bottleSlug: "old-monk-xxx-rum",
      authorEmail: "curator@sipledger.local",
      summary:
        "Warm vanilla-molasses dark rum lifted with crisp ginger ale and fresh lime for humid coastal evenings.",
      ingredients: [
        { name: "Old Monk XXX Dark Rum", amount: "60 ml", isHomeMixer: false },
        { name: "Chilled Ginger Ale", amount: "120 ml", isHomeMixer: true },
        { name: "Fresh Lime Juice", amount: "15 ml", isHomeMixer: true },
        { name: "Crushed Cinnamon Pinch", amount: "1 pinch", isHomeMixer: true },
      ],
      steps: [
        "Fill a tall highball glass with large ice cubes.",
        "Pour Old Monk XXX Dark Rum and fresh lime juice over the ice.",
        "Top gently with chilled ginger ale and stir once from the bottom.",
        "Finish with a light dusting of cinnamon and a lime wheel.",
      ],
      homeMixers: ["Ginger Ale", "Fresh Lime"],
      prepMinutes: 3,
    },
    {
      title: "Malabar Ginger Lime Fizz",
      slug: "malabar-ginger-lime-fizz",
      drinkType: "MOCKTAIL",
      tier: "CURATOR_FEATURED",
      bottleSlug: null,
      authorEmail: "curator@sipledger.local",
      summary:
        "Zero-proof coastal refresher pairing black coffee, ginger ale, and bright lime zest.",
      ingredients: [
        { name: "Chilled Black Coffee", amount: "45 ml", isHomeMixer: true },
        { name: "Ginger Ale", amount: "120 ml", isHomeMixer: true },
        { name: "Fresh Lime Juice", amount: "15 ml", isHomeMixer: true },
        { name: "Club Soda", amount: "30 ml", isHomeMixer: true },
      ],
      steps: [
        "Fill a rocks or highball glass halfway with ice.",
        "Add chilled ginger ale, fresh lime juice, and club soda.",
        "Slowly float the chilled black coffee over the back of a spoon and express a lime peel.",
      ],
      homeMixers: ["Black Coffee", "Ginger Ale", "Fresh Lime", "Club Soda"],
      prepMinutes: 4,
    },
    {
      title: "Botanical Darjeeling Gin & Tonic",
      slug: "botanical-darjeeling-gin-tonic",
      drinkType: "COCKTAIL",
      tier: "CURATOR_FEATURED",
      bottleSlug: "jaisalmer-indian-craft-gin",
      authorEmail: "curator@sipledger.local",
      summary:
        "Crisp tonic build showcasing Jaisalmer's tea and lemongrass botanicals with fresh citrus.",
      ingredients: [
        {
          name: "Jaisalmer Indian Craft Gin",
          amount: "50 ml",
          isHomeMixer: false,
        },
        { name: "Chilled Tonic Water", amount: "120 ml", isHomeMixer: true },
        { name: "Fresh Lime Wedge", amount: "1 wedge", isHomeMixer: true },
      ],
      steps: [
        "Chill a balloon or highball glass with plenty of clear ice.",
        "Pour Jaisalmer Craft Gin over the ice and squeeze in a fresh lime wedge.",
        "Top gently with chilled tonic water and give one slow lift with a bar spoon.",
      ],
      homeMixers: ["Tonic Water", "Fresh Lime"],
      prepMinutes: 2,
    },
    {
      title: "Classic Monk & Cola",
      slug: "classic-monk-and-cola",
      drinkType: "COCKTAIL",
      tier: "COMMUNITY",
      bottleSlug: "old-monk-xxx-rum",
      authorEmail: "member@sipledger.local",
      summary:
        "Simple, no-fuss rum and chilled cola balanced with a sharp squeeze of fresh lime.",
      ingredients: [
        { name: "Old Monk XXX Dark Rum", amount: "60 ml", isHomeMixer: false },
        { name: "Chilled Cola", amount: "150 ml", isHomeMixer: true },
        { name: "Fresh Lime Juice", amount: "10 ml", isHomeMixer: true },
      ],
      steps: [
        "Pack a tall glass with ice cubes.",
        "Add Old Monk XXX Dark Rum and squeeze in fresh lime.",
        "Top with chilled cola and stir gently.",
      ],
      homeMixers: ["Cola", "Fresh Lime"],
      prepMinutes: 2,
    },
    {
      title: "Kochi Sunset Jameson Ginger",
      slug: "kochi-sunset-jameson-ginger",
      drinkType: "COCKTAIL",
      tier: "COMMUNITY",
      bottleSlug: "jameson-irish-whiskey",
      authorEmail: "meera@sipledger.local",
      summary:
        "Crisp Irish whiskey highball built with ginger ale and fresh lime for effortless weekend sipping.",
      ingredients: [
        { name: "Jameson Irish Whiskey", amount: "50 ml", isHomeMixer: false },
        { name: "Ginger Ale", amount: "140 ml", isHomeMixer: true },
        { name: "Fresh Lime Wedge", amount: "1 wedge", isHomeMixer: true },
      ],
      steps: [
        "Fill a highball glass to the brim with ice.",
        "Pour Jameson Irish Whiskey and top with chilled ginger ale.",
        "Squeeze and drop in a fresh lime wedge, then stir gently.",
      ],
      homeMixers: ["Ginger Ale", "Fresh Lime"],
      prepMinutes: 2,
    },
    {
      title: "Mansion House Citrus Soda",
      slug: "mansion-house-citrus-soda",
      drinkType: "COCKTAIL",
      tier: "COMMUNITY",
      bottleSlug: "mansion-house-french-brandy",
      authorEmail: "member@sipledger.local",
      summary:
        "Clean evening brandy spritz pairing chilled club soda with a splash of orange juice.",
      ingredients: [
        {
          name: "Mansion House French Brandy",
          amount: "60 ml",
          isHomeMixer: false,
        },
        { name: "Club Soda", amount: "100 ml", isHomeMixer: true },
        { name: "Orange Juice", amount: "45 ml", isHomeMixer: true },
      ],
      steps: [
        "Add ice cubes to a tall glass.",
        "Pour Mansion House Brandy and orange juice, then stir to chill.",
        "Top with cold club soda and garnish with an orange slice.",
      ],
      homeMixers: ["Club Soda", "Orange Juice"],
      prepMinutes: 3,
    },
  ],

  recipeLikes: [
    { userEmail: "member@sipledger.local", recipeSlug: "spiced-monk-monsoon-highball" },
    { userEmail: "meera@sipledger.local", recipeSlug: "spiced-monk-monsoon-highball" },
    { userEmail: "member@sipledger.local", recipeSlug: "malabar-ginger-lime-fizz" },
    { userEmail: "meera@sipledger.local", recipeSlug: "botanical-darjeeling-gin-tonic" },
    { userEmail: "curator@sipledger.local", recipeSlug: "classic-monk-and-cola" },
    { userEmail: "meera@sipledger.local", recipeSlug: "classic-monk-and-cola" },
    { userEmail: "member@sipledger.local", recipeSlug: "kochi-sunset-jameson-ginger" },
  ],

  favoriteBottles: [
    { userEmail: "member@sipledger.local", bottleSlug: "old-monk-xxx-rum" },
    { userEmail: "member@sipledger.local", bottleSlug: "jameson-irish-whiskey" },
    { userEmail: "curator@sipledger.local", bottleSlug: "amrut-fusion-single-malt" },
  ],
};
