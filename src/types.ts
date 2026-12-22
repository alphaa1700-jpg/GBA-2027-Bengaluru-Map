export type Ward = {
  id: string; corporation: string; corporationName: string; wardNumber: number; wardName: string;
  reservation: string; womenReserved: boolean; assemblyConstituency: string | null;
  population2011: number | null; households: number | null; houses: number | null; areaSqKm: number | null;
  localities: string[]; dataSource: string;
};
