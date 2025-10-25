interface AppSettings {
  app: {
    name: string;
    version: string;
    theme: string;
    language: string;
  };
  features: {
    mobileBlocker: boolean;
    aiCopilot: boolean;
    multiTenancy: boolean;
    offlineMode: boolean;
  };
  cache: {
    userData: boolean;
    companyData: boolean;
    maxCacheSize: string;
  };
  session: {
    timeout: number;
    autoLogout: boolean;
    persistSession: boolean;
  };
  api: {
    retryAttempts: number;
    timeout: number;
  };
}

let settingsCache: AppSettings | null = null;

export const loadSettings = async (): Promise<AppSettings> => {
  if (settingsCache) {
    return settingsCache;
  }

  try {
    const response = await fetch('/src/data/localSettings.json');
    if (!response.ok) {
      throw new Error('Failed to load settings');
    }
    const settings = await response.json();
    settingsCache = settings;
    return settings;
  } catch (error) {
    console.warn('Failed to load local settings, using defaults', error);
    // Return default settings
    return {
      app: {
        name: 'Zenith ERP',
        version: '2.6.0',
        theme: 'default',
        language: 'en'
      },
      features: {
        mobileBlocker: true,
        aiCopilot: true,
        multiTenancy: true,
        offlineMode: false
      },
      cache: {
        userData: true,
        companyData: true,
        maxCacheSize: '50MB'
      },
      session: {
        timeout: 3600000,
        autoLogout: true,
        persistSession: true
      },
      api: {
        retryAttempts: 3,
        timeout: 30000
      }
    };
  }
};

export const getSetting = <T>(path: string): T | undefined => {
  if (!settingsCache) {
    return undefined;
  }

  const keys = path.split('.');
  let value: any = settingsCache;

  for (const key of keys) {
    if (value && typeof value === 'object' && key in value) {
      value = value[key];
    } else {
      return undefined;
    }
  }

  return value as T;
};

export const updateSetting = (path: string, value: any): void => {
  if (!settingsCache) {
    return;
  }

  const keys = path.split('.');
  let obj: any = settingsCache;

  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (!obj[key] || typeof obj[key] !== 'object') {
      obj[key] = {};
    }
    obj = obj[key];
  }

  obj[keys[keys.length - 1]] = value;

  // Save to localStorage for persistence
  localStorage.setItem('zenith_app_settings', JSON.stringify(settingsCache));
};

export const initializeSettings = async (): Promise<void> => {
  // Load settings
  await loadSettings();

  // Load from localStorage if available
  const storedSettings = localStorage.getItem('zenith_app_settings');
  if (storedSettings) {
    try {
      const parsed = JSON.parse(storedSettings);
      settingsCache = { ...settingsCache, ...parsed };
    } catch (error) {
      console.warn('Failed to parse stored settings', error);
    }
  }
};
