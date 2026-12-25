/**
 * Single source of truth for the shipped games, used by the sitemap, the
 * game page headers and the MCP endpoint. tests/games.test.ts checks that
 * every entry has a route under app/games/<slug>/ (and vice versa) and a
 * homepage link.
 */
export type Game = {
  /** 1-based position in the arcade, shown as "GAME 001". */
  number: number;
  slug: string;
  title: string;
  summary: string;
  /** Alt text for the card cover (public/covers/<slug>.webp), describing the gameplay shown. */
  coverAlt: string;
};

export const GAMES: readonly Game[] = [
  {
    number: 1,
    slug: "neon-harvest",
    title: "Neon Harvest",
    summary:
      "An arcade action round about movement, collection, and finding a safe route under pressure.",
    coverAlt:
      "Gameplay: the courier moves across a dark neon arena, collecting glowing sparks and dodging red sentries.",
  },
  {
    number: 2,
    slug: "signal-shift",
    title: "Signal Shift",
    summary:
      "A logic puzzle about rotating circuit tiles until the whole network comes online.",
    coverAlt:
      "Gameplay: a 4 by 4 grid of circuit tiles, with the connected network lit in green from the source tile.",
  },
  {
    number: 3,
    slug: "gridline",
    title: "Gridline",
    summary:
      "A turn-based tactical route-planning game with pursuit AI and three beacons to capture.",
    coverAlt:
      "Gameplay: a 6 by 6 grid with the blue player, red sentries, walls and gold beacons to capture.",
  },
  {
    number: 4,
    slug: "midnight-market",
    title: "Five Night Stall",
    summary:
      "A five-day business simulation about stock, pricing, demand, cash flow, and reputation.",
    coverAlt:
      "Gameplay: the result of a market day, with 16 cups sold for $128 and cash rising to $182.",
  },
  {
    number: 5,
    slug: "pulse-parade",
    title: "Pulse Parade",
    summary:
      "A rhythm timing game about landing notes, building combos, and keeping a moving parade alive.",
    coverAlt:
      "Gameplay: four lanes with notes falling toward the hit line, and the score and combo above.",
  },
  {
    number: 6,
    slug: "card-cascade",
    title: "Card Cascade",
    summary:
      "A roguelite deck-builder about spending energy, reading enemy intent, and choosing the right card reward.",
    coverAlt:
      "Gameplay: an enemy's intent, the player's energy and a hand of three cards to play.",
  },
  {
    number: 7,
    slug: "last-light",
    title: "Six Night Scrap",
    summary:
      "A survival crafting game about scrap, batteries, shelter, and six nights of resource pressure.",
    coverAlt:
      "Gameplay: the result of a night at the shelter, with threat, health, warmth and shelter shown.",
  },
  {
    number: 8,
    slug: "goal-line",
    title: "Goal Line",
    summary:
      "A sports arcade penalty shootout about reading the keeper, choosing the shot, and scoring under pressure.",
    coverAlt:
      "Gameplay: a penalty result reading GOAL, with the chosen aim, height and the keeper's read.",
  },
  {
    number: 9,
    slug: "echo-chamber",
    title: "Which Room Hums",
    summary:
      "A horror deduction game about exploring six rooms, collecting impossible evidence, and naming the true source.",
    coverAlt:
      "Gameplay: a map of six rooms, the evidence log and the scans that cost sanity.",
  },
  {
    number: 10,
    slug: "pocket-foundry",
    title: "Pocket Foundry",
    summary:
      "An automation puzzle about placing conveyors, connecting processing machines, and shipping a working production chain.",
    coverAlt:
      "Gameplay: a 4 by 4 grid of build tiles with a mine, a shipment bay and the blueprint choices.",
  },
  {
    number: 11,
    slug: "lantern-route",
    title: "Lantern Route",
    summary:
      "An interactive narrative about carrying a lantern through five chapters and choosing what reaches the lighthouse.",
    coverAlt:
      "Gameplay: a chapter of the story with the choices of what the road remembers.",
  },
  {
    number: 12,
    slug: "prism-drift",
    title: "Three Prism Run",
    summary:
      "A gravity-shifting platformer about collecting three prisms, avoiding the seam, and finding the exit.",
    coverAlt:
      "Gameplay: a 9 by 7 grid where gravity shifts the player, with prisms, the exit and hazards.",
  },
];

export const GAME_COUNT = GAMES.length;

export function gamePath(slug: string): string {
  return `/games/${slug}`;
}

/** Zero-padded label used in page headers, e.g. "GAME 003 / 012". */
export function gameCounterLabel(number: number, total: number = GAME_COUNT): string {
  const pad = (n: number) => String(n).padStart(3, "0");
  return `GAME ${pad(number)} / ${pad(total)}`;
}

export function findGame(slug: string): Game | undefined {
  return GAMES.find((game) => game.slug === slug);
}
