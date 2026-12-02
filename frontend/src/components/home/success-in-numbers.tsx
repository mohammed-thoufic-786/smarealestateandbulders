import { Building2, MapPin, MapPinned } from "lucide-react";
import { Counter } from "@/components/ui/counter";
import {
  DISTRICTS_COVERED,
  LOCATIONS_SERVED,
  PROJECTS_PUBLISHED,
} from "@/lib/data/site-metrics";
import { SectionHeading } from "./section-heading";

const METRICS = [
  { icon: Building2, value: PROJECTS_PUBLISHED, label: "Official projects published" },
  { icon: MapPinned, value: LOCATIONS_SERVED, label: "Service locations" },
  { icon: MapPin, value: DISTRICTS_COVERED, label: "Districts covered" },
];

export function SuccessInNumbers() {
  return (
    <section className="border-y border-gold/25 bg-foreground">
      <div className="container-x py-12 sm:py-24">
        <SectionHeading
          title="Our published coverage"
          description="A factual snapshot of the official projects and service locations currently published by SMA Real Estate & Builders."
          align="center"
          inverted
        />

        <div className="mt-8 grid grid-cols-2 gap-6 sm:mt-12 sm:gap-8 lg:grid-cols-3">
          {METRICS.map((m) => (
            <div
              key={m.label}
              className="flex flex-col items-center gap-3 rounded-2xl border border-gold/25 bg-deep p-6 text-center"
            >
              <span className="grid h-12 w-12 place-items-center rounded-full border border-gold/30 bg-gold/10 text-gold">
                <m.icon className="h-5 w-5" />
              </span>
              <p className="font-display text-4xl font-bold text-gold">
                <Counter value={m.value} />
              </p>
              <p className="text-sm text-white/70">{m.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
