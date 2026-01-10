import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';

interface SiteSettings {
  site_name: string;
  site_description: string;
  site_logo: string;
  site_logo_style: 'icon_name' | 'icon_only';
  site_favicon: string;
  contact_email: string;
}

interface SiteSettingsContextType {
  settings: SiteSettings;
  isLoading: boolean;
  refreshSettings: () => Promise<void>;
  getImageUrl: (url: string) => string;
}

// Hardcoded default settings
const defaultSettings: SiteSettings = {
  site_name: 'Admin Panel',
  site_description: 'Admin Panel Starterkit',
  site_logo: '',
  site_logo_style: 'icon_name',
  site_favicon: '',
  contact_email: 'admin@example.com',
};

const SiteSettingsContext = createContext<SiteSettingsContextType | undefined>(undefined);

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [settings] = useState<SiteSettings>(defaultSettings);
  const [isLoading, setIsLoading] = useState(true);

  const getImageUrl = (url: string) => {
    if (!url) return '';
    return url;
  };

  const refreshSettings = async () => {
    // TODO: Replace with API call when backend is ready
    // const response = await axios.get(`${API_URL}/settings/public`);
    // setSettings(response.data.data?.general || defaultSettings);
  };

  useEffect(() => {
    // Simulate loading
    setIsLoading(false);
  }, []);

  useEffect(() => {
    document.title = `${settings.site_name} Admin`;
  }, [settings.site_name]);

  return (
    <SiteSettingsContext.Provider value={{ settings, isLoading, refreshSettings, getImageUrl }}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings() {
  const context = useContext(SiteSettingsContext);
  if (context === undefined) {
    throw new Error('useSiteSettings must be used within a SiteSettingsProvider');
  }
  return context;
}
