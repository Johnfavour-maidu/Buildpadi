"use client";

import { useActionState, useState } from "react";
import { requestRental } from "@/app/actions/rentals";
import { rentalDays, rentalPrice } from "@/lib/rental-pricing";
import { formatNaira } from "@/lib/format";
import { FormMessage, SubmitButton } from "@/components/submit-button";

export function BookingForm({
  equipmentId,
  daily,
  weekly,
  deposit,
  operatorDaily,
}: {
  equipmentId: string;
  daily: number;
  weekly: number | null;
  deposit: number;
  operatorDaily: number | null;
}) {
  const [state, action] = useActionState(requestRental, undefined);
  const today = new Date().toISOString().slice(0, 10);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [op, setOp] = useState(false);
  const days = start && end ? rentalDays(start, end) : 0;
  const price = rentalPrice({ dailyRateNaira: daily, weeklyRateNaira: weekly, operatorDailyNaira: operatorDaily }, days, op);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="equipmentId" value={equipmentId} />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="startDate">From</label>
          <input id="startDate" name="startDate" type="date" min={today} required value={start} onChange={(e) => setStart(e.target.value)} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="endDate">To</label>
          <input id="endDate" name="endDate" type="date" min={start || today} required value={end} onChange={(e) => setEnd(e.target.value)} className="input" />
        </div>
      </div>
      {operatorDaily !== null && (
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" name="withOperator" checked={op} onChange={(e) => setOp(e.target.checked)} className="accent-leaf-500" />
          Include a trained operator ({formatNaira(operatorDaily)}/day)
        </label>
      )}
      <div>
        <label className="label" htmlFor="siteAddress">Site address</label>
        <input id="siteAddress" name="siteAddress" required className="input" placeholder="Where the equipment will be used" />
      </div>
      {days > 0 && (
        <dl className="space-y-1 border-t border-slate-100 pt-3 text-sm">
          <div className="flex justify-between"><dt className="text-slate-600">{days} day{days > 1 ? "s" : ""} hire</dt><dd>{formatNaira(price.machine)}</dd></div>
          {op && <div className="flex justify-between"><dt className="text-slate-600">Operator</dt><dd>{formatNaira(price.operator)}</dd></div>}
          <div className="flex justify-between"><dt className="text-slate-600">Refundable deposit</dt><dd>{formatNaira(deposit)}</dd></div>
          <div className="flex justify-between pt-1 text-base font-bold text-navy-900"><dt>You pay</dt><dd>{formatNaira(price.total + deposit)}</dd></div>
        </dl>
      )}
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Sending request…">Request booking</SubmitButton>
      <p className="text-xs text-slate-500">The owner confirms the dates first. You pay only after they accept, and the deposit comes back when the equipment is returned in good condition.</p>
    </form>
  );
}
