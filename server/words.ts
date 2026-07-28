// Phonetically distinct, short, common words for room codes — easy to hear,
// speak, and type without sight (never alphanumeric strings like "X7K2Q").
export const CODE_WORDS = [
  "TIGER", "MOON", "RIVER", "CLOCK", "APPLE", "STONE", "CLOUD", "BREAD",
  "CANDLE", "DRUM", "EAGLE", "FOREST", "GARDEN", "HAMMER", "ISLAND", "JACKET",
  "KETTLE", "LEMON", "MARBLE", "NEEDLE", "OCEAN", "PENCIL", "QUILT", "ROCKET",
  "SADDLE", "TABLE", "UMBRELLA", "VIOLIN", "WINDOW", "YELLOW", "ZEBRA", "ANCHOR",
  "BASKET", "CAMERA", "DOLPHIN", "ENGINE", "FEATHER", "GUITAR", "HARBOR", "IVORY",
  "JUNGLE", "KITTEN", "LADDER", "MAGNET", "NUTMEG", "ORANGE", "PARROT", "RABBIT",
  "SILVER", "TEMPLE", "VELVET", "WALNUT", "WAGON", "BUTTON", "CASTLE", "DESERT",
  "ERMINE", "FALCON", "GINGER", "HELMET", "INDIGO", "JASMINE", "KAYAK", "LANTERN",
  "MEADOW", "NICKEL", "OTTER", "PEBBLE", "RAVEN", "SPIDER", "TUNNEL", "VOYAGE",
  "WHISTLE", "BADGER", "CHERRY", "DONKEY", "EMBER", "FIDDLE", "GOBLET", "HAZEL",
  "IGLOO", "JELLY", "KERNEL", "LOBSTER", "MUSTARD", "NAPKIN", "OYSTER", "PUDDLE",
  "RIBBON", "SUNSET", "THUNDER", "TURNIP", "VESSEL", "WILLOW", "BAMBOO", "COPPER",
  "DRAGON", "ECHO", "FLANNEL", "GRAVEL",
];

/** One "TIGER-MOON" candidate — caller checks uniqueness against the store. */
export function randomRoomCode(): string {
  const a = CODE_WORDS[Math.floor(Math.random() * CODE_WORDS.length)];
  let b = a;
  while (b === a) {
    b = CODE_WORDS[Math.floor(Math.random() * CODE_WORDS.length)];
  }
  return `${a}-${b}`;
}
