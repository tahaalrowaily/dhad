// A checker that stops at the first fault makes an agent send its work ten times. These collect what is wrong and say it in
// one answer, the first eight in full.
export const MOST_FAULTS = 8;
export function tellFaults(faults: string[]): string {
  if (faults.length < 2) return faults[0] ?? "";
  const rest = faults.length - MOST_FAULTS;
  return `${faults.length} faults, mend them all: ${faults.slice(0, MOST_FAULTS).map((x, i) => `(${i + 1}) ${x}`).join("; ")}${rest > 0 ? `; and ${rest} more` : ""}`;
}
