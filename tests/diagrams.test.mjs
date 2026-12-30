// The parts diagrams: every listing under the right number, what the size and model picks
// hide, and the page itself. The product names are real listing names from Sellbrite.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { diagrams } from '../config/diagrams.js';
import { californiaRule } from '../config/site.js';
import { gunFits } from '../config/shelves.js';
import { numbersFor, sizesIn, glockIn } from '../src/lib/diagrams.js';
import { goesWith, lineText, MODELS } from '../src/lib/diagram-rules.js';
import { normalizeProduct } from '../src/lib/catalog.js';
import { buildStore } from '../src/lib/store.js';
import { fitPage } from '../src/templates/shop.js';
import { productPage } from '../src/templates/pages.js';
import { layout } from '../src/templates/layout.js';

const art = (id) => JSON.parse(readFileSync(new URL(`../data/diagrams/${id}.json`, import.meta.url), 'utf8'));
const partsOf = (d) => d.groups.flatMap(([, parts]) => parts);

/** [numbers, part number, listing]. No numbers: it isn't on the drawing. */
const LISTINGS = {
  1911: [
    [[1], '26', 'Wilson Combat 1911 Firing Pin Return Spring, Extra Power'],
    [[2], 'R11', 'Wilson Combat 1911 Mainspring Cap Pin, Choose Finish (Blue)'],
    [[3], '29S', 'Wilson Combat Barrel Bushing 1911 Government, Stainless'],
    [[4], '142R3', 'Wilson Combat 1911 Barrel Link #3 .278" Stainless Steel'],
    [[4], '142', 'Wilson Combat 1911 Custom Barrel 5 Link Kit Stainless Steel'],
    [[5], 'R5S', 'Wilson Combat Factory Plus 1911 Barrel Link Pin Stainless Steel'],
    [[6], '1000301A', 'Kimber Recoil Spring Plug For Kimber 1911 5"'],
    [[7], '10G22', 'Wilson Combat 1911 Recoil Spring 5" Full Size, 22 lb'],
    [[7], '614', 'Wilson Combat 1911 Flat-Wire Recoil Spring Kit For .45 ACP 5" FullSize,17lb'],
    [[8], 'R8', 'Wilson Combat Factory Plus 1-Piece 1911 Recoil Spring Guide Rod 1911 Government'],
    [[8], '576S', 'Wilson Combat Bullet Proof 1-Piece 1911 Commander Recoil Spring Guide, Stainless'],
    [[9], '2G', 'Wilson Combat Shok-Buff Kit 1911 Government 45 ACP'],
    [[10], '455B', 'Wilson Combat Value Line Speed Hammer 1911 Blue'],
    [[11], 'R21S', 'Wilson Combat Factory Plus 1911 Hammer Pin, Stainless Steel'],
    [[12], 'SP53503L', 'Colt Hammer Strut 1911 Stainless Steel'],
    [[12, 13], 'Wilson Hammer Strut & Pin Bundle~Blued', 'Wilson Combat 1911 Hammer Strut And Hammer Strut Pin Blued-681B & R20'],
    [[13], 'R20', 'Wilson Combat Factory Plus 1911 Hammer Strut Pin Blued-Wilson Combat Part # R20'],
    [[14], '781SS-21', 'Wilson Combat Hammer Spring 1911 Full Size Stainless Reduced Power 21lb'],
    [[15], 'R16B', 'Wilson Combat 1911 Mainspring Cap Pin, Choose Finish (Blue)'],
    [[16], 'R16D', 'Wilson Combat 1911 Mainspring Cap Pin, Choose Finish (Blue)'],
    [[17], 'R17S', 'Wilson Combat Factory Plus 1911 Mainspring Housing Pin, Stainless Steel'],
    [[17], 'R17', 'Wilson Combat Factory Plus 1911 Mainspring Housing Pin, Blue'],
    [[18], 'R16C', 'Wilson Combat 1911 Mainspring Housing Pin Retainer, Blue'],
    [[19], '314C', 'Wilson Combat Value Line, Sear 1911'],
    [[20], 'R32', 'Wilson Combat Factory Plus 1911 Sear Pin, Blued'],
    [[21], '573', 'Wilson Combat 1911 Disconnector Bullet Proof'],
    [[22], '417', 'Wilson Combat Bullet Proof 1911 Sear Spring'],
    [[23], '190B', 'Wilson Combat 1911 Ultralight Skeletonized Match Trigger Standard Pad Black'],
    [[24], 'R36S', 'Wilson Combat Factory Plus 1911 Ejector Pin, Stainless Steel'],
    [[25], 'R33AS', 'Wilson Combat Factory Plus 1911 Plunger Tube Assembly Stainless Steel'],
    [[26], 'R33PS', 'Wilson Combat 1911 Plunger Tube Spring'],
    [[27], '275080000', '1911 Slide Stop 45 ACP Blued, Smith And Wesson Factory Part'],
    [[28], 'SP94729N', 'Colt Wraparound Rubber Grips for 1911 Government & Commander'],
    [[29], '313B', 'Wilson Combat 1911 Grip Screws Hex Head Blue'],
    [[30], 'R37', 'Wilson Combat 1911 Grip Screw Bushing, Blued'],
    [[30], 'R37S', 'Wilson Combat 1911 Grip Screw Bushing, Stainless Steel'],
    [[31], '100B', 'Wilson Combat Checkered Frontstrap 1911 Government, Commander, Blue'],
    [[32], 'R15', 'Wilson Combat 1911 Magazine Release~Choose Finish Below (Blue~R15)'],
    [[33], '275180000', '1911 Magazine Release Spring Smith & Wesson-Part #275180000'],
    [[34], 'R15BS', 'Wilson Combat Factory Plus 1911 Magazine Release Lock, Stainless Steel'],
    [[35], '500-9', 'Wilson Combat 1911 Elite Tactical Magazine 9mm, 10 Rd, ETM Base Pad'],
    [[35], '47DE', 'Wilson Combat 1911 Fullsize 45 ACP, 8 Rd Magazine, Extended Base Pad'],
    [[36], '47BN', 'Wilson Combat Base Pad 1911 Magazine Standard .350" Polymer Black, 3 Pack'],
    [[37], '1000997A', 'Kimber Takedown Tools 1911 Kimber Compact, Pro & Ultra Models 5-Pack'],
    [[37], '1000112A', 'Kimber Bushing Wrench 1911'],
    [[37], 'WIL22', 'Wilson Combat Barrel Bushing Wrench For 1911 Government, Commander Steel Blue'],
    [[37], '316G', 'Wilson Combat Complete Spring Set For 1911 Full Size, Government'],
    [[37], '402', 'Wilson Combat Beavertail Grip Safety Fitting Jig 1911'],
    [[], 'SP56764', 'Colt 1911 Firing Pin Safety Plunger Spring, Gold Cup Series 80 Carbon Steel'],
    [[], 'SP546792', 'Colt 1911 Mainspring Housing Flat, Grooved, 1911 Government, Commander'],
  ],
  glock: [
    [[1], 'SP07079', 'Glock Front Sight With Screw For All Glocks, Steel Black~SP07079 & SP05946'],
    [[1, 3], 'SP04197 & SP07079', 'Glock Rear Sight Steel W/White Outline 6.5mm & Steel Front Sight W/Screw'],
    [[1, 3], '39929', 'Glock OEM Night Sight Set, Rear 6.9mm Fits All Models Except G42 & G43'],
    [[2], 'SP05946-2 PACK BUNDLE', 'Glock Front Sight Screw Steel, 2-Pack'],
    [[3], 'SP04204', 'Glock Rear Sight Steel W/White Outline, 6.9mm'],
    [[3], 'SP05977', 'Glock Adjustable Rear Sight W/White Outline & Mini Screwdriver'],
    [[4], 'SP01148', 'Glock Firing Pin Channel Liner Glock 17,19,20,21,22,23,24,25,26,27,28...SP01148'],
    [[5], 'SP00070', 'Glock Firing Pin Spring Cups Glock 17,19,20,21,22,23,24,25,26,27,28,29...SP00070'],
    [[5], 'GHO-MSC', 'Ghost Inc Maritime Spring Cups, For Glocks Gen 1-4'],
    [[6], 'SP00063S', 'Glock Firing Pin Spring Glock 17,19,20,21,22,23,24,25,26,27,28,29,30... SP00063S'],
    [[6], '887', 'Wilson Combat Striker Spring For All Glocks Reduced Power, 4.5 lb'],
    [[7], 'SP00056', 'Glock Firing Pin Spacer Sleeve Glock 17,19,20,21,22,23,24,25,26,27,28...SP00056'],
    [[8], 'SP00133', 'Glock Slide Cover Plate Glock 17,19,20,21,22,23,24,25,26,27,28,29,30,31..SP00133'],
    [[9], 'SP00077', 'Glock Firing Pin Safety w/Spring, Glock 17,19,20,22,23,24,26,27,29,31,32,33,34..'],
    [[9], 'SP33782', 'Glock Firing Pin Safety w/Spring For Glock 17, 19 & 26, 9mm Gen 5 Only'],
    [[10], 'SP01902', 'Glock Extractor With LCI For Glock 21, 21SF, 30'],
    [[11], 'SP00112', 'Glock Extractor Depressor Plunger Glock 17, 19, 22, 23, 24, 25, 26, 27...SP00112'],
    [[11], 'SP33378', 'Glock Factory Extractor Depressor Plunger Assembly For Glock 43, 9MM'],
    [[12], '33522S', 'Glock Extractor Depressor Plunger Spring For 17, 19, 20, 21, 22, 23, 24...33522S'],
    [[13], 'SP02714', 'Glock Spring Loaded Bearing WITH LCI For Glock 17, 19, 26, 34'],
    [[14], 'SP05586', 'Glock Guide Rod & Recoil Spring Assembly Glock 20, 21 &21SF'],
    [[14], '2BGL', 'Wilson Combat, Shok-Buff Recoil Buffer for Glock 17/17L/18/19/20/21/22/23...2BGL'],
    [[15], 'SP07496', 'Glock Extended Slide Stop Release W/Spring, 3-Pin Glock 17, 19, 22, 23...SP07496'],
    [[16], 'SP00301S', 'Glock Slide Lock Glock 17,19,20,21,22,23,24,25,26,27,28,29,30,31,32,...'],
    [[17], 'SP05837', 'Glock Slide Lock Spring Glock 26, 27, 29, 29SF, 30, 30SF, 33, 36, 39'],
    [[18], 'SP04368S', 'Glock Locking Block Pin For Glock 17,19,20,21,22,23,24,25,26,27,28,29...SP04368S'],
    [[19], 'SP00420', 'Glock Trigger Pin For All Glocks Gen 1-4 Except 36, 42, 43'],
    [[20], 'SP04497', 'Glock Trigger W/Trigger Bar For Gen 4 19, 23'],
    [[21], '30275', 'Glock Trigger Housing with Ejector, Glock Generation 4, 9mm'],
    [[22], 'SP00343S', 'Glock Connector 5.5 Pound Trigger Pull, All Models Except 42 & 43'],
    [[23], 'SP07412', 'Glock Trigger Spring NY2 Glock 17,19,20,21,22,23,24,25,26,27...SP07412'],
    [[23], '888', 'Wilson Combat Trigger Return Spring For Glock, Extra Power'],
    [[24], 'SP00427', 'Glock Trigger Housing Pin For Glock 17,19,20,21,22,23,24,25,26,27,28...SP00427'],
    [[24], '938', 'Wilson Combat Extra Long Steel Back Strap Pin For Glock Gen 4 and Gen 5'],
    [[25], 'GEN 4 G19/23/32-SP30820', 'Glock Beavertail Backstrap Kit For Gen 4 Glock 19, 23, 32, Black Polymer'],
    [[25], 'Glock 29,30 Backstrap', 'Glock OEM Bvrtl Back Strap for G29/30 Stock Accessories'],
    [[26], '18601', 'Hogue Handall Beavertail Rubber Grip Sleeve For Glock 26 & 27, OD Green'],
    [[27], 'PG-FI48', 'Pearce Grip Frame Insert For Glock 48, 43X'],
    [[28], 'SP08794', 'Glock Gen 4 Extended Magazine Release Reversible, Black Polymer'],
    [[29], 'SP39543/SP00280S', 'Glock Magazine Release Spring Glock 17,19,20,21,22,23,24,25,26~SP39543/SP00280'],
    [[30], 'MF30010', 'GLOCK 30 45 ACP 10 Round Magazine Black'],
    [[30], 'MF43006', 'Glock 43, 9mm 6 Round Black'],
    [[31], 'SP05233', 'Glock Magazine Follower 9MM, Fits Glock 17/19 Magazines, Gen 5, Orange'],
    [[31], 'SP02183', 'Glock Mag Follower 9mm G17, G19, G34 Includes Gen 4, 10rd Only Stamped 2183-2'],
    [[32], 'SP01294', 'Glock Magazine Floor Plate, Orange For 9MM, .40 & .357'],
    [[32], 'SP02681', 'Glock Magazine Base Pad For Glock 20, 21, 21SF, 29, 45ACP & 10MM, Orange'],
    [[33], 'PG-26XL', 'Pearce Grips PG-26XL GLOCK Model 26/27/33/39 Grip Extension'],
    [[33], 'PG-26', 'Pearce Grips Extension, Fits Glock 26/27, Black'],
    [[34], 'GT03374', 'Glock Disassembly Tool'],
    [[34], 'ST06635', 'Glock Mini Sight Screwdriver For Glock Adjustable Rear Sight OEM Factory Tool'],
    [[34], 'SP05865', 'Glock Slide Cover Test Plate Half Height For Armorers Inspection Orange'],
    [[], 'ML04832', 'Glock Magazine Speed Loader, 9mm, 40 S&W, 357 Sig'],
    [[], '33324', 'Glock Dummy Training Rounds 50 Pack, Choose Desired Cartridge~NEW (9mm)'],
    [[], 'AA11001', 'Glock Perfection T-Shirt Black, Large'],
    [[], 'MP17076', 'Glock Magazine Pouch Glock 17,19,22,23,26,27,31,32,33,34,35'],
  ],
  'ruger-10-22': [
    [[1], 'B27501', 'Ruger 10/22 Front Sight'],
    [[1, 2], '90340', 'Ruger 10/22 Fiber Optic Sight Set Black Red Front/Green Rear'],
    [[2], 'B-76', 'Ruger 10/22 Standard Rear Sight'],
    [[3], '90329', 'Ruger 10/22 1-Piece Tip-Off Weaver-Style Scope Base, Matte Black'],
    [[4], 'B-89', 'Ruger Scope Base Adapter Screws (Set Of 4) For Ruger 10/22 Rifle, OEM Part'],
    [[5], 'C-83', 'Ruger Receiver Filler Screws For 10/22 Rifle, Mark III & Mark IV Pistol-Set of 4'],
    [[6], 'B00068', 'Ruger Barrel Band Assembly For Ruger 10/22, Black Polymer W/Screw & Nut'],
    [[7], 'B-69', 'Ruger Barrel Band Screw For Ruger 10/22-Part # B-69'],
    [[8], 'B-06602', 'Ruger 10/22 Barrel Retainer V-Block For 10/22, 10/22 Magnum'],
    [[9], 'B-67', 'Ruger 10/22 Barrel Retainer Screw'],
    [[9], 'M0-ZZ7E-7MQM', 'Ruger 10/22 Pair V-Block Steel Cap Screws (Blued Steel)'],
    [[10], 'B-5', 'Ruger Receiver Cross Pin For Ruger 10/22-Part # B-5'],
    [[11], 'B-48A', 'Ruger 10/22 Bolt Handle and Recoil Spring Assembly Blue'],
    [[12], 'B-46', 'Ruger Bolt Stop Pin For Ruger 10/22'],
    [[13], 'B-11', 'Ruger 10/22 Firing Pin, Steel'],
    [[14], 'A20000', 'Ruger Firing Pin Rebound Spring For Ruger 10/22'],
    [[15], 'B-13', 'Ruger Firing Pin Stop Pin For Ruger 10/22, 10/22 Magnum'],
    [[16, 17, 18], 'B-14, B-15, B-16 Bundle', 'Ruger 10/22 Extractor, Extractor Spring And Plunger-Extractor Assembly'],
    [[19], 'B00002', 'Ruger 10/22 Trigger Guard Housing For 10/22 & 10/22 Charger, OEM Part'],
    [[20], 'B-18A', 'Ruger Hammer Strut Assembly For Ruger 10/22'],
    [[21], 'B-24', 'Ruger 10/22 Sear Spring For 10/22, 10/22 Magnum'],
    [[22, 23], 'B39 & B40 Bundle', 'Ruger 10/22 Trigger Plunger And Trigger Spring~B39 & B40'],
    [[24], 'B-53', 'Ruger 10/22 Safety Detent Plunger For 10/22, 10/22 Magnum'],
    [[25], 'B-54', 'Ruger 10/22 Safety Detent Plunger Spring For 10/22, 10/22 Magnum'],
    [[26], 'B8', 'Ruger Ejector for Ruger 10/22-Ruger Part # B8'],
    [[27], 'B-35', 'Ruger 10/22 Ejector Pin, Magazine Latch Pivot Ruger 10/22, 10/22 Magnum'],
    [[28], 'B-36', 'Ruger 10/22 Magazine Latch Plunger For 10/22, 10/22 Magnum'],
    [[28, 29], 'B-36 & B-37 Bundle', 'Ruger 10/22 Magazine Latch Plunger & Spring For 10/22, 10/22 Magnum~B-36 & B-37'],
    [[29], 'B-37', 'Ruger Magazine Latch Plunger Spring Ruger 10/22 & 10/22 Magnum-Ruger # B-37'],
    [[30], '90598', 'Ruger 10/22 Extended Magazine Release, Also For The 22 Charger'],
    [[31], 'B-42/718604', 'Ruger Bolt Lock Spring For Ruger 10/22 & 10/22 Magnum~Factory Original Part'],
    [[32], 'MAG808-FDE', 'Magpul X-22 Backpacker Stock for Ruger 10/22 Takedown, Flat Dark Earth'],
    [[33], 'C-63', 'Ruger 10/22 Black Polymer Buttplate For Ruger 10/22, 10/22 Magnum-Ruger # C-63'],
    [[34], 'B-64', 'Ruger Buttplate Screw For Ruger 10/22-Part #B-64'],
    [[35], 'D-80', 'Ruger 10/22 & 77/22 Pistol Grip Cap'],
    [[36], 'D-82/519161', 'Ruger 10/22 International Pistol Grip Cap Medallion'],
    [[37], 'B00024', 'Ruger 10/22 Takedown Screw Hex Head-Ruger Part # B00024'],
    [[37], '4H-2WTL-ZIBD', 'Volquartsen Hex Head Action Screw for Ruger 10/22'],
    [[38], 'B-51', 'Ruger Escutcheon Ruger 10/22, 10/22 Magnum'],
    [[39], '90403', 'Ruger 10/22 Magazine Dust Cover 3 Pack'],
    [[], 'ENL710', 'E&L Manufacturing, Ruger 10/22 Dual Magazine Holder'],
    [[], '27222', 'Ruger 10/22 Rifle Buttstock Pouch'],
  ],
};

