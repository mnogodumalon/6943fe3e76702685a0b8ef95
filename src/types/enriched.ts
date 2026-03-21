import type { Wartungsprotokolle, Werkzeugausgabe, Werkzeugzuweisungen } from './app';

export type EnrichedWerkzeugausgabe = Werkzeugausgabe & {
  werkzeugName: string;
  mitarbeiterName: string;
};

export type EnrichedWerkzeugzuweisungen = Werkzeugzuweisungen & {
  werkzeugName: string;
  mitarbeiterName: string;
};

export type EnrichedWartungsprotokolle = Wartungsprotokolle & {
  werkzeugName: string;
};
