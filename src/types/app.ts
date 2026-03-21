// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Werkzeuge {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    werkzeugname?: string;
    kategorie?: LookupValue;
    hersteller?: string;
    modellnummer?: string;
    seriennummer?: string;
    kaufpreis?: number;
    lagerort?: string;
    notizen?: string;
    kaufdatum?: string; // Format: YYYY-MM-DD oder ISO String
    zustand?: LookupValue;
  };
}

export interface Mitarbeiter {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    personalnummer?: string;
    abteilung?: LookupValue;
    telefon?: string;
    telefon_priv?: string;
    email?: string;
    notiz?: string;
    passfoto?: string;
  };
}

export interface Werkzeugausgabe {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    aktion?: LookupValue;
    werkzeug?: string; // applookup -> URL zu 'Werkzeuge' Record
    datum?: string; // Format: YYYY-MM-DD oder ISO String
    zustandsnotizen?: string;
    mitarbeiter?: string; // applookup -> URL zu 'Mitarbeiter' Record
  };
}

export interface Werkzeugzuweisungen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    werkzeug?: string; // applookup -> URL zu 'Werkzeuge' Record
    mitarbeiter?: string; // applookup -> URL zu 'Mitarbeiter' Record
    ausgabedatum?: string; // Format: YYYY-MM-DD oder ISO String
    geplante_rueckgabe?: string; // Format: YYYY-MM-DD oder ISO String
    rueckgabedatum?: string; // Format: YYYY-MM-DD oder ISO String
    zustand_bei_rueckgabe?: LookupValue;
    notizen?: string;
  };
}

export interface Wartungsprotokolle {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    werkzeug?: string; // applookup -> URL zu 'Werkzeuge' Record
    wartungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    wartungsart?: LookupValue;
    beschreibung?: string;
    kosten?: number;
    durchgefuehrt_von?: string;
    naechste_wartung?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export const APP_IDS = {
  WERKZEUGE: '6943fe1a9cf299c04542d81a',
  MITARBEITER: '6943fe226b7b321ece96389c',
  WERKZEUGAUSGABE: '6943fe24c3334a677d1121c8',
  WERKZEUGZUWEISUNGEN: '6943fe227792533f94ca1b2a',
  WARTUNGSPROTOKOLLE: '6943fe2366b60d9d77ff5738',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  werkzeuge: {
    kategorie: [{ key: "messwerkzeug", label: "Messwerkzeug" }, { key: "pruefgeraet", label: "Prüfgerät" }, { key: "leiter_geruest", label: "Leiter/Gerüst" }, { key: "kabel_leitungen", label: "Kabel/Leitungen" }, { key: "sonstiges", label: "Sonstiges" }, { key: "elektrowerkzeug", label: "Elektrowerkzeug" }, { key: "handwerkzeug", label: "Handwerkzeug" }],
    zustand: [{ key: "neu", label: "Neu" }, { key: "sehr_gut", label: "Sehr gut" }, { key: "gut", label: "Gut" }, { key: "befriedigend", label: "Befriedigend" }, { key: "reparaturbeduerftig", label: "Reparaturbedürftig" }, { key: "defekt", label: "Defekt" }],
  },
  mitarbeiter: {
    abteilung: [{ key: "wartung", label: "Wartung" }, { key: "kundendienst", label: "Kundendienst" }, { key: "bauleitung", label: "Bauleitung" }, { key: "lager", label: "Lager" }, { key: "elektroinstallation", label: "Elektroinstallation" }, { key: "verwaltung", label: "Verwaltung" }],
  },
  werkzeugausgabe: {
    aktion: [{ key: "ausgabe", label: "Ausgabe (Werkzeug ausgeben)" }, { key: "rueckgabe", label: "Rückgabe (Werkzeug zurücknehmen)" }],
  },
  werkzeugzuweisungen: {
    zustand_bei_rueckgabe: [{ key: "gut", label: "Gut" }, { key: "befriedigend", label: "Befriedigend" }, { key: "beschaedigt", label: "Beschädigt" }, { key: "defekt", label: "Defekt" }, { key: "sehr_gut", label: "Sehr gut" }],
  },
  wartungsprotokolle: {
    wartungsart: [{ key: "routinewartung", label: "Routinewartung" }, { key: "reparatur", label: "Reparatur" }, { key: "sicherheitspruefung", label: "Sicherheitsprüfung" }, { key: "kalibrierung", label: "Kalibrierung" }, { key: "reinigung", label: "Reinigung" }, { key: "inspektion", label: "Inspektion" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'werkzeuge': {
    'werkzeugname': 'string/text',
    'kategorie': 'lookup/select',
    'hersteller': 'string/text',
    'modellnummer': 'string/text',
    'seriennummer': 'string/text',
    'kaufpreis': 'number',
    'lagerort': 'string/text',
    'notizen': 'string/textarea',
    'kaufdatum': 'date/date',
    'zustand': 'lookup/select',
  },
  'mitarbeiter': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'personalnummer': 'string/text',
    'abteilung': 'lookup/select',
    'telefon': 'string/tel',
    'telefon_priv': 'string/tel',
    'email': 'string/email',
    'notiz': 'string/textarea',
    'passfoto': 'file',
  },
  'werkzeugausgabe': {
    'aktion': 'lookup/radio',
    'werkzeug': 'applookup/select',
    'datum': 'date/date',
    'zustandsnotizen': 'string/textarea',
    'mitarbeiter': 'applookup/select',
  },
  'werkzeugzuweisungen': {
    'werkzeug': 'applookup/select',
    'mitarbeiter': 'applookup/select',
    'ausgabedatum': 'date/date',
    'geplante_rueckgabe': 'date/date',
    'rueckgabedatum': 'date/date',
    'zustand_bei_rueckgabe': 'lookup/select',
    'notizen': 'string/textarea',
  },
  'wartungsprotokolle': {
    'werkzeug': 'applookup/select',
    'wartungsdatum': 'date/date',
    'wartungsart': 'lookup/select',
    'beschreibung': 'string/textarea',
    'kosten': 'number',
    'durchgefuehrt_von': 'string/text',
    'naechste_wartung': 'date/date',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateWerkzeuge = StripLookup<Werkzeuge['fields']>;
export type CreateMitarbeiter = StripLookup<Mitarbeiter['fields']>;
export type CreateWerkzeugausgabe = StripLookup<Werkzeugausgabe['fields']>;
export type CreateWerkzeugzuweisungen = StripLookup<Werkzeugzuweisungen['fields']>;
export type CreateWartungsprotokolle = StripLookup<Wartungsprotokolle['fields']>;