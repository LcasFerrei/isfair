import type { TripActivity, TripDay, TripPeriod, TripPlan } from '../types';

export const MAX_ACTIVITIES_PER_DAY = 15;

/** Começo de cada período; quem não tem horário fica antes dos que têm, dentro do período */
const PERIOD_START: Record<TripPeriod, string> = { morning: '00:00', afternoon: '12:00', evening: '18:00' };

/** "14:30" → tarde */
export const periodOfTime = (time: string): TripPeriod =>
  time < PERIOD_START.afternoon ? 'morning' : time < PERIOD_START.evening ? 'afternoon' : 'evening';

const orderOf = (activity: TripActivity) => activity.time || PERIOD_START[activity.period];

const sorted = (activities: TripActivity[]) =>
  [...activities].sort((a, b) => (orderOf(a) < orderOf(b) ? -1 : orderOf(a) > orderOf(b) ? 1 : 0));

const withDay = (plan: TripPlan, index: number, change: (day: TripDay) => TripDay): TripPlan => ({
  ...plan,
  days: plan.days.map((day, i) => (i === index ? change(day) : day)),
});

/** Onde está um passeio; index null = ainda não existe */
export interface ActivitySpot {
  day: number;
  index: number | null;
}

export function removeActivity(plan: TripPlan, { day, index }: ActivitySpot): TripPlan {
  return withDay(plan, day, (d) => ({ ...d, activities: d.activities.filter((_, i) => i !== index) }));
}

/** Adiciona ou altera um passeio, que pode mudar de dia. Os do dia ficam em ordem de horário. */
export function saveActivity(plan: TripPlan, spot: ActivitySpot, day: number, activity: TripActivity): TripPlan {
  if (spot.index !== null && spot.day === day) {
    return withDay(plan, day, (d) => ({ ...d, activities: sorted(d.activities.map((a, i) => (i === spot.index ? activity : a))) }));
  }
  const without = spot.index === null ? plan : removeActivity(plan, spot);
  return withDay(without, day, (d) => ({ ...d, activities: sorted([...d.activities, activity]) }));
}

export const saveDay = (plan: TripPlan, index: number, patch: Pick<TripDay, 'title' | 'food' | 'transport'>): TripPlan =>
  withDay(plan, index, (day) => ({ ...day, ...patch }));