test('a diagram has every number once, in the config, the picture and both layouts', () => {
  for (const [id, d] of Object.entries(diagrams)) {
    assert.ok(gunFits.some(([gun]) => gun === id), `"${id}" isn't a gun in config/shelves.js`);
    const numbers = partsOf(d).map((x) => x.n);
    assert.deepEqual(numbers, numbers.map((_, i) => i + 1), `${id}: the numbers have to go 1, 2, 3...`);
    const { wide, tall, share } = art(id);
    for (const v of [wide, tall]) {
      assert.deepEqual(Object.keys(v.calls).map(Number), numbers, `${id}: a number is missing from the drawing`);
      for (const n of numbers) assert.ok(v.shapes[n], `${id}: number ${n} has no outline`);
      for (const [x, y] of Object.values(v.calls)) assert.ok(x > v.r && x < v.w - v.r && y > v.r && y < v.h - v.r, `${id}: a number runs off the drawing`);
      for (const [file, w, h] of v.files) {
        assert.ok(existsSync(new URL(`../public/img/diagrams/${file}`, import.meta.url)), `no picture ${file}`);
        assert.ok(Math.abs(w / h - v.w / v.h) < 0.005, `${file} has another shape than its numbers`);
      }
    }
    assert.ok(existsSync(new URL(`../public/img/diagrams/${share}`, import.meta.url)), `no picture ${share}`);
  }
});

