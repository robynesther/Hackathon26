/** Lo mínimo que la isla necesita de cada universidad y club (viene del repo al compilar). */
export interface UniOption {
  id: string;
  short: string;
  name: string;
}

export interface ClubOption {
  id: string;
  name: string;
  /** Sigla de su universidad. */
  uni: string;
}
