import { useState } from 'react';
import { uid } from '../lib/format';
import type { City, Trip, TripErrorCode, TripPlan, TripRequest } from '../types';
import { useLocalStorage } from './useLocalStorage';

const MAX_TRIPS = 30;
const ERROR_CODES: TripErrorCode[] = ['unavailable', 'badRequest', 'rateLimit', 'failed'];

/** Roteiros salvos no aparelho. Fica no App: trocar de aba não cancela um roteiro que está sendo montado. */
export function useTrips() {
  const [trips, setTrips] = useLocalStorage<Trip[]>('isfair:trips', []);
  /** Roteiro aberto; null = formulário */
  const [openId, setOpenId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<TripErrorCode | null>(null);

  const create = async (request: TripRequest, places?: City[]) => {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/trip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });
      const data = (await response.json().catch(() => null)) as (TripPlan & { code?: TripErrorCode }) | null;
      if (!response.ok || !data?.days) {
        setError(ERROR_CODES.find((code) => code === data?.code) ?? 'failed');
        return;
      }
      const trip: Trip = { id: uid(), createdAt: Date.now(), request, plan: data, places };
      setTrips((prev) => [trip, ...prev].slice(0, MAX_TRIPS));
      setOpenId(trip.id);
    } catch {
      setError('failed');
    } finally {
      setLoading(false);
    }
  };

  /** Muda o roteiro salvo a partir da versão mais recente dele */
  const edit = (id: string, change: (plan: TripPlan) => TripPlan) =>
    setTrips((prev) => prev.map((trip) => (trip.id === id ? { ...trip, plan: change(trip.plan) } : trip)));

  const remove = (id: string) => {
    setTrips((prev) => prev.filter((trip) => trip.id !== id));
    setOpenId(null);
  };

  return { trips, current: trips.find((trip) => trip.id === openId) ?? null, loading, error, create, open: setOpenId, edit, remove };
}

export type TripsState = ReturnType<typeof useTrips>;