test('every listing goes under the number of the part it is', () => {
  for (const [id, rows] of Object.entries(LISTINGS)) {
    for (const [numbers, sku, listingName] of rows) assert.deepEqual(numbersFor(diagrams[id], { sku, listingName }), numbers, listingName);
    const seen = new Set(rows.flatMap(([n]) => n));
    for (const { n, name } of partsOf(diagrams[id])) assert.ok(seen.has(n), `${id}: nothing tests ${n}, ${name}`);
  }
});

test('a part number in the config goes before the name', () => {
  // Three Wilson parts share this name in Sellbrite.
  const listingName = 'Wilson Combat 1911 Mainspring Cap Pin, Choose Finish (Blue)';
  assert.deepEqual(['R11', 'R16B', 'R16D'].map((sku) => numbersFor(diagrams[1911], { sku, listingName })), [[2], [15], [16]]);
});

test('1911 sizes come from the name', () => {
  assert.deepEqual(sizesIn('Wilson Combat 1911 Recoil Spring, 5" Full-Size, 17 LB'), ['g']);
  assert.deepEqual(sizesIn('Wilson Combat 1911 Recoil Spring 4.25" Commander Chrome Silicon, 18lb'), ['c']);
  assert.deepEqual(sizesIn('Wilson Combat Barrel Bushing Wrench Tool 1911 Government, Commander, Officer'), ['g', 'c', 'o']);
  assert.deepEqual(sizesIn('Wilson Combat 1911 Sear Pin'), []);
  // A Commander takes full size grips, but not a full size recoil spring.
  assert.deepEqual(sizesIn('Wilson Combat Grips 1911 Full Size Cocobolo Starburst Pattern Flat Bottom', true), ['g', 'c']);
  assert.deepEqual(sizesIn('Wilson Combat 1911 Hammer Spring Compact/Officer, Reduced Power 18 lb', true), ['o']);
});

