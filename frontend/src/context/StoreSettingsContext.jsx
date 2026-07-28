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
        const response = await api.get('/store-settings');
        const data = response.data || {};

        let trustIndicators;
        try {
          const parsed = JSON.parse(data.trust_indicators || '[]');
          trustIndicators = Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
        } catch (_) {
          trustIndicators = null;
        }

        setSettings({
          // Repassa TODOS os campos vindos da API (store_name, store_cnpj,
          // store_address, store_email, store_phone, store_whatsapp...).
          // Antes só os quatro campos abaixo eram expostos, então quem lia
          // `settings.store_phone` recebia undefined e caía no valor fixo do
          // código — alterar o telefone no admin não surtia efeito. As páginas
          // legais também dependem desses dados para não duplicar CNPJ e
          // endereço em texto solto.
          ...data,
          pixDiscount: parseFloat(data.pixDiscount || 5),
          installmentDivider: parseFloat(data.installmentDivider || 65),
          trust_strip_items: data.trust_strip_items || null,
          trust_indicators: trustIndicators,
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
