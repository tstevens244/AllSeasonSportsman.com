// Store-wide settings. Change these instead of editing templates.
// Anything marked GUESS was picked during the first build and needs Tyler's OK.

export const site = {
  name: 'All Season Sportsman',
  legalName: 'All Season Sportsman LLC',
  url: 'https://allseasonsportsman.com',
  tagline: 'Gun parts, reloading supplies and hunting gear at fair prices.',
  description:
    'Replacement gun parts, Lee reloading supplies, cleaning and lube, and hunting gear. Search by part number or gun model. Free shipping on every order.',
  contactEmail: 'support@allseasonsportsman.com', // GUESS: placeholder address
  // Other places customers can buy the same items while online payment is not live.
  marketplaces: {
    ebay: '', // e.g. https://www.ebay.com/str/yourstore
    amazon: '', // e.g. https://www.amazon.com/s?me=YOURSELLERID
  },
};

export const catalog = {
  // When true, out-of-stock products get no page and no search entry.
  // When false (default), they show with an "Out of stock" label and no add-to-cart.
  hideOutOfStock: false,
  // No backorders: cart quantity is capped at what Sellbrite says is available.
  allowBackorders: false,
  // Business days before an in-stock order leaves the shop. GUESS.
  handlingDays: 1,
};

export const shipping = {
  currency: 'USD',
  // Shipping methods offered at checkout. Prices in cents.
  methods: [
    {
      id: 'standard',
      label: 'Free standard shipping',
      price: 0,
      minDays: 3,
      maxDays: 6,
    },
    {
      id: 'priority',
      label: 'Faster shipping (USPS Priority)',
      price: 1295, // GUESS: flat $12.95
      minDays: 1,
      maxDays: 3,
    },
  ],
  // US only for now. GUESS.
  countries: ['US'],
};

// California rule. A product cannot ship to CA when ANY of these match.
// Brand match is case-insensitive and exact.
export const californiaRule = {
  state: 'CA',
  blockedBrands: ['Wilson', 'Wilson Combat'],
  // Later: add the tag "no-ca" to a product in Sellbrite...
  blockedTags: ['no-ca'],
  // ...or set a Sellbrite custom attribute with this name to yes/true/1.
  blockedAttribute: 'NoCA',
};

// Payment is not connected yet (traditional processors refuse these products).
// Until it is, checkout saves an "order request" (status awaiting_payment) and tells
// the customer we will email a payment link. Tyler chose this on 2026-12-20.
//   'preview': also shows the finished card-payment step as a non-working mock-up
//              (fields are disabled and have no names, so nothing is ever sent).
//   'request': plain "payment coming soon" box instead of the mock-up.
//   'off':     hide checkout entirely.
export const payments = {
  enabled: false,
  mode: 'preview', // 'preview' | 'request' | 'off'
  // ORDERS LOCKED (Tyler, 2026-12-20): the site looks finished, checkout included,
  // but no order can be placed. The browser shows lockedMessage instead of
  // submitting, and the server refuses every order. Set to false to take orders.
  ordersLocked: true,
  lockedMessage: "We're not taking online orders just yet. Your cart is saved, and ordering opens soon. Need a part now? Email us and we'll help.",
};

// When a website order is paid, lower each sold item's available count in Sellbrite so
// eBay/Amazon/Walmart stay accurate (Tyler, 2026-12-25). This is the only write the site
// makes to Sellbrite: functions/_lib/sellbrite-stock-write.js. Set false to stop it.
export const stockWriteBack = { enabled: true };

// Maps Sellbrite category paths to the store's menu. First match wins.
// Anything that matches nothing keeps its Sellbrite path minus "Sporting Goods".
export const categoryMap = [
  // Exact Sellbrite/eBay paths first (prefix match, deeper levels kept as sub-categories).
  ['Sporting Goods > Hunting > Gun Parts', 'Gun Parts'],
  ['Sporting Goods > Hunting > Ammunition Reloading', 'Reloading'],
  ['Sporting Goods > Hunting > Reloading', 'Reloading'],
  ['Sporting Goods > Hunting > Gun Cleaning', 'Cleaning & Lube'],
  ['Sporting Goods > Hunting > Gun Accessories', 'Gun Accessories'],
  ['Sporting Goods > Hunting > Scopes, Optics & Lasers', 'Optics'],
  ['Sporting Goods > Hunting > Holsters', 'Gun Accessories'],
  // Then keyword rules for the many flat or channel-specific names in Sellbrite
  // ("Reloading Equipment", "Grips/Pads/Stocks", "SportAndRecreationOther", ...).
  [/\b(books?|dvds?|movies|software|decals?|shirts?|clothing|apparel|hats?|home & garden|business)\b/i, 'Other Gear'],
  [/reload|bullet|primer|powder measure|case (trim|prep)|\bdies?\b|press/i, 'Reloading'],
  [/clean|gun oil|lubric|solvent|\bbore\b/i, 'Cleaning & Lube'],
  [/gun parts|^parts$|rear sight|front sight|barrel|choke|grip|stock|recoil pad|^magazines$|trigger|spring|weapons/i, 'Gun Parts'],
  [/scope|optic|laser|sights|light|red dot|mount/i, 'Optics'],
  [/holster|ammo (box|pouch|can)|safe|security|tactical|duty|shooting|gun case|sling|target/i, 'Gun Accessories'],
  [/black powder|muzzleload|airgun|hunting|camping|hiking|outdoor|sportandrecreation|calls?\b|decoy/i, 'Hunting'],
  ['Sporting Goods > Hunting', 'Hunting'],
  [/.*/, 'Other Gear'],
];

