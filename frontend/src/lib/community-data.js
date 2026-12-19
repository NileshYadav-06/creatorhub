import { notFound } from "next/navigation";
import { cache } from "react";
import { fetchFromApi } from "./server-api";

export function getCommunityPath(slug) {
  return `/communities/${encodeURIComponent(slug)}`;
}

// For server components. The layout, the page and its title all need the
// community, but one request is enough.
export const getCommunity = cache(async (slug) => {
  const community = await fetchFromApi(getCommunityPath(slug));
  if (!community) {
    notFound();
  }
  return community;
});

export function canModerate({ membership }) {
  return membership?.status === "active" && membership.role !== "member";
}

export function isOwner({ membership }) {
  return membership?.role === "owner";
}
