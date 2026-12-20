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

// Maps Sellbrite category paths to the store's menu. First match wins.
// Anything that matches nothing keeps its Sellbrite path minus "Sporting Goods".
export const categoryMap = [
  ['Sporting Goods > Hunting > Gun Parts', 'Gun Parts'],
  ['Sporting Goods > Hunting > Ammunition Reloading', 'Reloading'],
  ['Sporting Goods > Hunting > Reloading', 'Reloading'],
  ['Sporting Goods > Hunting > Gun Cleaning', 'Cleaning & Lube'],
  ['Sporting Goods > Hunting > Gun Accessories', 'Gun Accessories'],
  ['Sporting Goods > Hunting > Scopes, Optics & Lasers', 'Optics'],
  ['Sporting Goods > Hunting', 'Hunting'],
];

// Top menu order. Categories not listed here come after, alphabetically.
export const topCategories = ['Gun Parts', 'Reloading', 'Cleaning & Lube', 'Gun Accessories', 'Optics', 'Hunting'];

// Lifestyle imagery for the home and category pages only (never product pages).
// Drop real or AI-made photos into public/img/lifestyle/ and change the file names here.
export const lifestyle = {
  homeHero: { src: '/img/lifestyle/hero-workbench.svg', alt: 'Gunsmith workbench with a 1911 slide and small parts' },
  homeTiles: {
    'Gun Parts': { src: '/img/lifestyle/gun-parts.svg', alt: 'Pistol parts laid out on a bench mat' },
    Reloading: { src: '/img/lifestyle/reloading.svg', alt: 'Lee reloading press on a wooden bench' },
    'Cleaning & Lube': { src: '/img/lifestyle/cleaning.svg', alt: 'Cleaning rod, patches and gun oil' },
    Hunting: { src: '/img/lifestyle/hunting.svg', alt: 'Hunter in a field at first light' },
  },
};
