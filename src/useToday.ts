import { useEffect, useState } from 'react';
import { type Day, today } from './calendar';

/** Today in the device's time zone. Moves on by itself when midnight passes or the app is reopened. */
export function useToday(): Day {
  const [day, setDay] = useState(() => today());
  useEffect(() => {
    const check = () => setDay(today());
    const timer = setInterval(check, 30_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  return day;
}
