"use client";

import dynamic from "next/dynamic";

/** Cards below the fold load on demand, so the first screen ships less JavaScript. */
function CardSkeleton({ height }: { height: string }) {
  return <div className={`skeleton ${height}`} aria-hidden="true" />;
}

// next/dynamic needs its options as an inline object literal.
export const DayTimeline = dynamic(
  () => import("@/components/cards/DayTimeline").then((m) => m.DayTimeline),
  {
    loading: () => <CardSkeleton height="h-72" />,
  },
);
export const TrendCard = dynamic(() => import("@/components/cards/TrendCard").then((m) => m.TrendCard), {
  loading: () => <CardSkeleton height="h-96" />,
});
export const AirMixCard = dynamic(() => import("@/components/cards/AirMixCard").then((m) => m.AirMixCard), {
  loading: () => <CardSkeleton height="h-80" />,
});
export const PlacesCard = dynamic(() => import("@/components/cards/PlacesCard").then((m) => m.PlacesCard), {
  loading: () => <CardSkeleton height="h-64" />,
});
export const StationsCard = dynamic(
  () => import("@/components/cards/StationsCard").then((m) => m.StationsCard),
  {
    loading: () => <CardSkeleton height="h-64" />,
  },
);
export const Glossary = dynamic(() => import("@/components/cards/Glossary").then((m) => m.Glossary), {
  loading: () => <CardSkeleton height="h-16" />,
});
