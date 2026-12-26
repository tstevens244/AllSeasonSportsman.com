// How products are organised for shoppers: sections, the shelves inside them, and the guns
// and calibers each product is for.
//
// Sellbrite's category comes from eBay and is often wrong for a shopper (it files a Glock
// trigger housing under "Cleaning Supplies" and Lee dies under "SportAndRecreationOther").
// So the store reads the product's BRAND and NAME, which always say what the item is.
//
// New products sort themselves the same way. When no rule knows what something is, it still
// goes to the right section, on that section's `general` shelf, and onto the list at
// /admin/shelves/ until it has a shelf of its own.
//
// To move one product: add its part number to `placed` below.
// To move a kind of product: change a rule below. Rules run top to bottom and the first
// match wins, so keep specific rules above general ones. `npm run shelves` prints where
// everything lands and lists anything no rule matched.

/**
 * photo: the picture behind the section's name (an Unsplash photo id, or `src` for a file in
 * public/img/). focus says which part to keep when it's cut to a strip: 0 is the top, 1 the
 * bottom. Each shelf's own small photo is public/img/shelves/<name>.webp.
 *
 * Order here is the order on the page. The rows of the wall always fill up, but it looks best
 * with 6 or 12 shelves in a section. A shelf with nothing in stock hides itself until
 * something comes back.
 *
 * general: the shelf for things that belong in the section but that no rule knows. The ones
 * called "More ..." stay hidden until something lands there.
 */
export const sections = [
  {
    name: 'Gun Parts',
    photo: { unsplash: '1788545912311-c00fd555299b', alt: 'Disassembled rifle parts and a scope on a cleaning mat', focus: 0.5 },
    shelves: [
      'Magazines',
      'Magazine Parts',
      'Recoil Springs & Guide Rods',
      'Springs',
      'Triggers & Hammers',
      'Firing Pins & Extractors',
      'Sights',
      'Grips & Stocks',
      'Slide, Barrel & Action',
      'Pins & Screws',
      'Choke Tubes & Plugs',
      'Gun Tools',
      'More Gun Parts',
    ],
    general: 'More Gun Parts',
  },
  {
    name: 'Reloading',
    photo: { unsplash: '1598390367635-55152e31ec07', alt: 'Brass cartridges on a wooden table', focus: 0.62 },
    shelves: [
      'Dies',
      'Shell Holders',
      'Decapping Dies & Pins',
      'Case Trimming & Gauges',
      'Bullet & Length Gauges',
      'Case Lube & Prep',
      'Priming',
      'Powder Measures & Funnels',
      'Press Parts & Lock Rings',
      'Shotshell Loading',
      'Casting & Bullet Pullers',
      'Manuals & Books',
      'More Reloading',
    ],
    general: 'More Reloading',
  },
  {
    name: 'Cleaning & Lube',
    photo: { unsplash: '1788545842660-78d6f7666c0a', alt: 'Rifle parts with cleaning supplies and cotton swabs on a mat', focus: 0.14 },
    shelves: ['Gun Oil, CLP & Solvent', 'Grease', 'Patches', 'Brushes, Swabs & Jags', 'Cloths & Wipes', 'Rods, Kits & More'],
    general: 'Rods, Kits & More',
    // Shelves that live in another section but get looked for here too.
    alsoShow: ['Muzzleloader Cleaning'],
  },
  {
    name: 'Muzzleloading',
    photo: { unsplash: '1780431420763-d0de043823d9', alt: 'Antique brass powder flask', focus: 0.42 },
    shelves: [
      'Breech Plugs & Nipples',
      'Ramrods & Bullet Starters',
      'Cappers & Loaders',
      'Powder Measures & Flasks',
      'Muzzleloader Cleaning',
      'Muzzleloader Tools & Parts',
    ],
    general: 'Muzzleloader Tools & Parts',
  },
  {
    name: 'Gun Accessories',
    photo: { unsplash: '1664786617506-8a359fe82e9e', alt: 'Two old revolvers in a display case', focus: 0.5 },
    shelves: ['Speedloaders', 'Moon Clips', 'Magazine Loaders', 'Slings & Swivels', 'Rails & Covers', 'Scope Bases & Mounts', 'Lights & Lasers', 'More Accessories'],
    general: 'More Accessories',
  },
  {
    name: 'Range & Hunting',
    photo: { unsplash: '1735594970075-e613ca75c567', alt: 'Hunter aiming a rifle in a field', focus: 0.42 },
    shelves: ['Ammo Boxes & Snap Caps', 'Cases & Pouches', 'Safes, Locks & Keys', 'Hunting & Archery', 'Hats, Shirts & Stickers', 'Knives, Mugs & More'],
    general: 'Knives, Mugs & More',
  },
];

