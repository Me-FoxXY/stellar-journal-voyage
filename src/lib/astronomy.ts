import { BY_ID } from "@/data/celestial";

export interface CosmicDistanceResult {
  bodyAName: string;
  bodyBName: string;
  distanceAU: string;
  distanceKm: string;
  lightTime: string;
  voyagerTime: string;
  scaleNote: string;
}

// Approximate semi-major axis in AU for solar system bodies
const AU_MAP: Record<string, number> = {
  sun: 0,
  mercury: 0.387,
  venus: 0.723,
  earth: 1.0,
  moon: 1.00257, // relative to sun
  mars: 1.524,
  ceres: 2.767,
  jupiter: 5.204,
  saturn: 9.582,
  uranus: 19.22,
  neptune: 30.05,
  pluto: 39.48,
  halley: 17.8,
  betelgeuse: 40600000, // 642.5 ly ~ 40.6M AU
  sirius: 544000,       // 8.6 ly ~ 544k AU
  "black-hole": 1686000000, // 26,670 ly ~ 1.68B AU
};

export function calculateCosmicDistance(idA: string, idB: string): CosmicDistanceResult | null {
  const a = BY_ID[idA];
  const b = BY_ID[idB];
  if (!a || !b) return null;

  // Check if Earth <-> Moon direct special case
  if ((idA === "earth" && idB === "moon") || (idA === "moon" && idB === "earth")) {
    return {
      bodyAName: a.name,
      bodyBName: b.name,
      distanceAU: "0.00257 AU",
      distanceKm: "384,400 km",
      lightTime: "1.28 light-seconds",
      voyagerTime: "9.4 hours (at 17 km/s)",
      scaleNote: "Lunar orbital distance; easily traversed by Apollo missions.",
    };
  }

  const auA = AU_MAP[idA] ?? (a.orbitRadius ? a.orbitRadius * 0.1 : 10);
  const auB = AU_MAP[idB] ?? (b.orbitRadius ? b.orbitRadius * 0.1 : 10);

  // Mean orbital distance separation
  const deltaAU = Math.abs(auA - auB) || 0.1;
  const km = deltaAU * 149597870.7;

  let distanceAUStr = `${deltaAU.toFixed(2)} AU`;
  let distanceKmStr = "";
  if (km > 1e12) {
    distanceKmStr = `${(km / 1e12).toFixed(2)} Trillion km`;
  } else if (km > 1e9) {
    distanceKmStr = `${(km / 1e9).toFixed(2)} Billion km`;
  } else if (km > 1e6) {
    distanceKmStr = `${(km / 1e6).toFixed(1)} Million km`;
  } else {
    distanceKmStr = `${km.toLocaleString()} km`;
  }

  // Light travel time (c = 299,792 km/s)
  const seconds = km / 299792.458;
  let lightTimeStr = "";
  if (seconds > 31536000) {
    const ly = seconds / 31536000;
    lightTimeStr = `${ly.toFixed(1)} light-years`;
    distanceAUStr = `${ly.toFixed(1)} LY (${distanceAUStr})`;
  } else if (seconds > 3600) {
    lightTimeStr = `${(seconds / 3600).toFixed(1)} light-hours`;
  } else if (seconds > 60) {
    lightTimeStr = `${(seconds / 60).toFixed(1)} light-minutes`;
  } else {
    lightTimeStr = `${seconds.toFixed(1)} light-seconds`;
  }

  // Voyager 1 flight duration at 17 km/s
  const voyagerSeconds = km / 17;
  const voyagerYears = voyagerSeconds / (365.25 * 86400);
  let voyagerStr = "";
  if (voyagerYears > 1000) {
    voyagerStr = `${Math.round(voyagerYears).toLocaleString()} years`;
  } else if (voyagerYears >= 1) {
    voyagerStr = `${voyagerYears.toFixed(1)} years`;
  } else {
    const days = voyagerSeconds / 86400;
    voyagerStr = `${Math.round(days)} days`;
  }

  return {
    bodyAName: a.name,
    bodyBName: b.name,
    distanceAU: distanceAUStr,
    distanceKm: distanceKmStr,
    lightTime: lightTimeStr,
    voyagerTime: `${voyagerStr} (at 17 km/s)`,
    scaleNote: `Mean separation across respective heliocentric orbits.`,
  };
}
