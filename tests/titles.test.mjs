import { test } from 'node:test';
import assert from 'node:assert/strict';
import { itemTitle, searchNumber } from '../src/lib/titles.js';
import { layout } from '../src/templates/layout.js';
import { site } from '../config/site.js';

const title = (name, sku, brand, modelNumber = '') => itemTitle({ name, sku, brand, modelNumber });

test('the part number goes right after the brand', () => {
  assert.equal(title('Ruger 10/22 Sear Spring For 10/22, 10/22 Magnum', 'B-24', 'Ruger'), 'Ruger B-24 Sear Spring for 10/22, 10/22 Magnum');
  assert.equal(title('Lee Pacesetter 3-Die Set, 30-06 Springfield', '90508', 'Lee Precision'), 'Lee 90508 Pacesetter 3-Die Set, 30-06 Springfield');
  assert.equal(title('LEE PRECISION Case Trimmer Cutter, Ball Grip', '90275', 'Lee Precision'), 'Lee Precision 90275 Case Trimmer Cutter, Ball Grip');
  assert.equal(title('Thompson Center Musket Nipple', '54167252', 'Thompson/Center'), 'Thompson Center 54167252 Musket Nipple');
  assert.equal(title('Thompson Center Ramrod Accessory Kit', '31007298', 'Thompson'), 'Thompson Center 31007298 Ramrod Accessory Kit');
});

test('with no brand the part number goes last', () => {
  assert.equal(title('Lee Heavy Duty Guided Decapping Pin, 22 Caliber', '91576', ''), 'Lee Heavy Duty Guided Decapping Pin, 22 Caliber #91576');
});

test('a part number is never given twice', () => {
  assert.equal(title('HKS Speedloader 2-Pack, 587-A, 7 Shot', '587-A_2 PACK', 'HKS'), 'HKS Speedloader 2-Pack, 587-A, 7 Shot');
  assert.equal(title('Ruger Plunger & Spring, B-36 & B-37', 'B-36 & B-37 Bundle', 'Ruger', 'B-36 & B-37'), 'Ruger Plunger & Spring, B-36 & B-37');
  assert.equal(title('Glock Rear Sight, 6.5mm (SP1)', 'SP1', 'Glock'), 'Glock SP1 Rear Sight, 6.5mm');
});

test('only real part numbers are used', () => {
  const n = (sku, modelNumber = '', brand = '') => searchNumber({ sku, modelNumber, brand });
  assert.equal(n('Firing Pin Stop'), '');
  assert.equal(n('NV-2URA-SE3G'), '');
  assert.equal(n('4H-2WTL-ZIBD', 'VC10TD'), 'VC10TD');
  assert.equal(n('kZvYROEj27ZDQZ9r'), '');
  assert.equal(n('14706~3-PACK'), '14706');
  assert.equal(n('C-83-Stainless'), 'C-83');
  assert.equal(n('36-A/3-Pack'), '36-A');
  assert.equal(n('6.5mm-SP00182'), 'SP00182');
  assert.equal(n('Lee-90497', '904975', 'Lee Precision'), '90497');
  assert.equal(n('510ODG', 'MAG510-ODG'), 'MAG510-ODG');
  assert.equal(n('90292', 'LP90292'), '90292');
  assert.equal(n('PG-FI30S'), 'PG-FI30S');
});

test('a long title drops the store name and is never cut short', () => {
  const pageTitle = (t) => layout({ title: `${t} | ${site.name}`, description: 'x', path: '/', body: '' }).match(/<title>([^<]*)/)[1];
  assert.equal(pageTitle('Ruger B-24 Sear Spring'), `Ruger B-24 Sear Spring | ${site.name}`);
  const long = 'Smith and Wesson 203470000 Magazine Floorplate for S and W 4003TSW, 4006TSW, 4043TSW, 5903TSW';
  assert.equal(pageTitle(long), long);
});
