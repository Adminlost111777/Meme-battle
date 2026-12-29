// What each character can do, as a big fighter and as a teammate added by a tap ("mini" in the code, but drawn full size). Shared by the server and the page.
export const POWERS = {
  tung: { power: 'Triple Tung', does: 'Three shockwaves, one after another', cd: 8, reach: 150, mini: 'Bat Back', helps: 'Hits back at attackers' },
  sheru: { power: "King's Roar", does: 'Stuns everyone nearby', cd: 10, reach: 190, mini: 'Bodyguard', helps: 'Has 40% more health' },
  tralalero: { power: 'Sneaker Dash', does: 'Dashes through enemies, hurting them all', cd: 6, reach: 300, mini: 'Fast Feet', helps: 'Makes your pick run faster' },
  ballerina: { power: 'Espresso Spin', does: 'Spins fast and slices anyone close', cd: 9, reach: 110, mini: 'Twirl', helps: 'Dodges one hit in four' },
  patapim: { power: 'Mega Stomp', does: 'Big damage, and sends everyone flying', cd: 10, reach: 170, mini: 'Thick Bark', helps: 'Takes 25% less damage' },
  banana: { power: 'Peel Trap', does: 'Drops three peels for enemies to slip on', cd: 7, reach: 220, mini: 'Slippery', helps: 'Attackers slide away' },
  lirili: { power: 'Time Freeze', does: 'Slows everyone nearby to a crawl', cd: 10, reach: 230, mini: 'Time Boost', helps: 'Recharges your pick\'s power faster' },
  chai: { power: 'Hot Chai', does: 'Throws three cups that burn', cd: 7.5, reach: 380, mini: 'Refill', helps: 'Keeps healing itself' },
};
export const IDS = Object.keys(POWERS);
export const WORLD = { w: 2200, h: 1200 }, RING = { max: 1350, min: 240 }, SUPER_TAPS = 25, HP = 320, MINI_HP = 24, MAX_MINIS = 10, FULL_HP = 2, TAP_RATE = 10;
export const LENGTH = { READY: 10, FIGHT: 60, WIN: 7 };
