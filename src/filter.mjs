export function matchesListing(listing, query, category) {
  if (category && listing.category !== category) return false;
  const searchable = [
    listing.title,
    listing.category,
    listing.organization,
    listing.summary,
    listing.audience,
    listing.location,
    listing.format,
    ...(listing.tags || []),
  ]
    .join(" ")
    .toLowerCase();
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((word) => searchable.includes(word));
}
