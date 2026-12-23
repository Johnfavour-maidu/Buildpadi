/** A typical stage plan for a house, with the share of budget for each stage. */
export const DEFAULT_STAGES: [string, number][] = [
  ["Foundation", 0.15],
  ["Blockwork to roof level", 0.3],
  ["Roofing", 0.2],
  ["Plastering, plumbing & electrical", 0.2],
  ["Finishing & handover", 0.15],
];

export function stagePlan(budgetNaira: number) {
  return DEFAULT_STAGES.map(([title, share], i) => ({
    title,
    position: i + 1,
    amountNaira: Math.round((budgetNaira * share) / 1000) * 1000,
  }));
}
