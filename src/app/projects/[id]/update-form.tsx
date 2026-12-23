"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { addUpdate } from "@/app/actions/projects";
import { FormMessage } from "@/components/submit-button";

/** Shrink a photo to at most 1600px on its longest side so it uploads fast on mobile data. */
async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size < 600_000) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.8));
    return blob ? new File([blob], "site-photo.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

export function UpdateForm({ projectId, stages }: { projectId: string; stages: { id: string; title: string }[] }) {
  const [state, action, pending] = useActionState(addUpdate, undefined);
  const [busy, setBusy] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locStatus, setLocStatus] = useState<"idle" | "asking" | "ok" | "denied">("idle");
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset();
      setCoords(null);
      setLocStatus("idle");
    }
  }, [state]);

  function getLocation() {
    if (!navigator.geolocation) return setLocStatus("denied");
    setLocStatus("asking");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocStatus("ok");
      },
      () => setLocStatus("denied"),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const fd = new FormData(e.currentTarget);
    const photo = fd.get("photo");
    if (photo instanceof File && photo.size > 0) fd.set("photo", await compressImage(photo));
    setBusy(false);
    startTransition(() => action(fd));
  }

  const working = busy || pending;

  return (
    <form ref={formRef} onSubmit={onSubmit} className="mt-3 space-y-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="latitude" value={coords?.lat ?? ""} />
      <input type="hidden" name="longitude" value={coords?.lng ?? ""} />
      <textarea name="note" rows={3} required className="input" placeholder="What was done today?" />
      {stages.length > 0 && (
        <select name="milestoneId" className="input" defaultValue="" aria-label="Stage">
          <option value="">Which stage? (optional)</option>
          {stages.map((s) => (
            <option key={s.id} value={s.id}>{s.title}</option>
          ))}
        </select>
      )}
      <label className="block">
        <span className="label">Photo (optional)</span>
        <input
          type="file"
          name="photo"
          accept="image/*"
          capture="environment"
          className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-navy-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-navy-900"
        />
      </label>
      <button type="button" onClick={getLocation} className="text-sm font-medium text-leaf-600 hover:underline">
        {locStatus === "ok"
          ? "📍 Location added"
          : locStatus === "asking"
            ? "Getting location…"
            : locStatus === "denied"
              ? "Location unavailable — try again"
              : "📍 Add my current location"}
      </button>
      <FormMessage state={state} />
      <button type="submit" disabled={working} className="btn-navy w-full">
        {working ? "Posting…" : "Post update"}
      </button>
    </form>
  );
}