test('Glock models and generations come from the name, and other numbers do not', () => {
  const read = (name) => {
    const f = glockIn(name);
    return [f.all ? 'all' : '', ...f.models, f.open ? '...' : '', f.except.length ? `not ${f.except}` : '', ...f.calibers, f.gens.length ? `gen ${f.gens}${f.more ? '+' : ''}` : ''].filter(Boolean).join(' ');
  };
  for (const [name, wanted] of [
    ['Glock Guide Rod & Recoil Spring Assembly Glock 17, 34 Gen 4', '17 34 gen 4'],
    ['Glock Trigger W/Trigger Bar Gen 4-17, 22, 31, 34, 35, 37 Smooth Trigger', '17 22 31 34 35 37 gen 4'],
    ['Glock Trigger W/Trigger Bar For Gen 4 19, 23', '19 23 gen 4'],
    ['Glock Trigger Pin Ambidextrous For G17, G19 & G44-Gen 5', '17 19 44 gen 5'],
    ['Glock Slide Cover Plate Gen 5 G17, G19, G19X, G26, G34 MOS', '17 19 19X 26 34 gen 5'],
    ['Glock Mag Follower For New Style Gen 3-4 Glock 17, 19, 26, 34 9mm Luger', '17 19 26 34 gen 3,4'],
    ['Wilson Combat Extra Long Steel Back Strap Pin For Glock Gen 1, 2 & 3', 'gen 1,2,3'],
    ['Glock Trigger Pin For All Glocks Gen 1-4 Except 36, 42, 43', 'all not 36,42,43 gen 1,2,3,4'],
    ['Glock OEM Night Sight Set, Rear 6.9mm Fits All Models Except G42 & G43', 'all not 42,43'],
    ['Glock Mag Follower 9mm G17, G19, G34 Includes Gen 4, 10rd Only Stamped 2183-2', '17 19 34 gen 4+'],
    // Calibers, sizes, weights and part numbers aren't models.
    ['Glock Trigger Housing With Ejector For Glock 40 S&W Generation 4', '.40 gen 4'],
    ['Glock Trigger Housing with Ejector, Glock Generation 4, 9mm', '9mm gen 4'],
    ['Glock Extended Magazine Release Mag Catch For Gen 1-3, 9mm/40SW/357SIG', '9mm .40 .357 gen 1,2,3'],
    ['GLOCK 30 45 ACP 10 Round Magazine Black', '30'],
    ['GLOCK 23, 40 SW 10 Round Magazine Black', '23'],
    ['GLOCK 44, G44 22 LR (Long Rifle) 10 Round Factory Magazine Black', '44'],
    ['Glock Extractor Depressor Plunger For Glock 20, 21, 29, 30, 36-10MM 45AC', '20 21 29 30 36'],
    ['Glock Slide Stop Lever For 3 Pin Glock 17,19,22,23,26,27,31,32,33,34,35', '17 19 22 23 26 27 31 32 33 34 35'],
    ['Glock Magazine Release Glock 20, 21, 29, 30-Glock Part #1035', '20 21 29 30'],
    ['Glock Rear Sight Steel W/White Outline, 6.9mm', ''],
    ['Wilson Combat Trigger Return Spring For Glock, Extra Power', ''],
    // Lists cut short by eBay's 80 letters.
    ['Glock Extractor Depressor Plunger Glock 17, 19, 22, 23, 24, 25, 26, 27...SP00112', '17 19 22 23 24 25 26 27 ...'],
    ['Glock Magazine Release Spring Glock 17,19,20,21,22,23,24,25,26~SP39543/SP00280', '17 19 20 21 22 23 24 25 26 ...'],
  ]) assert.equal(read(name), wanted, name);
});

