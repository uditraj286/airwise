import { Ambulance, ExternalLink, HeartPulse, Hospital, Phone, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/Card";

/** Call 112 or 108 straight away for these (general first-aid guidance, not a diagnosis). */
const URGENT = [
  "Struggling to breathe, or can't finish a sentence",
  "Lips or fingertips turning blue or grey",
  "Chest pain, pressure or tightness",
  "Confusion, fainting or unusual drowsiness",
  "An asthma attack that doesn't ease with the usual inhaler",
];
/** Call a doctor today for these. */
const SOON = [
  "Cough or wheeze that keeps getting worse",
  "A child breathing faster than usual or not feeding well",
  "Needing the reliever inhaler more often than normal",
  "Fever with cough or breathlessness",
];
const MASK_STEPS = [
  "Use an N95 or FFP2 mask. Cloth and surgical masks let most fine smoke through.",
  "Put both straps behind your head, one above the ears and one below.",
  "Press the metal strip to the shape of your nose with both hands.",
  "Breathe out hard: if air leaks at the edges, adjust until it seals. Replace it when it gets hard to breathe through or dirty.",
];

/** 112, 108 and a Google Maps search for hospitals around the household (rounded coordinates). */
export function EmergencyLinks({ lat, lon, place }: { lat: number; lon: number; place: string }) {
  const at = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  return (
    <section aria-label="Emergency help" className="grid gap-4 md:grid-cols-3">
      <a
        href="tel:112"
        className="hero-gradient animate-in flex items-center gap-4 rounded-card p-5 transition-transform duration-200 hover:-translate-y-0.5"
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/20">
          <Phone className="h-5 w-5" aria-hidden="true" />
        </span>
        <span>
          <span className="block text-[32px] font-semibold leading-none">112</span>
          <span className="mt-1 block text-label text-white/85">National emergency number, India</span>
        </span>
      </a>
      <a
        href="tel:108"
        className="card animate-in flex items-center gap-4 p-5 transition-transform duration-200 hover:-translate-y-0.5"
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-bad/10 text-bad">
          <Ambulance className="h-5 w-5" aria-hidden="true" />
        </span>
        <span>
          <span className="block text-[32px] font-semibold leading-none">108</span>
          <span className="mt-1 block text-label text-muted">Free ambulance in most states</span>
        </span>
      </a>
      <a
        href={`https://www.google.com/maps/search/hospital/@${at},13z`}
        target="_blank"
        rel="noopener noreferrer"
        className="card animate-in flex items-center gap-4 p-5 transition-transform duration-200 hover:-translate-y-0.5"
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
          <Hospital className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-[17px] font-semibold">
            Hospitals near you <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="mt-1 block text-label text-muted">
            Opens Google Maps around {place.split(",")[0]}
          </span>
        </span>
      </a>
    </section>
  );
}

/** Symptoms that need an emergency call, and ones that need a doctor today. */
export function WhenToGetHelp() {
  return (
    <Card className="animate-in">
      <h2 className="flex items-center gap-2 text-[20px] font-semibold tracking-tight">
        <HeartPulse className="h-5 w-5 text-bad" aria-hidden="true" /> When to get help
      </h2>
      <h3 className="mt-4 text-label font-semibold text-bad">Call 112 or 108 now</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px]">
        {URGENT.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <h3 className="mt-5 text-label font-semibold text-warn">See a doctor today</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px]">
        {SOON.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <p className="mt-4 text-caption text-muted">
        On smoggy days keep inhalers and medicines in reach, and follow the plan your doctor gave you.
      </p>
    </Card>
  );
}

/** Four steps to fit an N95 mask so it actually seals. */
export function MaskGuide() {
  return (
    <Card className="animate-in">
      <h2 className="flex items-center gap-2 text-[20px] font-semibold tracking-tight">
        <ShieldCheck className="h-5 w-5 text-brand" aria-hidden="true" /> Wearing an N95 mask properly
      </h2>
      <ol className="mt-4 space-y-3">
        {MASK_STEPS.map((s, i) => (
          <li key={s} className="flex gap-3 text-[15px]">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand/10 text-label font-semibold text-brand">
              {i + 1}
            </span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-caption text-muted">
        Masks don&apos;t fit young children well. Keep them indoors in clean air instead.
      </p>
    </Card>
  );
}
