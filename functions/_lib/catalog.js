// The checkout trusts only this file for prices and stock: /data/catalog.json, made by the build.
export async function loadCatalog(context) {
  const url = new URL('/data/catalog.json', context.request.url);
  const res = await context.env.ASSETS.fetch(url);
  if (!res.ok) throw new Error('catalog.json missing');
  return res.json();
}
