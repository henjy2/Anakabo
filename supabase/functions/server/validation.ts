const ROUTE_MODES = new Set([
  "car", "pedestrian", "transit", "scooter", "carpool", "motorcycle",
  "taxi", "delivery", "bike", "tourist", "parent", "boat", "plane",
  "helicopter", "horse",
]);

const PREFERENCE_KEYS = new Set([
  "homeAddress", "workAddress", "avoidTolls", "avoidHighways",
  "avoidDifficultIntersections", "avoidFerries", "preferredModes",
  "voiceGuidance", "trafficAlerts", "accidentAlerts", "constructionAlerts",
  "policeAlerts", "speedCameraAlerts", "theme", "units", "selectedCountry",
  "selectedLanguage", "appSettings",
]);

function isValidAlertRecord(value: unknown): boolean {
  if (!isPlainObject(value)) return false;
  const entries = Object.entries(value);
  if (entries.length > 50) return false;
  return entries.every(([, item]) =>
    isPlainObject(item)
    && typeof item.show === "boolean"
    && typeof item.alert === "boolean"
  );
}

function cleanAppSettings(value: unknown): Record<string, unknown> | null {
  if (!isPlainObject(value)) return null;
  const entries = Object.entries(value);
  if (entries.length > 80) return null;
  const clean: Record<string, unknown> = {};

  for (const [key, entry] of entries) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
    if (typeof entry === "boolean") {
      clean[key] = entry;
    } else if (typeof entry === "number" && Number.isFinite(entry)) {
      clean[key] = entry;
    } else if (typeof entry === "string" && entry.length <= 200) {
      clean[key] = entry;
    } else if (
      Array.isArray(entry)
      && entry.length <= 30
      && entry.every((item) => typeof item === "string" && item.length <= 80)
    ) {
      clean[key] = entry;
    } else if (isValidAlertRecord(entry)) {
      clean[key] = entry;
    } else {
      return null;
    }
  }
  return clean;
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export function cleanPreferences(value: unknown): Record<string, unknown> | null {
  if (!isPlainObject(value)) return null;
  const clean: Record<string, unknown> = {};

  for (const [key, entry] of Object.entries(value)) {
    if (!PREFERENCE_KEYS.has(key)) continue;
    if (
      ["homeAddress", "workAddress", "selectedCountry", "selectedLanguage"].includes(key)
      && (typeof entry !== "string" || entry.length > 500)
    ) return null;
    if (
      ["avoidTolls", "avoidHighways", "avoidDifficultIntersections", "avoidFerries",
       "voiceGuidance", "trafficAlerts", "accidentAlerts", "constructionAlerts",
       "policeAlerts", "speedCameraAlerts"].includes(key)
      && typeof entry !== "boolean"
    ) return null;
    if (key === "theme" && !["light", "dark", "auto"].includes(String(entry))) return null;
    if (key === "units" && !["metric", "imperial"].includes(String(entry))) return null;
    if (
      key === "preferredModes"
      && (!Array.isArray(entry) || entry.length > 15
        || entry.some((mode) => typeof mode !== "string" || !ROUTE_MODES.has(mode)))
    ) return null;
    if (key === "appSettings") {
      const cleaned = cleanAppSettings(entry);
      if (!cleaned) return null;
      clean[key] = cleaned;
      continue;
    }
    clean[key] = entry;
  }
  return clean;
}

export function cleanRoute(value: unknown) {
  if (!isPlainObject(value)) return null;
  const {
    origin, destination, mode, duration, distance, country, language,
    startedAt, trafficDelayMinutes, trafficLevel, trafficZones,
  } = value;
  if (
    typeof origin !== "string" || !origin.trim() || origin.length > 500
    || typeof destination !== "string" || !destination.trim() || destination.length > 500
    || typeof mode !== "string" || !ROUTE_MODES.has(mode)
  ) return null;
  if (duration !== undefined && (typeof duration !== "number" || !Number.isFinite(duration) || duration < 0)) return null;
  if (distance !== undefined && (typeof distance !== "number" || !Number.isFinite(distance) || distance < 0)) return null;
  if (country !== undefined && (typeof country !== "string" || country.length > 10)) return null;
  if (language !== undefined && (typeof language !== "string" || language.length > 20)) return null;
  if (startedAt !== undefined && (typeof startedAt !== "string" || startedAt.length > 40)) return null;
  if (
    trafficDelayMinutes !== undefined
    && (typeof trafficDelayMinutes !== "number" || !Number.isFinite(trafficDelayMinutes) || trafficDelayMinutes < 0)
  ) return null;
  if (
    trafficLevel !== undefined
    && !["unknown", "low", "moderate", "heavy"].includes(String(trafficLevel))
  ) return null;
  if (
    trafficZones !== undefined
    && (!Array.isArray(trafficZones) || trafficZones.length > 20
      || trafficZones.some(zone => typeof zone !== "string" || zone.length > 120))
  ) return null;

  return {
    origin: origin.trim(),
    destination: destination.trim(),
    mode,
    ...(duration === undefined ? {} : { duration }),
    ...(distance === undefined ? {} : { distance }),
    ...(country === undefined ? {} : { country }),
    ...(language === undefined ? {} : { language }),
    ...(startedAt === undefined ? {} : { startedAt }),
    ...(trafficDelayMinutes === undefined ? {} : { trafficDelayMinutes }),
    ...(trafficLevel === undefined ? {} : { trafficLevel }),
    ...(trafficZones === undefined ? {} : { trafficZones }),
  };
}

export function cleanFavorite(value: unknown) {
  if (!isPlainObject(value)) return null;
  const { kind, label, category, coords, route } = value;
  if (!["place", "route"].includes(String(kind))) return null;
  if (typeof label !== "string" || !label.trim() || label.length > 500) return null;
  if (typeof category !== "string" || !category.trim() || category.length > 80) return null;
  if (
    coords !== undefined
    && (!Array.isArray(coords) || coords.length !== 2
      || coords.some(coordinate => typeof coordinate !== "number" || !Number.isFinite(coordinate)))
  ) return null;
  const cleanRouteValue = route === undefined ? undefined : cleanRoute(route);
  if (kind === "route" && !cleanRouteValue) return null;
  return {
    kind,
    label: label.trim(),
    category: category.trim(),
    ...(coords === undefined ? {} : { coords }),
    ...(cleanRouteValue === undefined ? {} : { route: cleanRouteValue }),
  };
}
