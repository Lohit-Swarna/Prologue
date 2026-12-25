/** About a quarter of a second on a laptop, and one or two on a cheap phone. */
export const PUZZLE_BITS = 13
const digest = async (text: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))
function zeroBits(bytes: Uint8Array): number {
  let zeros = 0
  for (const b of bytes) {
    if (b) return zeros + Math.clz32(b) - 24
    zeros += 8
  }
  return zeros
}
export const proves = async (challenge: string, answer: string, bits: number): Promise<boolean> => zeroBits(await digest(`${challenge}:${answer}`)) >= bits
/**
 * Finds an answer to a small puzzle that takes a phone about a second. It makes it slow to start
 * thousands of interviews with a script, and unlike a CAPTCHA it involves no other company.
 */
export async function solve(challenge: string, bits: number, cancelled: () => boolean = () => false): Promise<string> {
  for (let n = 0; !cancelled(); n++) if (await proves(challenge, String(n), bits)) return String(n)
  throw new Error('Cancelled')
}