test('the picks only hide what a name rules out', () => {
  const glock = (name, model, gen = '') => goesWith(glockIn(name), { model, gen });
  const rod = 'Glock Guide Rod & Recoil Spring Assembly Glock 17, 22, 24, 31, 34, 35, 37';
  assert.equal(glock(rod, '17'), 'yes');
  assert.equal(glock(rod, '17', '4'), 'generation');
  assert.equal(glock(rod, '19'), 'no');
  assert.equal(glock('Glock Guide Rod & Recoil Spring Assembly Glock 19 Gen 4', '19', '4'), 'yes');
  assert.equal(glock('Glock Guide Rod & Recoil Spring Assembly Glock 19 Gen 4', '19', '3'), 'no');
  assert.equal(glock('Glock Guide Rod & Recoil Spring Assembly Glock 19 Gen 4', '19X'), 'model'); // a variation of a named model
  // Cut short after 27, so a 34 could still be on it. A 21 would have been in front.
  const plunger = 'Glock Extractor Depressor Plunger Glock 17, 19, 22, 23, 24, 25, 26, 27...SP00112';
  assert.deepEqual(['22', '34', '21'].map((m) => glock(plunger, m)), ['yes', 'model', 'no']);
  assert.deepEqual(['17', '43', '48'].map((m) => glock('Glock Connector 5.5 Pound Trigger Pull, All Models Except 42 & 43', m)), ['yes', 'no', 'model']);
  assert.equal(glock('Glock Front Night Sight W/Screw For All Glocks, Steel Night Sight', '20', '3'), 'yes');
  assert.deepEqual(['19', '22'].map((m) => glock('Glock Trigger Housing with Ejector, Glock Generation 4, 9mm', m, '4')), ['model', 'no']);
  assert.equal(glock('Wilson Combat Trigger Return Spring For Glock, Extra Power', '19', '4'), 'both');
  assert.equal(glock(rod, ''), 'yes');
  assert.equal(goesWith({ size: ['g'] }, { size: 'c' }), 'no');
  assert.equal(goesWith({ size: [] }, { size: 'c' }), 'yes');
  assert.equal(goesWith({}, { size: 'c' }), 'yes');
  assert.ok([...MODELS.keys()].includes('43X'));
});

