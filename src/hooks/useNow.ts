import { useEffect, useState } from 'react'

/**
 * Relógio compartilhado pelas telas do pátio: a permanência e o valor a pagar
 * são derivados de `entryAt` → agora, então precisam de um tique periódico.
 */
export function useNow(intervalMs = 30000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}
