import { useTranslation } from 'react-i18next'
import Badge from '@/components/ui/Badge'
import type { SubscriberStatus } from '@/data/query'

const COLOR: Record<SubscriberStatus, 'success' | 'warning' | 'error' | 'gray'> = {
  'em-dia': 'success',
  'a-vencer': 'warning',
  vencido: 'error',
  inativo: 'gray',
}

/** Situação da mensalidade — derivada de `paidMonths` + dia de vencimento. */
export default function StatusPill({ status }: { status: SubscriberStatus }) {
  const { t } = useTranslation()
  return (
    <Badge color={COLOR[status]} dot>
      {t(`subscriberStatus.${status}`)}
    </Badge>
  )
}
