"use client";

import { useActionState, useEffect, useRef } from "react";
import { addPortfolioItem, saveProProfile, saveSupplierProfile } from "@/app/actions/profile";
import { CITIES, TRADES } from "@/lib/constants";
import { FormMessage, SubmitButton } from "@/components/submit-button";

type ProProfile = {
  trade: string;
  headline: string;
  bio: string | null;
  city: string;
  yearsExperience: number;
  dayRateNaira: number | null;
  whatsapp: string | null;
  avatarUrl: string | null;
};

type Defaults = { city: string; whatsapp: string };

function CitySelect({ value }: { value: string }) {
  return (
    <select id="city" name="city" className="input" defaultValue={value || ""} required>
      <option value="" disabled>Choose…</option>
      {CITIES.map((c) => (
        <option key={c}>{c}</option>
      ))}
    </select>
  );
}

export function ProProfileForm({ profile, defaults }: { profile: ProProfile | null; defaults: Defaults }) {
  const [state, action] = useActionState(saveProProfile, undefined);
  return (
    <form action={action} className="card space-y-4 p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="trade">Your trade</label>
          <select id="trade" name="trade" className="input" defaultValue={profile?.trade ?? ""} required>
            <option value="" disabled>Choose…</option>
            {TRADES.map((t) => (
              <option key={t.slug} value={t.slug}>{t.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="city">City</label>
          <CitySelect value={profile?.city ?? defaults.city} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="headline">One-line summary</label>
        <input id="headline" name="headline" className="input" required maxLength={140} defaultValue={profile?.headline} placeholder="e.g. Electrician who reads and follows electrical drawings to the letter" />
      </div>
      <div>
        <label className="label" htmlFor="bio">About you</label>
        <textarea id="bio" name="bio" rows={5} className="input" defaultValue={profile?.bio ?? ""} placeholder="Your experience, the kind of projects you do, tools you have…" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="yearsExperience">Years of experience</label>
          <input id="yearsExperience" name="yearsExperience" type="number" min={0} max={70} className="input" required defaultValue={profile?.yearsExperience ?? 0} />
        </div>
        <div>
          <label className="label" htmlFor="dayRateNaira">Day rate from (₦)</label>
          <input id="dayRateNaira" name="dayRateNaira" type="number" min={0} step={500} className="input" defaultValue={profile?.dayRateNaira ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="whatsapp">WhatsApp number</label>
          <input id="whatsapp" name="whatsapp" className="input" inputMode="tel" defaultValue={profile?.whatsapp ?? defaults.whatsapp} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="avatarUrl">Profile photo link (optional)</label>
        <input id="avatarUrl" name="avatarUrl" type="url" className="input" defaultValue={profile?.avatarUrl ?? ""} placeholder="https://…" />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingText="Saving…">Save profile</SubmitButton>
    </form>
  );
}

type SupplierProfile = {
  businessName: string;
  city: string;
  address: string | null;
  whatsapp: string | null;
  description: string | null;
};

export function SupplierProfileForm({ profile, defaults }: { profile: SupplierProfile | null; defaults: Defaults }) {
  const [state, action] = useActionState(saveSupplierProfile, undefined);
  return (
    <form action={action} className="card space-y-4 p-6">
      <div>
        <label className="label" htmlFor="businessName">Business name</label>
        <input id="businessName" name="businessName" className="input" required defaultValue={profile?.businessName} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="city">City</label>
          <CitySelect value={profile?.city ?? defaults.city} />
        </div>
        <div>
          <label className="label" htmlFor="whatsapp">WhatsApp number</label>
          <input id="whatsapp" name="whatsapp" className="input" inputMode="tel" defaultValue={profile?.whatsapp ?? defaults.whatsapp} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="address">Shop or yard address</label>
        <input id="address" name="address" className="input" defaultValue={profile?.address ?? ""} />
      </div>
      <div>
        <label className="label" htmlFor="description">About your business</label>
        <textarea id="description" name="description" rows={4} className="input" defaultValue={profile?.description ?? ""} />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingText="Saving…">Save business profile</SubmitButton>
    </form>
  );
}

export function PortfolioForm() {
  const [state, action] = useActionState(addPortfolioItem, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="mt-4 space-y-3">
      <input name="title" required className="input" placeholder="Project title, e.g. Duplex wiring, Lekki" />
      <textarea name="description" rows={2} className="input" placeholder="What you did (optional)" />
      <input name="imageUrl" type="url" className="input" placeholder="Photo link (optional)" />
      <FormMessage state={state} />
      <SubmitButton className="btn-navy w-full" pendingText="Adding…">Add to portfolio</SubmitButton>
    </form>
  );
}