test('a closed line says what is in stock and where the price starts', () => {
  assert.deepEqual(lineText([], 0), { price: '', stock: 'No match' });
  assert.deepEqual(lineText([], 2), { price: '', stock: 'Out of stock' });
  assert.deepEqual(lineText([1049], 3), { price: '$10.49', stock: 'In stock' });
  assert.deepEqual(lineText([919, 919], 2), { price: '$9.19', stock: '2 choices' });
  assert.deepEqual(lineText([1999, 1339, 1479], 4), { price: 'from $13.39', stock: '3 choices' });
});

const shop = (rows) => {
  const products = rows.map(([sku, name, brand, available, price]) => normalizeProduct({ sku, name, brand, price, available }, { californiaRule }));
  return { products, store: buildStore(products), get: (sku) => products.find((p) => p.sku === sku) };
};
const rows = [
  ['R19', 'Wilson Combat Factory Plus 1911 Hammer Strut Blue', 'Wilson Combat', 7, '13.39'],
  ['B-S', 'Wilson Combat 1911 Hammer Strut & Hammer Strut Pin Stainless Steel~681S & R20S', 'Wilson Combat', 12, '19.99'],
  ['SP53503L', 'Colt Hammer Strut 1911 Stainless Steel', 'Colt', 0, '10.35'],
  ['R33AS', 'Wilson Combat Factory Plus 1911 Plunger Tube Assembly Stainless Steel', 'Wilson Combat', 0, '11.95'],
  ['NEW-1', 'Wilson Combat 1911 Slide Racker Stainless', 'Wilson Combat', 2, '49.99'],
  ['H-1', "Hoppe's Gun Grease 1 3/4 oz Tube", "Hoppe's", 9, '5.99'],
];
const line = (html, n) => html.match(new RegExp(`<details class="dg-part[^>]*id="part-${n}"[\\s\\S]*?</details>`))[0];

