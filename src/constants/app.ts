/** Per-app identity. Every storage key and the database name derive from this. */
export const APP_CONFIG = {
  name: 'Stash',
  storagePrefix: 'savings-goal',
  databaseName: 'savings-goal.db',
  accent: {
    light: '#059669',
    lightSoft: '#D1FAE5',
    dark: '#6EE7B7',
    darkSoft: '#0F2E24',
  },
} as const;
