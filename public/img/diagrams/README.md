Pictures for the parts diagrams at the top of /for/1911/, /for/glock/ and /for/ruger-10-22/.

| File | Used for |
|---|---|
| `<gun>-parts-diagram-1300.webp`, `-2064` or `-2080` | Computers and tablets. The largest is the one search engines are pointed to. |
| `<gun>-parts-diagram-phone-828.webp`, `-1280` | Phones, a taller layout of the same parts |
| `<gun>-parts-diagram.jpg` | Links shared on Facebook, in messages and so on |

`data/diagrams/<gun>.json` belongs to the pictures: the size of each layout, and for every number
where its circle is and the outline of its part. The page puts clickable numbers on top of the
picture with it, so the pictures and this file are always made together. Don't edit either by hand.

What a number is, and which listings go under it, is in `config/diagrams.js`. That can change
without touching the pictures, as long as a number keeps meaning the same part.

## Where the drawings came from

Drawn for this store in December 2026 with a small Python program (`engine.py` and one file of
parts per gun). The 1911's parts are from the owner's own 1911 example. They aren't copied from a
manufacturer's or another store's drawing, carry no logos, and aren't to scale.

The program isn't in this repository. It's with the project's files, in `parts-diagrams/source/`,
with instructions for changing a drawing or adding a gun:

    python export.py <this repository> [m1911 | glock | r1022]

## Adding a gun

1. Draw its parts and lay them out twice, wide and tall, then run `export.py`.
2. Add the gun to `config/diagrams.js` under its id from `gunFits` in `config/shelves.js`.
3. Run `npm test` and look at `/admin/shelves/` in a build with real products: it lists the gun
   parts that didn't find a number.
