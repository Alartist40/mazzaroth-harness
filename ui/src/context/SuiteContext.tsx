import React, { createContext, useContext } from 'react';
import type { LangCode } from '../types';

export type SuiteTheme = 'royal' | 'cream';
export type PowerMode = 'performance' | 'field';

export interface PinnedCoords {
  lat: number;
  lon: number;
  label?: string;
}

export interface AcademySeed {
  title: string;
  content: string;
  source?: string;
}

const SHARED_TR: Record<LangCode, Record<string, string>> = {
  en: {
    back: 'Back',
    library: 'Library',
    reader: 'Reader',
    search: 'Search',
    notes: 'Notes',
    save: 'Save',
    askAi: 'Ask AI',
    aiAssistant: 'AI Assistant',
    offlineActive: 'OFFLINE NODE ACTIVE',
    readBook: 'Read Book',
    everything: 'Everything',
    loading: 'Loading',
  },
  es: {
    back: 'Volver',
    library: 'Biblioteca',
    reader: 'Lector',
    search: 'Buscar',
    notes: 'Notas',
    save: 'Guardar',
    askAi: 'Preguntar IA',
    aiAssistant: 'Asistente IA',
    offlineActive: 'NODO OFFLINE ACTIVO',
    readBook: 'Leer Libro',
    everything: 'Todo',
    loading: 'Cargando',
  },
  fr: {
    back: 'Retour',
    library: 'Bibliothèque',
    reader: 'Lecteur',
    search: 'Rechercher',
    notes: 'Notes',
    save: 'Enregistrer',
    askAi: 'Demander IA',
    aiAssistant: 'Assistant IA',
    offlineActive: 'NŒUD HORS-LIGNE ACTIF',
    readBook: 'Lire le livre',
    everything: 'Tout',
    loading: 'Chargement',
  },
  ja: {
    back: '戻る',
    library: 'ライブラリー',
    reader: 'リーダー',
    search: '検索',
    notes: 'ノート',
    save: '保存',
    askAi: 'AIに質問',
    aiAssistant: 'AIアシスタント',
    offlineActive: 'オフラインノード稼働中',
    readBook: '本を読む',
    everything: 'すべて',
    loading: '読み込み中',
  },
  ar: {
    back: 'رجوع',
    library: 'المكتبة',
    reader: 'القارئ',
    search: 'بحث',
    notes: 'ملاحظات',
    save: 'حفظ',
    askAi: 'اسأل الذكاء',
    aiAssistant: 'المساعد الذكي',
    offlineActive: 'العقدة المحلية نشطة',
    readBook: 'اقرأ الكتاب',
    everything: 'الكل',
    loading: 'جارٍ التحميل',
  },
};

export interface SuiteContextValue {
  theme: SuiteTheme;
  lang: LangCode;
  powerMode: PowerMode;
  pinnedCoords: PinnedCoords | null;
  academySeed: AcademySeed | null;
  setPinnedCoords: (c: PinnedCoords | null) => void;
  sendToAcademy: (seed: AcademySeed) => void;
  clearAcademySeed: () => void;
  tr: (key: string) => string;
}

const SuiteContext = createContext<SuiteContextValue>({
  theme: 'royal',
  lang: 'en',
  powerMode: 'performance',
  pinnedCoords: null,
  academySeed: null,
  setPinnedCoords: () => {},
  sendToAcademy: () => {},
  clearAcademySeed: () => {},
  tr: (k) => SHARED_TR.en[k] || k,
});

export const SuiteProvider: React.FC<{
  theme: SuiteTheme;
  lang: LangCode;
  powerMode?: PowerMode;
  pinnedCoords?: PinnedCoords | null;
  academySeed?: AcademySeed | null;
  setPinnedCoords?: (c: PinnedCoords | null) => void;
  sendToAcademy?: (seed: AcademySeed) => void;
  clearAcademySeed?: () => void;
  children: React.ReactNode;
}> = ({
  theme,
  lang,
  powerMode = 'performance',
  pinnedCoords = null,
  academySeed = null,
  setPinnedCoords = () => {},
  sendToAcademy = () => {},
  clearAcademySeed = () => {},
  children,
}) => {
  const tr = (key: string) => SHARED_TR[lang]?.[key] || SHARED_TR.en[key] || key;
  return (
    <SuiteContext.Provider
      value={{
        theme,
        lang,
        powerMode,
        pinnedCoords,
        academySeed,
        setPinnedCoords,
        sendToAcademy,
        clearAcademySeed,
        tr,
      }}
    >
      {children}
    </SuiteContext.Provider>
  );
};

export const useSuite = () => useContext(SuiteContext);
