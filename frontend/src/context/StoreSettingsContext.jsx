import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const StoreSettingsContext = createContext();

export function StoreSettingsProvider({ children }) {
  const [settings, setSettings] = useState({
    pixDiscount: 5,
    installmentDivider: 65,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await api.get('/api/store-settings');
        setSettings({
          pixDiscount: parseFloat(response.data.pixDiscount || 5),
          installmentDivider: parseFloat(response.data.installmentDivider || 65),
        });
      } catch (error) {
        console.warn('Failed to fetch store settings, using defaults:', error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  return (
    <StoreSettingsContext.Provider value={{ settings, loading }}>
      {children}
    </StoreSettingsContext.Provider>
  );
}

export function useStoreSettings() {
  const context = useContext(StoreSettingsContext);
  if (!context) {
    throw new Error('useStoreSettings must be used within StoreSettingsProvider');
  }
  return context;
}
