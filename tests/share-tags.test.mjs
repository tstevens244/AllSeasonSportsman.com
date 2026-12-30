import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { shareTags } from '../src/templates/layout.js';
import { site, shareImage } from '../config/site.js';

const tag = (html, key) => html.match(new RegExp(`(?:property|name)="${key}" content="([^"]*)"`))?.[1];
const page = { title: `Gun Parts | ${site.name}`, description: 'Shop gun parts.', path: '/c/gun-parts/' };
const graphic = shareImage.origin + shareImage.path;

test('links to non-product pages share the store graphic, with its size', () => {
  const html = shareTags(page);
  assert.equal(tag(html, 'og:image'), graphic);
  assert.equal(tag(html, 'og:image:width'), '1200');
  assert.equal(tag(html, 'og:image:height'), '630');
  assert.ok(existsSync(new URL(`../public${shareImage.path}`, import.meta.url)), 'the graphic file is in public/');
});

test('product links share the product photo, not the store graphic', () => {
  const photo = 'https://images.sellbrite.com/production/1/ABC/photo.jpg';
  const html = shareTags({ ...page, title: `Recoil Spring | ${site.name}`, ogType: 'product', ogImage: photo });
  assert.equal(tag(html, 'og:image'), photo);
  assert.equal(tag(html, 'og:image:width'), undefined);
  assert.equal(tag(html, 'og:type'), 'product');
});

test('a product with no photo falls back to the store graphic', () => {
  assert.equal(tag(shareTags({ ...page, ogType: 'product', ogImage: undefined }), 'og:image'), graphic);
});

test('share titles leave out the store name and are never cut short', () => {
  const name = 'Smith & Wesson Backstrap Grip For M&P M2.0, Choose Size Below (4 Piece Set, All Sizes)';
  assert.equal(tag(shareTags({ ...page, title: `${name} | ${site.name}` }), 'og:title'), name.replace(/&/g, '&amp;'));
  assert.equal(tag(shareTags({ ...page, title: `${site.name} | Gun Parts` }), 'og:title'), 'Gun Parts');
});
