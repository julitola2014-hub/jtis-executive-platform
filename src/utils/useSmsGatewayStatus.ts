import { useEffect, useState } from 'react';
import { fetchSmsGatewayStatus } from './smsService';

/** True when the SERVER reports a live Termii gateway; false means simulation mode (nothing is sent). */
export function useSmsGatewayStatus(): boolean {
  const [isConfigured, setIsConfigured] = useState(false);
  useEffect(() => {
    let alive = true;
    fetchSmsGatewayStatus().then((s) => { if (alive) setIsConfigured(s.isConfigured); });
    return () => { alive = false; };
  }, []);
  return isConfigured;
}
