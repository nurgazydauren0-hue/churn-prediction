'use client';

import { useEffect, useState } from 'react';
import { decodeCustomers } from './customers';

// Таблица клиентов (~0,5 МБ) грузится только там, где она нужна, и один раз
let request = null;

export function loadCustomers() {
  if (!request) {
    request = fetch('/data/customers.json')
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(decodeCustomers)
      .catch(err => {
        request = null;
        throw err;
      });
  }
  return request;
}

export function useCustomers(enabled = true) {
  const [state, setState] = useState({ rows: null, error: null });
  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    loadCustomers().then(
      rows => alive && setState({ rows, error: null }),
      error => alive && setState({ rows: null, error }),
    );
    return () => { alive = false; };
  }, [enabled]);
  return state;
}
