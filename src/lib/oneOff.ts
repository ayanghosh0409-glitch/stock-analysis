/**
 * A stock whose profit was lifted (or cut) by something that will not repeat can look consistently profitable when it is not.
 * The research notes already say so in words, so this finds the first such note to show beside the consistency flag.
 */
const ONE_OFF = /one-off|other income|tax credit/i;

export function oneOffNote(notes: readonly string[] | undefined): string | null {
  return notes?.find((n) => ONE_OFF.test(n)) ?? null;
}
