// IDs that are unique across devices. They are numbers, like the auto-increment
// IDs that older records keep, and they still sort by when something was made.
const EPOCH = Date.UTC(2026, 0, 1);
const RANDOM = 8192; // 2^13. With 40 bits of milliseconds that fits a safe integer until 2060

let last = 0;

export function newId(): number {
  const random = crypto.getRandomValues(new Uint32Array(2));
  const ms = Date.now() - EPOCH;
  // A clock that is years off gives a random ID without the order
  const id = ms > 0 && ms < 2 ** 40 ? ms * RANDOM + random[0] % RANDOM : (random[0] % 2 ** 20) * 2 ** 32 + random[1] + 1;
  last = id > last ? id : last + 1;
  return last;
}