test("a gun's page shows its diagram, with every part number to buy under its number", () => {
  const { store } = shop(rows);
  const html = fitPage({ nav: [], store, fit: store.fits.find((f) => f.id === '1911') });
  assert.match(html, /<title>1911 Parts Diagram &amp; Parts for Sale \| All Season Sportsman<\/title>/);
  assert.match(html, /<h1>1911 parts diagram/);
  for (const { n } of partsOf(diagrams[1911])) {
    assert.equal(html.split(`href="#part-${n}"`).length - 1, 2, `number ${n} is on both drawings`);
    assert.equal(html.split(`id="part-${n}"`).length - 1, 1, `number ${n} is in the list`);
  }
  const strut = line(html, 12);
  assert.match(strut, /from \$13\.39<\/b><small data-dg-stock>2 choices/);
  // Lowest price first, what's out of stock last and without a button.
  assert.deepEqual([...strut.matchAll(/data-stock-sku="([^"]+)"/g)].map((m) => m[1]), ['R19', 'B-S', 'SP53503L']);
  assert.deepEqual([...strut.matchAll(/data-add="([^"]+)"/g)].map((m) => m[1]), ['R19', 'B-S']);
  assert.match(line(html, 13), /data-add="B-S"/); // the set is under the pin too
  assert.match(html, /data-n="25" class="out"/);
  assert.match(html, /data-n="12" tabindex/);
  // What has no number is still on the page, once.
  assert.equal(html.split('data-add="NEW-1"').length - 1, 1);
  assert.ok(html.indexOf('data-add="NEW-1"') > html.indexOf('id="part-37"'));
});

test("an item's page points to its spot on the drawing", () => {
  const { store, get } = shop(rows);
  const page = (sku) => productPage({ nav: store.sections, p: get(sku), related: [] });
  assert.match(page('R19'), /<a class="spot" href="\/for\/1911\/#part-12">/);
  assert.match(page('B-S'), /<a class="spot" href="\/for\/1911\/#part-12">/); // its main number
  assert.doesNotMatch(page('NEW-1'), /class="spot"/);
  assert.doesNotMatch(page('H-1'), /class="spot"/);
});

test('guns without a diagram keep their page, and no pick needs a script to read the list', () => {
  const { store } = shop([['X1', 'Ruger GP100 Front Sight', 'Ruger', 2, '9.99'], ['B-14', 'Ruger 10/22 Extractor', 'Ruger', 11, '10.49']]);
  const html = (id) => fitPage({ nav: [], store, fit: store.fits.find((f) => f.id === id) });
  assert.doesNotMatch(html('ruger-revolver'), /data-diagram/);
  assert.match(html('ruger-revolver'), /<h1>Ruger GP100, SP101, LCR parts and gear/);
  assert.match(html('ruger-10-22'), /data-diagram/);
  assert.doesNotMatch(html('ruger-10-22'), /<select/); // the parts fit every 10/22
});

test('a page can share its own picture', () => {
  const html = layout({ title: 'x', description: 'y', path: '/', body: '', ogImage: { url: 'https://x/a.jpg', width: 1200, height: 900, alt: 'z' } });
  assert.match(html, /og:image" content="https:\/\/x\/a\.jpg"/);
  assert.match(html, /og:image:height" content="900"/);
});
