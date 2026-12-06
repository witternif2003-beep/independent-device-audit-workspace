/**
 * International post directory.
 *
 * Labels come from the public FBI legal attaché (legat) directory. They are
 * used only as node labels: no overseas post, embassy or Bureau system is
 * contacted, and no Bureau data is present here. Each post carries the same
 * declared synthetic exercise profile as a domestic node.
 */
import postsJson from "../../data/intl-posts.json" with { type: "json" };
import { FAMILIES } from "./mesh-directory.mjs";
import { h256 } from "./util.mjs";

export const INTL_VERSION = "omega.intl/2";

/* The same declared-profile derivation the domestic nodes use, seeded per post
 * so every node still carries a synthetic exercise platform profile. */
function declaredProfile(post) {
  const seed = h256(`mesh-profile|${post.id}`);
  const first = parseInt(seed.slice(0, 4), 16) % FAMILIES.length;
  const step = 1 + (parseInt(seed.slice(4, 8), 16) % (FAMILIES.length - 1));
  return [FAMILIES[first], FAMILIES[(first + step) % FAMILIES.length]];
}

export const INTL_DISCLAIMER =
  "Post names come from the public FBI legal attaché directory. The per-post platform profile and every declared forensic line are a synthetic exercise profile; no overseas post or Bureau system was contacted and nothing here is a Bureau finding.";

export const POSTS = postsJson.posts.map((post, index) => ({
  ...post,
  index,
  scope: "INTERNATIONAL",
  station: `${post.city}, ${post.country}`,
  profile: declaredProfile(post),
}));

export function postCount() {
  return POSTS.length;
}

export function posts() {
  return POSTS.map(({ id, city, country, region, station, index }) => ({ id, city, country, region, station, index }));
}

export function postById(id) {
  return POSTS.find((post) => post.id === String(id).toUpperCase()) ?? null;
}
