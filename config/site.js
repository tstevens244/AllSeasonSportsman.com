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

// Brand spellings that should be merged. Different capitalisations ("GLOCK" / "Glock")
// are merged automatically; list real aliases here. Key = spelling in Sellbrite.
export const brandAliases = {
  Lee: 'Lee Precision',
  'MEC OUTDOORS': 'MEC',
  'Frog Lube': 'FrogLube',
  'Thompson Center': 'Thompson/Center',
  'Thompson/Center Arms': 'Thompson/Center',
};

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

// The photo behind the strip at the top of the home page and the gun and caliber pages.
// Each section's own photo is in config/shelves.js.
// Photos are free-licence Unsplash photos (https://unsplash.com/license: commercial use,
// no attribution needed), loaded from Unsplash's image CDN. To use your own photo, put the
// file in public/img/lifestyle/ and give its path as `src`.
// `unsplash` is the photo id after "photo-" in an images.unsplash.com URL. `focus` says
// which part to keep when the photo is cut to a strip: 0 is the top, 1 the bottom.
export const lifestyle = {
  homeHero: {
    unsplash: '1788186805506-fa26fe22bc35',
    alt: 'Rifle parts and two cartridges laid out on a wooden workbench',
    focus: 0.62,
  },
};

/** Image URL for a lifestyle photo at a given width. */
export function lifestyleSrc(img, width) {
  if (img.src) return img.src;
  return `https://images.unsplash.com/photo-${img.unsplash}?auto=format&fit=crop&w=${width}&q=70`;
}
