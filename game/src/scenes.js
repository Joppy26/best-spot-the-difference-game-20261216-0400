// Scene definitions for The Clockwork Conservatory.
//
// Each scene is drawn twice from the same seeded code: once as the original
// (variant 0, left panel) and once as the copy (variant 1, right panel).
// Every difference below names one planted change. The x/y point is where the
// change lives in panel coordinates (panels are 600 x 492), r is the click
// tolerance, and name is what the found-list calls it once spotted.
// The drawing code in art.js checks these ids to decide what to alter, so
// the data here and the pictures can never drift apart silently: rename an
// id in one place only and that difference stops rendering.

export const PANEL_W = 600;
export const PANEL_H = 492;

export const SCENES = [
  {
    id: 'fern-gallery',
    title: 'Scene 1 · The Fern Gallery',
    subtitle: 'Morning in the glasshouse',
    seed: 1103,
    timeLimit: 240,
    palette: {
      skyTop: '#bfe8dd', skyMid: '#e8f6df', skyLow: '#fdf3d0',
      glass: 'rgba(255,255,255,0.35)', mullion: '#2e6f63',
      floor: '#c98d5a', floorLine: '#a96f3f', bush: '#3f8f5f', bushDark: '#2c6e47',
      brass: '#c9973f', brassDark: '#8a6420', copper: '#b4653a',
      ink: '#23403a', accent: '#e2603f',
    },
    differences: [
      { id: 'sun-rays',    x: 88,  y: 82,  r: 44, name: 'Sun grew extra rays' },
      { id: 'lantern-hue', x: 178, y: 118, r: 36, name: 'Lantern turned amber' },
      { id: 'clock-hands', x: 302, y: 94,  r: 38, name: 'Clock tells a new time' },
      { id: 'gear-metal',  x: 502, y: 98,  r: 48, name: 'Big gear turned copper' },
      { id: 'butterfly',   x: 214, y: 208, r: 36, name: 'Butterfly changed colour' },
      { id: 'bird-crest',  x: 414, y: 186, r: 40, name: 'Songbird crest dyed red' },
      { id: 'sign-text',   x: 172, y: 302, r: 42, name: 'Sign lost its last letter' },
      { id: 'jar-stars',   x: 332, y: 322, r: 36, name: 'Jar of stars gained one' },
      { id: 'brass-key',   x: 458, y: 296, r: 36, name: 'Brass key vanished' },
      { id: 'fern-bloom',  x: 96,  y: 318, r: 36, name: 'Fern sprouted a bloom' },
      { id: 'watering-can',x: 252, y: 432, r: 42, name: 'Watering can turned blue' },
      { id: 'orchid-pot',  x: 524, y: 318, r: 48, name: 'Orchid blooms turned pink' },
    ],
  },
  {
    id: 'orchid-clock',
    title: 'Scene 2 · The Orchid Clock',
    subtitle: 'Tea time under the great dial',
    seed: 2207,
    timeLimit: 240,
    palette: {
      skyTop: '#f7b267', skyMid: '#f4845f', skyLow: '#f2cc8f',
      glass: 'rgba(255,240,220,0.30)', mullion: '#7a3b4f',
      floor: '#9c6644', floorLine: '#7c4f30', bush: '#5b7553', bushDark: '#42573c',
      brass: '#d9a441', brassDark: '#96690f', copper: '#b4653a',
      ink: '#40222e', accent: '#7a3b4f',
    },
    differences: [
      { id: 'gear-left',   x: 92,  y: 92,  r: 44, name: 'Left gear lost its spokes' },
      { id: 'bird-hat',    x: 300, y: 66,  r: 38, name: 'Songbird found a top hat' },
      { id: 'gear-right',  x: 508, y: 92,  r: 44, name: 'Right gear turned teal' },
      { id: 'lantern-lit', x: 168, y: 150, r: 36, name: 'Lantern went dark' },
      { id: 'clock-hands', x: 300, y: 196, r: 52, name: 'Great dial moved on' },
      { id: 'butterfly',   x: 438, y: 238, r: 36, name: 'Butterfly lost its spots' },
      { id: 'orchid-left', x: 112, y: 220, r: 50, name: 'Left orchid turned violet' },
      { id: 'sign-text',   x: 300, y: 338, r: 44, name: 'Plaque lost its last letter' },
      { id: 'orchid-right',x: 545, y: 190, r: 42, name: 'Right orchid gained a bloom' },
      { id: 'teacup',      x: 206, y: 444, r: 36, name: 'Teacup turned green' },
      { id: 'teapot-steam',x: 262, y: 378, r: 44, name: 'Teapot steam curled twice' },
      { id: 'watering-can',x: 452, y: 448, r: 42, name: 'Watering can turned red' },
    ],
  },
  {
    id: 'night-glasshouse',
    title: 'Scene 3 · The Night Glasshouse',
    subtitle: 'Moon phases and fireflies',
    seed: 3313,
    timeLimit: 270,
    palette: {
      skyTop: '#14213d', skyMid: '#1d3557', skyLow: '#2a4a73',
      glass: 'rgba(180,210,255,0.14)', mullion: '#0d1526',
      floor: '#3d405b', floorLine: '#2b2d42', bush: '#1f3d2b', bushDark: '#152a1e',
      brass: '#d9a441', brassDark: '#96690f', copper: '#b4653a',
      ink: '#e8ecf5', accent: '#f2cc8f',
    },
    differences: [
      { id: 'gear-metal',  x: 90,  y: 92,  r: 44, name: 'Gear turned silver' },
      { id: 'clock-hands', x: 196, y: 112, r: 38, name: 'Night clock moved on' },
      { id: 'lantern-hue', x: 300, y: 146, r: 38, name: 'Lantern turned violet' },
      { id: 'constellation', x: 398, y: 126, r: 40, name: 'Constellation gained a star' },
      { id: 'moon-phase',  x: 508, y: 86,  r: 44, name: 'Moon became full' },
      { id: 'firefly',     x: 214, y: 196, r: 36, name: 'A firefly joined the dance' },
      { id: 'owl-eyes',    x: 462, y: 216, r: 42, name: 'Owl closed its eyes' },
      { id: 'sign-text',   x: 150, y: 292, r: 42, name: 'Sign gained a letter' },
      { id: 'telescope',   x: 170, y: 355, r: 64, name: 'Telescope found a star' },
      { id: 'glow-orchid', x: 326, y: 278, r: 52, name: 'Glow orchid turned cyan' },
      { id: 'fern-bloom',  x: 452, y: 332, r: 36, name: 'Fern sprouted a bloom' },
      { id: 'jar-stars',   x: 540, y: 448, r: 36, name: 'Star jar lost a star' },
    ],
  },
];

// Total differences across the whole game, for the completion screen.
export const TOTAL_DIFFERENCES = SCENES.reduce((sum, s) => sum + s.differences.length, 0);
