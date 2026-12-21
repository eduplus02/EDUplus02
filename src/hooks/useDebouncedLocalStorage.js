import { useEffect } from 'react';

export function useDebouncedLocalStorage(key, value, delay = 500) {
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (err) {
        if (err?.name === 'QuotaExceededError' || err?.code === 22) {
          console.error('LocalStorage kotası aşıldı:', err);
          alert(
            '⚠️ Tarayıcı depolama alanı doldu!\n\n' +
            'Bazı veriler kaydedilemedi. Lütfen:\n' +
            '• Gereksiz dosya eklerini silin\n' +
            '• Veya "Demo Verilerini Sıfırla" butonunu kullanın\n\n' +
            'Kalıcı çözüm için Faz 3\'te veritabanı entegrasyonu yapılacak.'
          );
        } else {
          console.error('LocalStorage yazma hatası:', err);
        }
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [key, value, delay]);
}
