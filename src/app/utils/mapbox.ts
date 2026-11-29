export const MAPBOX_ACCESS_TOKEN =
  (import.meta.env.VITE_MAPBOX_ACCESS_TOKEN as string | undefined)?.trim() ?? '';

export const hasMapboxAccessToken = MAPBOX_ACCESS_TOKEN.length > 0;
