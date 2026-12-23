export function rentalDays(start: string, end: string) {
  const ms = Date.parse(end) - Date.parse(start);
  return Number.isFinite(ms) && ms >= 0 ? Math.round(ms / 864e5) + 1 : 0;
}

/** Weekly rate applies to each full week when the owner offers one; remaining days use the daily rate. */
export function rentalPrice(
  e: { dailyRateNaira: number; weeklyRateNaira: number | null; operatorDailyNaira: number | null },
  days: number,
  withOperator: boolean,
) {
  const weeks = e.weeklyRateNaira ? Math.floor(days / 7) : 0;
  const rest = days - weeks * 7;
  const machine = weeks * (e.weeklyRateNaira ?? 0) + rest * e.dailyRateNaira;
  const operator = withOperator ? days * (e.operatorDailyNaira ?? 0) : 0;
  return { machine, operator, total: machine + operator };
}
