import { useEffect, useState } from 'react';
import { fetchStatementDays, StatementDays } from '../services/familySettingsApi';

/** Module-level cached fetch (see familySettingsApi) — safe to call from many components. */
export function useStatementDays(): StatementDays {
  const [statementDays, setStatementDays] = useState<StatementDays>({});

  useEffect(() => {
    let alive = true;
    fetchStatementDays().then((days) => {
      if (alive) setStatementDays(days);
    });
    return () => {
      alive = false;
    };
  }, []);

  return statementDays;
}
