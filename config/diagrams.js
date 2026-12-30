// The parts diagrams: what each number on a drawing is, and which listings belong under it.
//
// A diagram shows at the top of the gun's own page (/for/1911/). The gun ids are the ones in
// gunFits, in config/shelves.js. The pictures are in public/img/diagrams/, the place of every
// number is in data/diagrams/ (public/img/diagrams/README.md says how both are made).
//
// Listings find their number by their name in Sellbrite, so a new one that is named like the
// others needs no change here. A listing goes under every number that matches: a pair of
// sights is under both the front and the rear sight. The first is its main number.
//   match   what the listing's name has to say
//   skus    part numbers whose name says something else. They go only where they're listed.
// Gun parts that match no number still show further down the page, and at /admin/shelves/.
//
// Never give a number to a different part: people link to them and write them down.

const part = (n, name, match, more = {}) => ({ n, name, match, ...more });

export const diagrams = {
  1911: {
    note: 'Our own drawing of a typical 1911, not to scale. Parts without a number only show where things go.',
    pick: 'size',
    groups: [
      ['Slide and barrel', [
        part(1, 'Firing pin return spring', /firing pin return spring/i),
        // Both listings are called "Mainspring Cap Pin" in Sellbrite.
        part(2, 'Firing pin stop', /firing pin stop\b/i, { skus: ['R11', 'R11S'] }),
        part(3, 'Barrel bushing', /barrel bushing(?! wrench)/i),
        part(4, 'Barrel link', /barrel (5 )?link(?! pin)/i),
        part(5, 'Barrel link pin', /barrel link pin/i),
      ]],
      ['Recoil springs and buffers', [
        part(6, 'Recoil spring plug', /recoil spring plug/i),
        part(7, 'Recoil spring', /recoil spring(?! (plug|guide))/i),
        part(8, 'Recoil spring guide rod', /guide rod|recoil spring guide/i),
        part(9, 'Shok-Buff recoil buffer', /shok-buff|recoil buffer/i),
      ]],
      ['Hammer and mainspring', [
        part(10, 'Hammer', /\bhammer\b(?! (pin|strut|spring))/i, { frame: true }),
        part(11, 'Hammer pin', /hammer pin/i, { frame: true }),
        part(12, 'Hammer strut', /hammer strut(?! pin)/i, { frame: true }),
        part(13, 'Hammer strut pin', /hammer strut pin/i, { frame: true }),
        part(14, 'Hammer spring (mainspring)', /hammer spring|mainspring(?! (housing|cap))/i, { frame: true }),
        part(15, 'Mainspring cap', /mainspring cap(?! pin)/i, { frame: true, skus: ['R16B', 'R16BS'] }), // called "Cap Pin" too
        part(16, 'Mainspring cap pin', /mainspring cap pin/i, { frame: true }),
        part(17, 'Mainspring housing pin', /mainspring housing pin(?! retainer)/i, { frame: true }),
        part(18, 'Mainspring housing pin retainer', /housing pin retainer/i, { frame: true }),
      ]],
      ['Trigger and sear', [
        part(19, 'Sear', /\bsear\b(?! (pin|spring))/i, { frame: true }),
        part(20, 'Sear pin', /sear pin/i, { frame: true }),
        part(21, 'Disconnector', /disconnector/i, { frame: true }),
        part(22, 'Sear spring', /sear spring/i, { frame: true }),
        part(23, 'Trigger', /\btrigger\b(?! (bow|pin|spring|stop))/i, { frame: true }),
      ]],
      ['Frame and controls', [
        part(24, 'Ejector pin', /ejector pin/i, { frame: true }),
        part(25, 'Plunger tube', /plunger tube(?! spring)/i, { frame: true }),
        part(26, 'Plunger tube spring', /plunger tube spring/i, { frame: true }),
        part(27, 'Slide release (slide stop)', /slide (release|stop)/i, { frame: true }),
      ]],
      ['Grips and screws', [
        part(28, 'Grips', /\bgrips?\b(?! (screw|safety|bushing))/i, { frame: true }),
        part(29, 'Grip screws', /grip screws?\b(?! bushing)/i, { frame: true }),
        part(30, 'Grip screw bushings', /grip screw bushing/i, { frame: true }),
        part(31, 'Checkered frontstrap', /front ?strap/i, { frame: true }),
      ]],
      ['Magazine and release', [
        part(32, 'Magazine release', /magazine release(?! (spring|lock))/i, { frame: true }),
        part(33, 'Magazine release spring', /magazine release spring/i, { frame: true }),
        part(34, 'Magazine release lock', /magazine release lock/i, { frame: true }),
        part(35, 'Magazine', /\b\d+ ?(rd|round)s?\b/i, { frame: true }),
        part(36, 'Magazine base pad', /^[^,]*\bbase ?pads?\b/i, { frame: true }),
      ]],
      ['Tools and spring sets', [
        part(37, 'Tools and spring sets', /wrench|\bjig\b|\btools?\b|spring set/i),
      ]],
    ],
  },

  glock: {
    note: 'Our own drawing of a typical Glock, not to scale and not made or approved by GLOCK. Parts change with the model and generation. Parts without a number only show where things go.',
    pick: 'glock',
    groups: [
      ['Sights', [
        part(1, 'Front sight', /front (night )?sight(?! screw)|sight set/i),
        part(2, 'Front sight screw', /front sight screw/i),
        part(3, 'Rear sight', /^(?!.*sight screwdriver).*(rear sight|sight set)/i),
      ]],
      ['Slide', [
        part(4, 'Firing pin channel liner', /channel liner/i),
        part(5, 'Firing pin spring cups', /spring cups/i),
        part(6, 'Firing pin (striker) spring', /(firing pin|striker) spring(?! cup)/i),
        part(7, 'Firing pin spacer sleeve', /spacer sleeve/i),
        part(8, 'Slide cover plate', /slide cover plate|slide back ?plate/i),
        part(9, 'Firing pin safety', /firing pin safety/i),
        part(10, 'Extractor', /extractor(?! depressor)/i),
        part(11, 'Extractor depressor plunger', /depressor plunger(?! spring)/i),
        part(12, 'Extractor depressor plunger spring', /depressor plunger spring/i),
        part(13, 'Spring loaded bearing', /spring loaded bearing/i),
        part(14, 'Guide rod and recoil spring', /guide rod|recoil (spring|buffer)/i),
      ]],
      ['Frame and trigger', [
        part(15, 'Slide stop', /slide (stop|release)/i),
        part(16, 'Slide lock', /slide lock(?! spring)/i),
        part(17, 'Slide lock spring', /slide lock spring/i),
        part(18, 'Locking block pin', /locking block pin/i),
        part(19, 'Trigger pin', /trigger pin/i),
        part(20, 'Trigger with trigger bar', /trigger bar/i),
        part(21, 'Trigger housing with ejector', /trigger housing(?! pin)/i),
        part(22, 'Connector', /\bconnector\b/i),
        part(23, 'Trigger spring', /trigger (return )?spring/i),
        part(24, 'Trigger housing pin', /trigger housing pin|back ?strap pin/i),
      ]],
      ['Grip', [
        part(25, 'Backstrap', /back ?strap(?! pin)/i),
        part(26, 'Grip sleeve', /grip sleeve/i),
        part(27, 'Grip frame insert', /frame insert/i),
      ]],
      ['Magazine and release', [
        part(28, 'Magazine release', /magazine (release|catch)(?! spring)/i),
        part(29, 'Magazine release spring', /magazine (release|catch) spring/i),
        part(30, 'Magazine', /^(?!.*(follower|pouch|loader|dummy|holder)).*\b\d+ ?(rd|round)s?\b/i),
        part(31, 'Magazine follower', /follower/i),
        part(32, 'Magazine floor plate', /floor ?plate|magazine base ?pad/i),
        part(33, 'Grip extension', /\bextension\b/i),
      ]],
      ['Tools', [
        part(34, 'Tools', /\btool\b|sight screwdriver|test plate|parts tray/i, { any: true }),
      ]],
    ],
  },

  'ruger-10-22': {
    note: 'Our own drawing of a typical 10/22, not to scale and not made or approved by Ruger. Parts without a number only show where things go.',
    groups: [
      ['Sights and scope base', [
        part(1, 'Front sight', /front sight|sight set/i),
        part(2, 'Rear sight', /rear sight|sight set/i),
        part(3, 'Scope base', /scope base(?! (adapter )?screw)/i),
        part(4, 'Scope base screws', /scope base (adapter )?screw/i),
        part(5, 'Receiver filler screws', /filler screw/i),
      ]],
      ['Barrel', [
        part(6, 'Barrel band', /barrel band(?! screw)/i),
        part(7, 'Barrel band screw', /barrel band screw/i),
        part(8, 'Barrel retainer V-block', /v-block(?!.*screw)/i),
        part(9, 'Barrel retainer screws', /barrel retainer screw|v-block.*screw/i),
      ]],
      ['Receiver and bolt', [
        part(10, 'Receiver cross pin', /receiver cross pin/i),
        part(11, 'Bolt handle and recoil spring', /bolt handle/i),
        part(12, 'Bolt stop pin', /bolt stop pin/i),
        part(13, 'Firing pin', /firing pin(?! (rebound|stop|spring))/i),
        part(14, 'Firing pin rebound spring', /rebound spring/i),
        part(15, 'Firing pin stop pin', /firing pin stop pin/i),
        part(16, 'Extractor', /extractor(?! (spring|plunger))/i),
        part(17, 'Extractor spring', /extractor spring/i),
        part(18, 'Extractor plunger', /extractor (spring and )?plunger/i),
      ]],
      ['Trigger group', [
        part(19, 'Trigger housing and BX-Trigger', /trigger guard|trigger housing|bx-trigger/i),
        part(20, 'Hammer strut', /hammer strut/i),
        part(21, 'Sear spring', /sear spring/i),
        part(22, 'Trigger plunger', /trigger plunger(?! spring)/i),
        part(23, 'Trigger plunger spring', /trigger plunger (and trigger )?spring/i),
        part(24, 'Safety detent plunger', /safety detent plunger(?! spring)/i),
        part(25, 'Safety detent plunger spring', /safety detent plunger spring/i),
        part(26, 'Ejector', /\bejector\b(?! pin)/i),
        part(27, 'Ejector pin (magazine latch pivot)', /ejector pin/i),
        part(28, 'Magazine latch plunger', /magazine latch plunger(?! spring)/i),
        part(29, 'Magazine latch plunger spring', /magazine latch plunger (& )?spring/i),
        part(30, 'Magazine release', /magazine release/i),
        part(31, 'Bolt lock spring', /bolt lock spring/i),
      ]],
      ['Stock', [
        part(32, 'Stock', /\bstock\b/i),
        part(33, 'Buttplate', /buttplate(?! screw)/i),
        part(34, 'Buttplate screw', /buttplate screw/i),
        part(35, 'Pistol grip cap', /grip cap(?! medallion)/i),
        part(36, 'Grip cap medallion', /medallion/i),
        part(37, 'Takedown (action) screw', /takedown screw|action screw/i),
        part(38, 'Escutcheon', /escutcheon/i),
      ]],
      ['Magazine', [
        part(39, 'Magazine dust cover', /dust cover/i),
      ]],
    ],
  },
};
