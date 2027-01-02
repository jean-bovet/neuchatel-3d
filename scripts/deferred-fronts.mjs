const allowed = ['draw', 'far', 'light', 'facade', 'limestone', 'target'];

/** The fronts whose drawing code can wait for the nearby script, with what the
 * startup script must still know about each. `sites` holds every place, with or
 * without a view. A target in range at opening would make every phone download
 * the nearby script before the visitor moves, so those fronts stay at startup. */
export function deferredFronts(sites, own, [x, y, z], radius) {
 const fronts = {};
 for (const [id, place] of Object.entries(own)) {
  if (!place.facade || !place.far) continue;
  const {target} = sites.find(site => site.id === id);
  const [a, b, c] = target;
  if (Math.hypot(x - a, y - b, z - c) < radius) continue;
  // Keep startup hooks such as signs and grading with their generator.
  if (!Object.keys(place).every(key => allowed.includes(key))) continue;
  fronts[id] = {...(place.limestone && {limestone: true}), ...(place.target && {target})};
 }
 return fronts;
}