/** Products put on a shelf by hand, by part number (the SKU in Sellbrite). This always wins. */
export const placed = {
  // '27-600': 'Springs',
};

// Words that mean "this is for a muzzleloader", whoever makes it.
const MUZZLE = /\b(cva|traditions|knight|thompson ?\/? ?center|t\/c|blackpowder products|muzzleload\w*|black ?powder|flintlock|ramrod|breech plug|musket|pyrodex)\b/i;
// Brands that make reloading gear and nothing else we carry (Hornady and Lyman make both).
const LOADER = /^(lee\b|rcbs|redding|mec\b|frankford)/i;

/**
 * One rule per line: the shelf, the words that put a product on it (`match`), and
 * optionally words that rule it out (`not`) or a second thing that must be true (`and`).
 * The text searched is "Brand | Product name".
 */
export const shelfRules = [
  // ----- Not parts -----
  { shelf: 'Hunting & Archery', match: /\bdvd\b|deer hunting/i },
  { shelf: 'Manuals & Books', match: /\bhandbook\b|\b(re)?loading (manual|guide)\b|annual manual|reference guide|\b(\d+(st|nd|rd|th)|revised) edition\b|long range shooting|ballistic software/i },
  { shelf: 'Hats, Shirts & Stickers', match: /\bt-?shirt\b|\bshirt\b|\bhats?\b|\bbeanie\b|\bknit cap\b|\bsticker\b|\bdecal\b|\bsafety cap\b|cap w\/ ?buckmark|medallion, pewter/i },
  { shelf: 'Case Lube & Prep', match: /\b(case|brass|vibratory|rotary|turbo)\b.*\btumbler|tumbling|(cob|walnut)( shell)? media|case (cleaner|cleaning|polish)|brass polish|ultrasonic|sonic cleaner/i },
  { shelf: 'Knives, Mugs & More', match: /tumbler|koozie|can cooler|\bmug\b|\bcooler\b|\bknife\b|\bknives\b|machete|sharpener|ka-?bar\b|spork|bottle opener|^yeti\b/i },
  { shelf: 'Ammo Boxes & Snap Caps', match: /dummy training rounds|snap caps?\b/i },
  { shelf: 'Hunting & Archery', match: /fletch|bow ?string|string wax|tenpoint|bear x\b|broadhead|field dressing|trail (marking|cam)|stealth cam|\bdeer\b|\bgrunt\b|game bag|blind kit|hunting backpack|quarter bags|turkey call|airgun pellets|binocular|trigger stick/i },
  { shelf: 'Knives, Mugs & More', match: /(safety|shooting)[ /-]*(shooting )?glasses|ear (muffs|plugs)/i },

  // ----- Muzzleloading -----
  { shelf: 'Ramrods & Bullet Starters', and: MUZZLE, match: /ramrod|(bullet|ball) starter|patch puller|bullet puller/i },
  { shelf: 'Muzzleloader Cleaning', and: MUZZLE, match: /anti-?seize|grease|clean|\bbrush\b|\bswab\b|\bpatches\b|solvent|\blube\b|\bjag\b|bore butter/i },
  { shelf: 'Cappers & Loaders', and: MUZZLE, match: /\bcapper\b|speed ?loader|loading tubes|primer (disc|caddy)|jacket (100|\d+) pack|full plastic (red )?jacket 1|plastic red jacket/i },
  { shelf: 'Muzzleloader Tools & Parts', and: MUZZLE, match: /wrench|nipple pick|tool\b|field kit|shooter'?s kit/i },
  { shelf: 'Powder Measures & Flasks', and: MUZZLE, match: /powder measure|flask|brass spout/i },
  { shelf: 'Breech Plugs & Nipples', and: MUZZLE, match: /breech plug|nipples?\b|conversion kit|variflame|primer adapter/i },
  { shelf: 'Muzzleloader Tools & Parts', match: MUZZLE },

  // ----- Speedloaders -----
  { shelf: 'Cases & Pouches', match: /speed ?loader case|\bcordura\b/i },
  { shelf: 'Magazine Loaders', match: /mag(azine)? (speed )?loader|dual magazine holder/i },
  { shelf: 'Moon Clips', match: /moon ?clip/i },
  { shelf: 'Speedloaders', match: /speed ?loader|speed clips/i },

  // ----- Rails, slings and optics (names that reloading rules would also catch) -----
  { shelf: 'Lights & Lasers', match: /flashlight|maglite|headlamp|cap light|penlight|\blaser(grips)?\b/i },
  { shelf: 'Scope Bases & Mounts', match: /scope (base|rail|mount|cover|ring)|weaver|rifle scope|optic adapter|light mount|picatinny-style rings|mounting system|integral ring/i },
  { shelf: 'Slings & Swivels', match: /\bsling\b|swivel|paraclip|\bms1\b|qd adapter/i },

  // ----- Reloading -----
  { shelf: 'Cases & Pouches', match: /shotgun shell holder/i },
  { shelf: 'Shotshell Loading', match: /\bmec\b|load[- ]?all\b|shotshell|wad guide|shot bushing|shot dipper|12-gauge conversion/i },
  { shelf: 'Press Parts & Lock Rings', match: /wooden ball grip|feed die|molded parts|sensor bushing|reloading bin/i },
  { shelf: 'Casting & Bullet Pullers', match: /bullet puller|\bmolds?\b|\bladle\b|production pot|\bingot\b|bullet sizer|\balox\b|bullet lube/i },
  { shelf: 'Case Trimming & Gauges', match: /case length gauge|trimmer|quick trim|zip trim|trim (die|length)|value trim|lock stud|chamfer|debur|nine pilot|case (gauge|spinner|conditioning|prep)|cartridge gauge|length\/headspace gauge|ball micrometer/i },
  { shelf: 'Bullet & Length Gauges', match: /comparator|overall length|\boal\b|modified case|headspace|anvil base/i },
  { shelf: 'Shell Holders', match: /shell ?holders?\b|shell ?plate/i },
  { shelf: 'Decapping Dies & Pins', match: /decap|depriming|expander|zip spindle/i },
  { shelf: 'Dies', match: /\bbushing (neck|full[- ]length|sizing|sizer|body)\b.*\bdies?\b/i },
  { shelf: 'Press Parts & Lock Rings', match: /\block(ing)? rings?\b|bushings?\b(?=.*(press|die|breech|lock-n-load))|(press|die|breech|lock-n-load|quick change|t-7).*bushings?\b|die (storage )?box|-die (storage )?(box|container)|die blocks|bushing storage/i, not: /headspace|quad-lock|1911/i },
  { shelf: 'Case Lube & Prep', match: /case (sizing )?(lube|wax)|sizing (die )?wax|(sizing|resizing) (lube|lubricant)|lube pad|neck brush|primer pocket|\bmica\b|dry neck lube|stuck case|unique case|(loading|reloading) block|counter mat/i },
  { shelf: 'Powder Measures & Funnels', match: /auto-?disk|auto ?drum|\bpowder\b|charge bar|dipper|funnel|trickle|\bscale\b|\brotor\b|hopper|charging die|drum set|drop tube|bead chain/i, not: /powder coated/i },
  { shelf: 'Priming', match: /\bprim(e|er|ing)\b/i },
  { shelf: 'Dies', match: /\bdies?\b|\bcrimp\b/i },
  { shelf: 'Press Parts & Lock Rings', match: /turret|pro 1000|load-?master|six pack|breech lock|lock-n-load|m-press|reloading tray|universal accessory handle/i },
  { shelf: 'Press Parts & Lock Rings', match: LOADER },

  // ----- Storage and range -----
  { shelf: 'Ammo Boxes & Snap Caps', match: /ammo (box|bx|caliber labels)|ammo box foam|flip-?top|case-?gard p-100/i },
  { shelf: 'Safes, Locks & Keys', match: /\bsafe\b.*(key|anchor|rfid|watch|sticker)|rapid safe|trigger lk|handcuff|lock key/i },
  { shelf: 'Cases & Pouches', match: /holster(?! grip)|range bag|gun ?sock|gun case|(handgun|gun) sack|handgun case|cheek piece & pouch|(ammo|magazine|mag|buttstock) pouch|choke tube case/i },

  // ----- Cleaning and lube -----
  { shelf: 'Grease', match: /\bgrease\b|choke tube lub/i },
  { shelf: 'Patches', match: /\bpatches\b/i },
  { shelf: 'Brushes, Swabs & Jags', match: /\bswabs?\b|\bbrush\b|\bjag\b|slotted (end|tip)|thread adapter converts|squeeg/i },
  { shelf: 'Cloths & Wipes', match: /\bcloth\b|\bwipes\b/i },
  { shelf: 'Gun Oil, CLP & Solvent', match: /\boil\b|\bclp\b|lubricant|protectant|gun lube|frog ?lube|break-?free|ultima-lube|solvent|degreaser|copper remover|ballistol/i },

  // ----- Gun parts -----
  { shelf: 'Choke Tubes & Plugs', match: /\bchoke\b|shotgun plug|shotgun magazine plug|2-shot extension/i },
  { shelf: 'Gun Tools', match: /\btools?\b|wrench|screwdriver|\bjig\b|parts tray|armorers|\bpunch(es)?\b/i, not: /& mini screwdriver/i },
  { shelf: 'Slide, Barrel & Action', match: /shell (lifter|elevator|stop)|\belevator\b(?=.*(gauge|\bga\b))|(shotgun|mossberg|remington|winchester).*\belevator\b/i, not: /sight/i },
  { shelf: 'Sights', match: /\bsights?\b|elevator/i },
  { shelf: 'Magazines', match: /\bmag(azine)?\b/i, and: /\d+[ -]?(rd|round)s?\b/i, not: /floor ?plate|follower|\btube\b|spring|release|dust cover/i },
  { shelf: 'Magazines', match: /\b\d+[- ]round (steel )?(black|blue)$/i },
  { shelf: 'Magazine Parts', match: /mag(azine)? (release|catch|latch|follower|floor|base|tube|dust|spring|cap\b|grip|adapter|extended)|base pads?\b|floor ?plate|grips? ext(ension)?\b/i },
  { shelf: 'Magazines', match: /\bmagazine\b|\bpmag\b/i, not: /grip cap/i },
  { shelf: 'Firing Pins & Extractors', match: /striker|spring loaded bearing|spring cups|firing pin safety w|ejection port|extractor assembly|extractor, extractor/i, not: /striker spring(?! guide)/i },
  { shelf: 'Recoil Springs & Guide Rods', match: /recoil (spring|buffer|guide)|guide rod|spring plug|shok-?buff|\bbuffers?\b/i },
  { shelf: 'Pins & Screws', match: /mainspring (cap|housing pin)/i },
  { shelf: 'Triggers & Hammers', match: /trigger housing with|trigger guard(?!.*\b(screw|nut)\b)|(slide|grip|head) safety|trigger w\/|trigger conversion|transfer bar|mainspring housing|hammer strut (&|and) hammer/i, not: /\bgrips\b/i },
  { shelf: 'Springs', match: /spring/i, not: /(w\/|with ?) ?spring|plunger tube spring kit/i },
  { shelf: 'Slide, Barrel & Action', match: /slide (stop|release|lock\b|cover|endcap)|barrel (band|link|bushing|retainer v)|bolt handle|operating handle|takedown lever(?! retaining)|barrel 5 link/i, not: /\bpin\b(?! glock)|band screw|spring for/i },
  { shelf: 'Pins & Screws', match: /\b(screws?|pins?|nut|stud|escutcheon|stock bolt)\b/i, not: /firing pin|w\/ ?screw|3[- ]pin|t-nut/i },
  { shelf: 'Firing Pins & Extractors', match: /firing pin|extractor|ejector(?! housing)|channel liner/i },
  { shelf: 'Grips & Stocks', match: /\bgrips?\b|backstrap|back strap|frontstrap|handall|monogrip|butt ?plate|\bstock\b|cheek (piece|riser)|recoil pad|\bforend\b|medallion|handguard/i, not: /base pin|trigger/i },
  { shelf: 'Triggers & Hammers', match: /trigger|hammer|\bsear\b|connector|\bstrut\b|mainspring/i },
  { shelf: 'Rails & Covers', match: /\brails?\b|m-?lok|picatinny|\brvg\b/i },
  { shelf: 'Slide, Barrel & Action', match: /\bslide\b|barrel|takedown|locking block|\blink\b|finger lever|feedthroat|bolt (stop|lock)|base pin|\blatch\b|carrier/i },
  { shelf: 'Pins & Screws', match: /plunger|\bplug\b|\bband\b|collar|bushing|\bretainer\b/i },

  // ----- Plainer words, once nothing above fits -----
  { shelf: 'Lights & Lasers', match: /(weapon|tactical|gun|rail|pistol|rifle) ?lights?\b|\btlr-?\d|\b(red|green) laser/i },
  { shelf: 'Scope Bases & Mounts', match: /\brings?\b.*\b(1[ -]?inch|1 ?in|30 ?mm|34 ?mm)\b|\b(1[ -]?inch|1 ?in|30 ?mm|34 ?mm)\b.*\brings?\b|rifle ?scope|spotting scope|red dot/i, not: /o-?ring/i },
  { shelf: 'Cases & Pouches', match: /\b(rifle|shotgun|pistol|gun|soft|hard|takedown|scoped|tactical)\b.*\bcase\b|\bscabbard\b|\bpouch\b/i },
  { shelf: 'Case Lube & Prep', match: /(loading|reloading|case|universal) (tray|block)/i },
  { shelf: 'Hunting & Archery', match: /(box|game|duck|goose|elk|predator|crow|mouth) calls?\b|\bcaller\b|decoy|\bscent|tree ?stand|\barrows?\b|\bquiver\b|crossbow|ground blind|game camera|trophy cam/i },
  { shelf: 'Slide, Barrel & Action', match: /charging handle|cocking (handle|piece)|\bbolt\b|loading gate|cartridge (stop|guide|interrupter|lifter|cutoff)|\bgas\b.*\b(ring|o-?ring|seal|block|tube|piston|system|cylinder|valve)s?\b|muzzle (brake|device)|compensator|flash (hider|suppressor)|thread protector|\bcylinder\b|\bcrane\b|\byoke\b|side ?plate|\bpiston\b|(operating|op|action) (rod|bar)|dust cover|decock/i },
  { shelf: 'Triggers & Hammers', match: /\bsafet(y|ies)\b|\bselector\b/i, not: /glasses|harness|\bvest\b|\bflag\b|\block\b/i },
  { shelf: 'Gun Tools', match: /\bvi[cs]e\b|bench block|torque driver|bore sighter/i },
];

/**
 * When no rule above knows an item, a word in its name can still say which section it belongs
 * in. First match wins. After this a gun in the name means Gun Parts, then Sellbrite's
 * category decides, then whatever the brand usually makes.
 */
export const sectionWords = [
  ['Muzzleloading', /\bsabots?\b|power ?belt/i],
  ['Cleaning & Lube', /\bclean(er|ing)?\b|bore ?(snake|guide|light|mop|stix)|\bblu(e)?ing\b|(gun|cold|perma) ?blue\b|\brust\b|scrubber|\bcleaning\b/i],
  ['Reloading', /\breload(ing)?\b|\bbullets\b|projectiles|\b\d+ ?(gr|grain)\b|\bbrass\b.*\b(ct|count|pack|pk|cases|\d{2,})\b|\b(unprimed|primed|virgin) |\bhulls?\b|\bwads?\b/i],
  ['Range & Hunting', /\btargets?\b|\bclays?\b|thrower|shoot-?n-?c|\bear ?muffs?\b|hearing|\bhunt(er|ers|ing)?\b|\bcamo\b|\bboots?\b|\bgloves?\b|\bvest\b|harness|\bammo\b/i],
  ['Gun Accessories', /bi-?pod|tri-?pod|mono-?pod|shooting (rest|stick|bag|mat)|gun (rest|rack|lock)|\bscope\b|\boptics?\b|reflex|holographic|\bmounts?\b|holster|\bbelt\b|\blaser\b|\blens\b/i],
  ['Gun Parts', /\bar-?(15|10)\b|\bak-?47\b|\bsks\b|\bparts? kit\b|\breceiver\b|\bframe\b|\boem\b|\bfactory (part|original)|\blever\b/i],
];

/** Which section a Sellbrite category means. First match wins; the paths come from eBay. */
export const sectionCategories = [
  ['Range & Hunting', /\b(books?|dvds?|movies|software|decals?|shirts?|clothing|apparel|hats?|home & garden|business)\b/i],
  ['Muzzleloading', /black ?powder|muzzleload/i],
  ['Reloading', /reload|bullet|primer|powder measure|case (trim|prep)|\bdies?\b|press/i],
  ['Cleaning & Lube', /clean|gun oil|lubric|solvent|\bbore\b/i],
  ['Gun Parts', /gun parts|^parts$|(rear|front) sight|barrel|choke|grip|stock|recoil pad|magazine(?! pouch)|trigger|spring/i],
  ['Gun Accessories', /scope|optic|laser|sights|light|red dot|mount|holster|sling|swivel|bipod|speed ?loader|gun accessories|tactical/i],
  ['Range & Hunting', /ammo (box|pouch|can)|safe|security|shooting|gun case|target|airgun|hunting|camping|hiking|outdoor|calls?\b|decoy|archery|knives/i],
];

/**
 * A broken trigger spring gets looked for under Springs and under Triggers, so small parts
 * are shown on both. `from` is where the rules above put it; `match` picks the second shelf.
 */
const SMALL_PARTS = ['Springs', 'Pins & Screws', 'Gun Tools', 'Slide, Barrel & Action', 'Firing Pins & Extractors'];
export const alsoOn = [
  { from: SMALL_PARTS, match: /trigger|hammer|\bsear\b|disconnector|mainspring/i, not: /hammer extension/i, shelf: 'Triggers & Hammers' },
  { from: SMALL_PARTS, match: /firing pin|striker|extractor|ejector(?! housing)/i, shelf: 'Firing Pins & Extractors' },
  { from: SMALL_PARTS, match: /\bmag(azine)? (release|catch|latch)|floor ?plate/i, shelf: 'Magazine Parts' },
  { from: SMALL_PARTS, match: /\bslide (stop|lock|cover)|barrel|takedown|locking block|finger lever|carrier|base pin/i, shelf: 'Slide, Barrel & Action' },
  { from: SMALL_PARTS, match: /\b(grips?|stock|butt ?plate|recoil pad|back ?strap)\b/i, not: /grip safety|grip frame/i, shelf: 'Grips & Stocks' },
  { from: SMALL_PARTS, match: /\bsights?\b/i, shelf: 'Sights' },
  { from: ['Magazine Parts', 'Firing Pins & Extractors', 'Triggers & Hammers'], match: /\bspring\b/i, not: /spring loaded|(w\/|with) ?spring/i, shelf: 'Springs' },
  { from: ['Magazine Parts', 'Sights', 'Firing Pins & Extractors'], match: /\b(screw|retaining pin|ejector pin|stop pin|cross pin)\b/i, not: /w\/ ?screw|with screw/i, shelf: 'Pins & Screws' },
  { from: ['Choke Tubes & Plugs'], match: /wrench/i, shelf: 'Gun Tools' },
  { from: ['Magazine Parts'], match: /grips? ext/i, shelf: 'Grips & Stocks' },
  { from: ['Grease'], match: /gun oil|oiler|\bclp\b/i, shelf: 'Gun Oil, CLP & Solvent' },
  { from: ['Muzzleloader Tools & Parts'], match: /scope base/i, shelf: 'Scope Bases & Mounts' },
];

// ----- What it's for -----
// Read from the product name only. If the name doesn't say, the product gets no label rather
// than a guess, so nobody is told a part fits when we don't know.

/** The text must mention `maker` and match `re`. */
const made = (maker, re) => (t) => maker.test(t) && re.test(t);
const RUGER = /\bruger\b/i;
const MARLIN = /\bmarlin\b/i;
const MOSSBERG = /mossberg|maverick/i;
const REMINGTON = /\bremington\b/i;
const SMITH = /s ?& ?w\b|smith ?& ?wesson/i;

/** [id, label, group, test]. Test is a RegExp or a function of "Brand | Product name". */
export const gunFits = [
  ['1911', '1911', '1911', /\b1911\b(?!-22)/],
  ['glock', 'Glock', 'Glock', /\bglocks?\b/i],
  ['ruger-10-22', 'Ruger 10/22', 'Ruger', /\b10\/22\b/],
  ['ruger-mark', 'Ruger Mark series & 22/45', 'Ruger', made(RUGER, /\bmark (i{1,3}|iv|[1-4])\b(?!.*(m-?77|number 1))|\b22\/45\b/i)],
  ['ruger-single-action', 'Ruger Blackhawk & Single-Six', 'Ruger', made(RUGER, /blackhawk|single[- ]six|vaquero|bisley|wrangler|old army/i)],
  ['ruger-revolver', 'Ruger GP100, SP101, LCR', 'Ruger', made(RUGER, /gp-?100|sp-?101|redhawk|\blcr\b/i)],
  ['ruger-pistol', 'Ruger LCP, LC9, SR9', 'Ruger', made(RUGER, /\blcp\b|\blc9s?\b|\bsr-?9c?\b|\bsr-?40c?\b|american (pistol|full size)|security-9/i)],
  ['sw-mp', 'S&W M&P', 'Smith & Wesson', made(SMITH, /\bM&P\b/i)],
  ['sw-revolver', 'S&W revolvers', 'Smith & Wesson', made(SMITH, /\b[jkln],? ?(&|and)? ?[jkln]?,? ?[jkln]?[- ]?frame|revolver|\bk-22\b|\b(17|27|28|29|57|58|581|586|629|681|686|696)\b,? ?.*(speed ?loader|moon)|moon ?clip/i)],
  ['sw-pistol', 'S&W 59 series, SW9, SD9', 'Smith & Wesson', made(SMITH, /\bsw(9|22|40|99|357|380)[a-z\d]*\b|\b(39|40|45|59)\d\d(tsw|dao)?\b|\b(469|669|10[0-9]6|69\d\d)\b|\bcs(9|40|45)[a-z]?\b|\bsd(9|40)ve\b/i)],
  ['beretta-92', 'Beretta 92 & 96', 'Beretta', /\b92f?s?\b.*(beretta|\bmags?\b)|beretta.*\b(92f?s?|96)\b|beretta 90 series/i],
  ['buck-mark', 'Browning Buck Mark', 'Browning', (t) => /buck ?mark/i.test(t) && !/logo|vinyl|decal|\bhat\b|\bcap\b/i.test(t)],
  ['marlin-lever', 'Marlin 336, 1894, 1895', 'Marlin', made(MARLIN, /\b(336|1894|1895|444|39a)[a-z]*\b|lever/i)],
  ['marlin-22', 'Marlin 60, 795, 25N', 'Marlin', made(MARLIN, /\b(60|60c|60ss|60sb|60ssk|60w|795|795ss|25m?nc?|88[0-3][a-z]*|81ts|83ts|15y[ns]|17vs?|70pss|7000)\b/i)],
  ['remington-870', 'Remington 870 & 1100', 'Remington', (t) => /\b870\b|\b11-?87\b/.test(t) || (REMINGTON.test(t) && /\b1100\b/.test(t))],
  ['remington-700', 'Remington 700', 'Remington', made(REMINGTON, /\b700\b/)],
  ['mossberg-500', 'Mossberg 500, 590, 835', 'Mossberg', made(MOSSBERG, /\b(500a?|535|590|835|88)\b/i)],
  ['mossberg-930', 'Mossberg 930 & 940', 'Mossberg', made(MOSSBERG, /\b9(30|35|40)\b(?!\/)/)],
  ['sig', 'Sig Sauer P-series', 'Sig Sauer', /\bsig\b.*\bp\d{3}|\bp365(xl)?\b/i],
  ['m-lok', 'M-LOK & Picatinny rails', 'Rifle rails', /m-?lok|picatinny/i],
  ['cva', 'CVA muzzleloaders', 'Muzzleloaders', /\bcva\b/i],
  ['traditions', 'Traditions muzzleloaders', 'Muzzleloaders', /\btraditions\b/i],
  ['knight', 'Knight muzzleloaders', 'Muzzleloaders', /^knight\b/i],
];

/** [id, label, group, test]. The text is the product name, without brand or part number. */
export const caliberFits = [
  ['22-lr', '.22 LR', 'Handgun', /\b22 ?lr\b|\b22 long\b|\b22 lr\b/i],
  ['25-acp', '.25 ACP', 'Handgun', /\b25 acp\b/i],
  ['32', '.32 ACP, H&R', 'Handgun', /\b32 (acp|h&r|s&w)\b/i],
  ['380', '.380 ACP', 'Handgun', /\b380( ?(acp|auto|cal))?\b/i],
  ['9mm', '9mm', 'Handgun', /\b9 ?mm\b(?! makarov)/i],
  ['9mm-makarov', '9mm Makarov', 'Handgun', /\b9 ?mm makarov/i],
  ['38-357', '.38 Special & .357 Mag', 'Handgun', /\b38\/\.?357\b|\b38 (special|spec|spl)\b|\b357 ?mag(num)?\b/i],
  ['357-sig', '.357 Sig', 'Handgun', /\b357 ?sig\b/i],
  ['40-10mm', '.40 S&W & 10mm', 'Handgun', /\b40 ?s ?& ?w\b|\b40sw\b|\b10 ?mm\b/i],
  ['41-mag', '.41 Mag', 'Handgun', /\b41 (rem(ington)? )?mag(num)?\b|\b41&/i],
  ['44', '.44 Mag & Special', 'Handgun', /\b44 (special|mag|rem|russian)/i],
  ['45-acp', '.45 ACP', 'Handgun', /\b45 ?a\.?c\.?p?\b|\b45 auto\b(?! rim)/i],
  ['45-colt', '.45 Colt', 'Handgun', /\b45 (long )?colt\b/i],
  ['454-460-500', '.454, .460, .480 & .500', 'Handgun', /\b454 casull\b|\b460 s&w\b|\b480 ruger\b|\b500 s&w\b/i],
  ['17', '.17', 'Rifle', /\b17 ?(rem|remington|hmr|hornet|cal(iber)?)\b/i],
  ['204', '.204 Ruger', 'Rifle', /\b204\b/i],
  ['22-hornet', '.22 Hornet', 'Rifle', /\b22 (k-)?hornet\b/i],
  ['22-250', '.22-250', 'Rifle', /\b22-250\b/],
  ['220-swift', '.220 Swift', 'Rifle', /\b220 swift\b/i],
  ['223', '.223 & 5.56', 'Rifle', /\b223\b(?! (wssm|winchester super))|\b5\.56/i],
  ['224-valkyrie', '.224 Valkyrie', 'Rifle', /\b224 valkyrie\b/i],
  ['243', '.243 Win', 'Rifle', /\b243\b(?! wssm)/i],
  ['25-06', '.25-06', 'Rifle', /\b25[-/]06\b/],
  ['6mm', '6mm', 'Rifle', /\b6 ?mm\b/i],
  ['65-creedmoor', '6.5 Creedmoor', 'Rifle', /\b6\.5 ?(mm )?creedmoor/i],
  ['65-other', '6.5 Grendel, PRC, Swede', 'Rifle', /\b6\.5( ?mm)? (grendel|prc|carcano)|\b6\.5 ?x ?\d\d/i],
  ['270', '.270 Win', 'Rifle', /\b270\b(?! (winchester short|wsm|caliber, 7mm))/i],
  ['7mm', '7mm Rem Mag', 'Rifle', /\b7 ?mm rem(ington)? mag/i],
  ['7mm-08', '7mm-08 & 7x57', 'Rifle', /\b7x57|\b7mm[-/ ]08\b/i],
  ['30-carbine', '.30 Carbine', 'Rifle', /\b30 carbine\b/i],
  ['300-blackout', '.300 Blackout', 'Rifle', /\b300 (aac|blackout)/i],
  ['300-savage', '.300 Savage', 'Rifle', /\b300 savage\b/i],
  ['30-30', '.30-30', 'Rifle', /\b30[-/]30\b/],
  ['308', '.308 Win', 'Rifle', /\b308\b(?! marlin)/i],
  ['30-06', '.30-06', 'Rifle', /\b30[-/. ]06\b/],
  ['300-win-mag', '.300 Win Mag', 'Rifle', /\b300 win(chester)? mag/i],
  ['300-weatherby', '.300 Weatherby', 'Rifle', /\b300 weatherby\b/i],
  ['303', '.303 British', 'Rifle', /\b303 brit/i],
  ['338', '.338 Lapua', 'Rifle', /\b338 lapua\b/i],
  ['35-rem', '.35 Remington', 'Rifle', /\b35 ?rem/i],
  ['444', '.444 Marlin', 'Rifle', /\b444 marlin\b/i],
  ['45-70', '.45-70', 'Rifle', /\b45-70\b/],
  ['450-bushmaster', '.450 Bushmaster', 'Rifle', /\b450 bushmaster\b/i],
  ['50-bmg', '.50 BMG', 'Rifle', /\b50 ?bmg\b/i],
  ['50-muzzleloader', '.50 cal muzzleloader', 'Shotgun & muzzleloader', /\b50 ?-? ?(\.58 )?cal(iber)?\b(?!.*(funnel|22 to 50))/i],
  ['12-ga', '12 gauge', 'Shotgun & muzzleloader', /\b12(?=( ?(&|-|\/|,) ?1[26])?( ?(&|-|\/|,) ?20)?( ?(&|-|\/|,) ?28)? ?-?(ga\b|gauge))|\b12 ga\b/i],
  ['16-ga', '16 gauge', 'Shotgun & muzzleloader', /\b16 ?(& 20 ?)?-?(ga\b|gauge)|\b16\/12 gauge/i],
  ['20-ga', '20 gauge', 'Shotgun & muzzleloader', /\b20(,? ?(&|-|\/)? ?28)?( & \.?410)? ?-?(ga\b|gauge)/i],
  ['28-410', '28 gauge & .410', 'Shotgun & muzzleloader', /\b28 (& \.?410 )?gauge|\b410\b/i],
];

/** The picks shown on the home page. Everything else is behind "All guns & calibers". */
export const featuredFits = ['1911', 'glock', 'ruger-10-22', 'sw-mp', '9mm', '45-acp', '38-357', '223', '308', '12-ga'];
