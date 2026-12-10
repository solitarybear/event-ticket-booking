const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export const formatPrice = (amount: number) => money.format(amount);

export function dateParts(iso: string) {
  const d = new Date(iso);
  return {
    weekday: d.toLocaleDateString('en-IN', { weekday: 'short' }),
    day: d.getDate(),
    month: d.toLocaleDateString('en-IN', { month: 'short' }),
    time: d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }),
    full: d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
  };
}

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** For <input type="datetime-local">, which wants local time without a zone. */
export function toLocalInput(iso: string) {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
