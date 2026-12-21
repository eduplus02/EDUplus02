export const DEFAULT_BRANDING = {
  primaryColor: '#4f46e5', // Indigo 600
  secondaryColor: '#10b981', // Emerald 500
  bgBaseColor: '#060913', // Ana sayfa arka planı
  sidebarColor: '#080c18', // Sol menü & üst bar arka planı
  cardColor: '#0b1020', // Kartların arka planı
  bgPattern: 'none', // 'none' | 'dots' | 'grid' | 'aurora' | 'mesh'
  bgImage: '', // Base64 veya URL arka plan fotoğrafı
  bgOverlayOpacity: 0.85, // Arka plan fotoğrafı karartma oranı (0.35 - 0.96)
  logoImage: '', // Base64 veya URL kurum logosu
  logoShape: 'rounded', // 'rounded' | 'circle' | 'wide'
  portalBadgeText: '', // İsteğe bağlı alt slogan / etiket
};

export const THEME_PRESETS = [
  {
    id: 'midnight-indigo',
    name: 'Gece İndigo (Varsayılan)',
    primaryColor: '#4f46e5',
    secondaryColor: '#10b981',
    bgBaseColor: '#060913',
    sidebarColor: '#080c18',
    cardColor: '#0b1020',
    bgPattern: 'none',
  },
  {
    id: 'emerald-academy',
    name: 'Zümrüt Akademi',
    primaryColor: '#059669',
    secondaryColor: '#38bdf8',
    bgBaseColor: '#04100d',
    sidebarColor: '#061713',
    cardColor: '#091f1a',
    bgPattern: 'aurora',
  },
  {
    id: 'royal-crimson',
    name: 'Bordo & Altın Prestij',
    primaryColor: '#be123c',
    secondaryColor: '#f59e0b',
    bgBaseColor: '#11060b',
    sidebarColor: '#180910',
    cardColor: '#210d16',
    bgPattern: 'mesh',
  },
  {
    id: 'ocean-sapphire',
    name: 'Safir & Turkuaz Kampüs',
    primaryColor: '#0284c7',
    secondaryColor: '#22d3ee',
    bgBaseColor: '#050d18',
    sidebarColor: '#081322',
    cardColor: '#0c1b2e',
    bgPattern: 'grid',
  },
  {
    id: 'obsidian-gold',
    name: 'Antrasit & Kehribar',
    primaryColor: '#d97706',
    secondaryColor: '#34d399',
    bgBaseColor: '#09090b',
    sidebarColor: '#101013',
    cardColor: '#16161a',
    bgPattern: 'dots',
  },
  {
    id: 'violet-nebula',
    name: 'Mor & Orkide Stüdyo',
    primaryColor: '#7c3aed',
    secondaryColor: '#ec4899',
    bgBaseColor: '#090614',
    sidebarColor: '#0e091f',
    cardColor: '#150e2b',
    bgPattern: 'aurora',
  },
];

export function hexToRgbString(hex, fallback = '79, 70, 229') {
  if (!hex || typeof hex !== 'string') return fallback;
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (full.length !== 6) return fallback;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return fallback;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `${r}, ${g}, ${b}`;
}

export function resolveInstitutionBranding(institution) {
  return {
    ...DEFAULT_BRANDING,
    ...(institution?.branding || {}),
  };
}

export function buildBackgroundStyle(branding) {
  const b = { ...DEFAULT_BRANDING, ...(branding || {}) };
  const primaryRgb = hexToRgbString(b.primaryColor, '79, 70, 229');
  const secondaryRgb = hexToRgbString(b.secondaryColor, '16, 185, 129');
  const baseRgb = hexToRgbString(b.bgBaseColor, '6, 9, 19');

  if (b.bgImage) {
    const alpha = Math.min(0.96, Math.max(0.3, Number(b.bgOverlayOpacity) || 0.85));
    return {
      backgroundColor: b.bgBaseColor,
      backgroundImage: `linear-gradient(rgba(${baseRgb}, ${alpha}), rgba(${baseRgb}, ${Math.min(
        0.98,
        alpha + 0.05
      )})), url("${b.bgImage}")`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundAttachment: 'fixed',
    };
  }

  switch (b.bgPattern) {
    case 'dots':
      return {
        backgroundColor: b.bgBaseColor,
        backgroundImage: `radial-gradient(rgba(${primaryRgb}, 0.22) 1px, transparent 1px)`,
        backgroundSize: '20px 20px',
      };
    case 'grid':
      return {
        backgroundColor: b.bgBaseColor,
        backgroundImage: `linear-gradient(to right, rgba(${primaryRgb}, 0.1) 1px, transparent 1px), linear-gradient(to bottom, rgba(${primaryRgb}, 0.1) 1px, transparent 1px)`,
        backgroundSize: '32px 32px',
      };
    case 'aurora':
      return {
        backgroundColor: b.bgBaseColor,
        backgroundImage: `radial-gradient(circle at 15% 15%, rgba(${primaryRgb}, 0.25), transparent 45%), radial-gradient(circle at 85% 20%, rgba(${secondaryRgb}, 0.16), transparent 40%), radial-gradient(circle at 50% 90%, rgba(${primaryRgb}, 0.14), transparent 50%)`,
      };
    case 'mesh':
      return {
        backgroundColor: b.bgBaseColor,
        backgroundImage: `linear-gradient(135deg, rgba(${primaryRgb}, 0.18) 0%, transparent 45%, rgba(${secondaryRgb}, 0.14) 100%)`,
      };
    default:
      return {
        backgroundColor: b.bgBaseColor,
      };
  }
}

/**
 * Yüklenen fotoğrafı otomatik yeniden boyutlandırıp sıkıştırarak
 * LocalStorage kotasını aşmadan Data URL (Base64) döndürür.
 */
export function compressImageFile(file, { maxWidth = 1280, maxHeight = 1280, quality = 0.82 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Lütfen geçerli bir görsel dosyası (PNG, JPG, WEBP, SVG) seçin.'));
      return;
    }

    // SVG dosyalarını doğrudan DataURL olarak oku
    if (file.type === 'image/svg+xml') {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('SVG dosyası okunamadı.'));
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(event.target?.result || ''));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        // Şeffaflık korunması için PNG/WebP desteği
        const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const dataUrl =
          outputMime === 'image/png'
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Görsel işlenirken hata oluştu.'));
      img.src = String(event.target?.result || '');
    };
    reader.onerror = () => reject(new Error('Dosya okunamadı.'));
    reader.readAsDataURL(file);
  });
}
