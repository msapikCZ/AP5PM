export interface SavedMatch {
  id: string;
  homeName: string;
  awayName: string;
  homeScore: number;
  awayScore: number;
  periods: number;
  overtime: boolean;
  createdAt: string;
}