// Brand spellings that should be merged. Different capitalisations ("GLOCK" / "Glock")
// are merged automatically; list real aliases here. Key = spelling in Sellbrite.
export const brandAliases = {
  Lee: 'Lee Precision',
  'MEC OUTDOORS': 'MEC',
  'Frog Lube': 'FrogLube',
  'Thompson Center': 'Thompson/Center',
  'Thompson/Center Arms': 'Thompson/Center',
};

export const topCategories = ['Gun Parts', 'Reloading', 'Cleaning & Lube', 'Gun Accessories', 'Optics', 'Hunting', 'Other Gear'];

// Picture that shows when a link to the site is shared (texts, Facebook, X and so on).
// Product pages use the product's own photo; products with no photo use this one.
// Apps remember pictures by address, so if you change the picture, give the file a new name.
export const shareImage = {
  path: '/img/share-card.png',
  width: 1200,
  height: 630,
  alt: 'All Season Sportsman: gun parts, reloading and hunting',
  // Apps need a full address that already works, so this stays on the Cloudflare address
  // until allseasonsportsman.com is connected. After that, site.url works too.
  origin: 'https://allseasonsportsman.pages.dev',
};

// Lifestyle imagery for the home and category pages only (never product pages).
// Photos are free-licence Unsplash photos (https://unsplash.com/license: commercial use,
// no attribution needed), loaded from Unsplash's image CDN. Swap in your own photos or
// AI images any time: put the file in public/img/lifestyle/ and use its path as `src`.
// `unsplash` is the photo id after "photo-" in an images.unsplash.com URL.
// To use a video in the home hero, put an .mp4 in public/video/ and set homeHero.video.
export const lifestyle = {
  homeHero: {
    unsplash: '1788186805506-fa26fe22bc35',
    alt: 'Rifle parts and two cartridges laid out on a wooden workbench',
    video: '', // e.g. '/video/hero.mp4' (muted, looping, under ~8 MB)
  },
  // Big photo sections on the home page, in this order. Layout: first is full width,
  // the next two sit side by side, the last is full width.
  sections: [
    {
      category: 'Gun Parts',
      kicker: 'Gun parts',
      title: 'The part that broke, on the shelf',
      text: 'Factory and used parts for pistols, rifles and shotguns.',
      cta: 'Shop gun parts',
      unsplash: '1788545912311-c00fd555299b',
      alt: 'Disassembled rifle parts and a scope on a cleaning mat',
    },
    {
      category: 'Reloading',
      kicker: 'Reloading',
      title: 'Load your own',
      text: 'Lee presses, dies, scales and case prep.',
      cta: 'Shop reloading',
      unsplash: '1598390367635-55152e31ec07',
      alt: 'Brass cartridges on a wooden table',
    },
    {
      category: 'Cleaning & Lube',
      kicker: 'Cleaning & lube',
      title: 'Keep it running',
      text: 'Solvents, oils, grease and patches.',
      cta: 'Shop cleaning',
      unsplash: '1788545842660-78d6f7666c0a',
      alt: 'Rifle parts with cleaning supplies and cotton swabs on a mat',
    },
    {
      category: 'Hunting',
      kicker: 'Hunting',
      title: 'Ready for the season',
      text: 'Calls, blaze orange and the basics for opening day.',
      cta: 'Shop hunting',
      unsplash: '1735594970075-e613ca75c567',
      alt: 'Hunter with a rifle walking through a field',
    },
  ],
  // Banner photos for category pages that have no section above.
  extraCategories: {
    'Gun Accessories': { unsplash: '1664786617506-8a359fe82e9e', alt: 'Rifle with a scope' },
    Optics: { unsplash: '1664786617506-8a359fe82e9e', alt: 'Rifle with a scope' },
  },
};

/** Image URL for a lifestyle photo at a given width. */
export function lifestyleSrc(img, width) {
  if (img.src) return img.src;
  return `https://images.unsplash.com/photo-${img.unsplash}?auto=format&fit=crop&w=${width}&q=70`;
}
