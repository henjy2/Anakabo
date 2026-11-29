import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cleanFavorite,
  cleanPreferences,
  cleanRoute,
} from '../supabase/functions/server/validation.ts';

test('cleanPreferences accepts known values and removes unknown keys', () => {
  assert.deepEqual(
    cleanPreferences({
      homeAddress: 'Pòtoprens',
      avoidTolls: true,
      preferredModes: ['car', 'bike'],
      role: 'admin',
    }),
    {
      homeAddress: 'Pòtoprens',
      avoidTolls: true,
      preferredModes: ['car', 'bike'],
    },
  );
});

test('cleanPreferences rejects malformed values', () => {
  assert.equal(cleanPreferences({ avoidTolls: 'yes' }), null);
  assert.equal(cleanPreferences({ theme: 'midnight' }), null);
  assert.equal(cleanPreferences({ preferredModes: ['teleportation'] }), null);
  assert.equal(cleanPreferences({ appSettings: ['not-an-object'] }), null);
  assert.equal(cleanPreferences({ appSettings: { mapAlerts: { accidents: { show: 'yes', alert: true } } } }), null);
});

test('cleanPreferences accepts structured appSettings', () => {
  assert.deepEqual(
    cleanPreferences({
      selectedLanguage: 'fr',
      voiceGuidance: true,
      units: 'metric',
      appSettings: {
        preventAutoLock: false,
        guidanceVolume: 80,
        darkMode: 'night',
        enabledTransportModes: ['car', 'bike'],
        mapAlerts: {
          accidents: { show: true, alert: false },
        },
      },
    }),
    {
      selectedLanguage: 'fr',
      voiceGuidance: true,
      units: 'metric',
      appSettings: {
        preventAutoLock: false,
        guidanceVolume: 80,
        darkMode: 'night',
        enabledTransportModes: ['car', 'bike'],
        mapAlerts: {
          accidents: { show: true, alert: false },
        },
      },
    },
  );
});

test('cleanRoute normalizes a valid route', () => {
  assert.deepEqual(
    cleanRoute({
      origin: '  Dakar ',
      destination: 'Thiès  ',
      mode: 'car',
      duration: 58,
      distance: 71.2,
      startedAt: '2026-11-24T08:15:00.000Z',
      trafficLevel: 'unknown',
      trafficZones: [],
      sessionId: 'must-not-be-stored',
    }),
    {
      origin: 'Dakar',
      destination: 'Thiès',
      mode: 'car',
      duration: 58,
      distance: 71.2,
      startedAt: '2026-11-24T08:15:00.000Z',
      trafficLevel: 'unknown',
      trafficZones: [],
    },
  );
});

test('cleanRoute rejects invalid and non-finite route values', () => {
  assert.equal(cleanRoute({ origin: '', destination: 'B', mode: 'car' }), null);
  assert.equal(cleanRoute({ origin: 'A', destination: 'B', mode: 'warp' }), null);
  assert.equal(cleanRoute({ origin: 'A', destination: 'B', mode: 'car', distance: Number.NaN }), null);
  assert.equal(cleanRoute({ origin: 'A', destination: 'B', mode: 'car', duration: -1 }), null);
});

test('cleanFavorite accepts places and validated routes', () => {
  assert.deepEqual(
    cleanFavorite({
      kind: 'place',
      label: 'Parking République',
      category: 'Parking',
      coords: [2.36, 48.86],
      ignored: true,
    }),
    {
      kind: 'place',
      label: 'Parking République',
      category: 'Parking',
      coords: [2.36, 48.86],
    },
  );
  assert.equal(cleanFavorite({ kind: 'route', label: 'Maison', category: 'Trajet' }), null);
  assert.equal(cleanFavorite({ kind: 'place', label: '', category: 'Parking' }), null);
});
