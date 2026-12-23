"use client";

import { useActionState } from "react";
import { requestService } from "@/app/actions/services";
import { CITIES, TRUCK_TYPES, type ServiceType } from "@/lib/constants";
import { FormMessage, SubmitButton } from "@/components/submit-button";

export function ServiceForm({
  type,
  detailsPrompt,
  project,
  product,
}: {
  type: ServiceType;
  detailsPrompt: string;
  project: { id: string; title: string; location: string } | null;
  product: { id: string; name: string } | null;
}) {
  const [state, action] = useActionState(requestService, undefined);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="type" value={type} />
      {project && (
        <div className="rounded-lg bg-leaf-50 px-3 py-2 text-sm text-leaf-700">
          For your project <strong>{project.title}</strong>
          <input type="hidden" name="projectId" value={project.id} />
        </div>
      )}
      {product && (
        <div className="rounded-lg bg-leaf-50 px-3 py-2 text-sm text-leaf-700">
          Testing <strong>{product.name}</strong>
          <input type="hidden" name="productId" value={product.id} />
        </div>
      )}

      {type === "truck" && (
        <div>
          <label className="label" htmlFor="truckType">Truck type</label>
          <select id="truckType" name="truckType" className="input" required defaultValue="">
            <option value="" disabled>Choose…</option>
            {TRUCK_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
      )}
      {type === "land_check" && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="plotSize">Plot size</label>
            <input id="plotSize" name="plotSize" className="input" placeholder="e.g. 600 m²" />
          </div>
          <div>
            <label className="label" htmlFor="titleType">Title document</label>
            <input id="titleType" name="titleType" className="input" placeholder="e.g. C of O" />
          </div>
        </div>
      )}
      {type === "cleanup" && (
        <div>
          <label className="label" htmlFor="buildingSize">Building size</label>
          <input id="buildingSize" name="buildingSize" className="input" placeholder="e.g. 4-bedroom duplex" />
        </div>
      )}
      {type === "quality_test" && (
        <div>
          <label className="label" htmlFor="samples">Number of samples</label>
          <input id="samples" name="samples" type="number" min={1} className="input" placeholder="e.g. 6" />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="city">City</label>
          <select id="city" name="city" required className="input" defaultValue="">
            <option value="" disabled>Choose…</option>
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="preferredDate">Preferred date</label>
          <input id="preferredDate" name="preferredDate" type="date" min={today} className="input" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="location">{type === "truck" ? "Pick-up address" : "Address or area"}</label>
        <input id="location" name="location" required className="input" defaultValue={project?.location ?? ""} />
      </div>
      {type === "truck" && (
        <div>
          <label className="label" htmlFor="dropoff">Drop-off address</label>
          <input id="dropoff" name="dropoff" required className="input" />
        </div>
      )}
      <div>
        <label className="label" htmlFor="details">Details</label>
        <textarea id="details" name="details" required rows={4} className="input" placeholder={detailsPrompt} />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Sending…">Request a quote</SubmitButton>
    </form>
  );
}
