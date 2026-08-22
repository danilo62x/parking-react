import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useParkingStore } from '@/stores/parking'
import { useDeskStore } from '@/stores/desk'
import { useUiStore } from '@/stores/ui'
import {
  CASH_METHODS,
  cashSummary,
  closedTickets,
  lotById,
  movesOfDay,
  revenueOfDay,
  revenueSeries,
  ticketById,
} from '@/data/query'
import { formatCurrency, formatTime } from '@/lib/format'
import { METHOD_ICON } from '@/lib/parking'
import type { CashKind, PayMethod } from '@/data/types'
import PageHeader from '@/components/app/PageHeader'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import ModalBase from '@/components/ui/ModalBase'
import Tabs from '@/components/ui/Tabs'
import KpiCard from '@/components/pk/KpiCard'
import PlateTag from '@/components/pk/PlateTag'
import NoteText from '@/components/pk/NoteText'

export default function CashPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('cash.title'))

  const lots = useParkingStore((s) => s.lots)
  const cash = useParkingStore((s) => s.cash)
  const tickets = useParkingStore((s) => s.tickets)
  const addCashMove = useParkingStore((s) => s.addCashMove)
  const lotId = useDeskStore((s) => s.lotId)
  const notifySuccess = useUiStore((s) => s.notifySuccess)
  const notifyError = useUiStore((s) => s.notifyError)

  const [tab, setTab] = useState(0)
  const [moveKind, setMoveKind] = useState<CashKind | null>(null)
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<PayMethod>('dinheiro')
  const [note, setNote] = useState('')
  const [closed, setClosed] = useState(false)

  const lot = lotById(lots, lotId)
  const money = (v: number) => formatCurrency(v, i18n.language)

  const todayMoves = useMemo(() => movesOfDay(cash, lotId), [cash, lotId])
  const summary = useMemo(() => cashSummary(todayMoves, closedTickets(tickets, lotId)), [todayMoves, tickets, lotId])
  const history = useMemo(() => revenueSeries(tickets, lotId, 7).reverse(), [tickets, lotId])

  function submitMove() {
    const value = Number(amount.replace(',', '.'))
    if (!Number.isFinite(value) || value === 0) {
      notifyError(t('cash.invalidAmount'))
      return
    }
    addCashMove({ lotId, kind: moveKind ?? 'sangria', amount: value, method, note })
    notifySuccess(moveKind === 'sangria' ? t('cash.withdrawalDone', { value: money(Math.abs(value)) }) : t('cash.adjustDone'))
    setMoveKind(null)
    setAmount('')
    setNote('')
  }

  const movesTable = (
    <div className="surface-card overflow-hidden rounded-2xl border">
      {todayMoves.length === 0 ? (
        <EmptyState icon="cash-register" title={t('cash.emptyTitle')} description={t('cash.emptyDesc')} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead>
              <tr className="border-b border-themed text-xs text-muted uppercase">
                <th className="px-4 py-3 font-medium">{t('cash.time')}</th>
                <th className="px-4 py-3 font-medium">{t('cash.kind')}</th>
                <th className="px-4 py-3 font-medium">{t('cash.method')}</th>
                <th className="px-4 py-3 font-medium">{t('cash.origin')}</th>
                <th className="px-4 py-3 text-right font-medium">{t('cash.amount')}</th>
              </tr>
            </thead>
            <tbody>
              {todayMoves.map((move) => {
                const ticket = move.ticketId ? ticketById(tickets, move.ticketId) : undefined
                return (
                  <tr key={move.id} className="border-b border-themed last:border-0">
                    <td className="px-4 py-3 text-body">{formatTime(move.at, i18n.language)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                          move.kind === 'entrada'
                            ? 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500'
                            : move.kind === 'sangria'
                              ? 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500'
                              : 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500'
                        }`}
                      >
                        {t(`cash.kinds.${move.kind}`)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-body">
                        <IconBase name={METHOD_ICON[move.method]} size={15} className="text-muted" />
                        {t(`payMethod.${move.method}`)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {ticket ? (
                        <PlateTag plate={ticket.plate} size="sm" />
                      ) : (
                        <span className="text-xs text-muted">
                          <NoteText note={move.note} scope="cash" />
                        </span>
                      )}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono font-medium ${
                        move.amount < 0 ? 'text-error-500' : 'text-heading'
                      }`}
                    >
                      {money(move.amount)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )

  const historyTable = (
    <div className="surface-card overflow-hidden rounded-2xl border">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[24rem] text-left text-sm">
          <thead>
            <tr className="border-b border-themed text-xs text-muted uppercase">
              <th className="px-4 py-3 font-medium">{t('cash.day')}</th>
              <th className="px-4 py-3 text-right font-medium">{t('cash.dayRevenue')}</th>
            </tr>
          </thead>
          <tbody>
            {history.map((point, i) => (
              <tr key={point.label} className="border-b border-themed last:border-0">
                <td className="px-4 py-3 text-body">
                  {point.label}
                  {i === 0 && (
                    <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                      {t('cash.today')}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-right font-mono text-heading">{money(point.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )

  return (
    <div>
      <PageHeader
        title={t('cash.title')}
        subtitle={t('cash.subtitle', { lot: lot?.name ?? '' })}
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setMoveKind('sangria')
                setMethod('dinheiro')
              }}
              className="flex h-11 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:border-error-500 hover:text-error-500"
            >
              <IconBase name="arrow-down" size={16} />
              {t('cash.withdrawal')}
            </button>
            <button
              type="button"
              onClick={() => {
                setMoveKind('ajuste')
                setMethod('dinheiro')
              }}
              className="flex h-11 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:border-brand-500 hover:text-brand-600"
            >
              <IconBase name="sliders" size={16} />
              {t('cash.adjust')}
            </button>
          </div>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title={t('cash.kpi.received')}
          value={money(summary.received)}
          hint={t('cash.kpi.receivedHint', { count: summary.ticketsPaid })}
          icon="banknote"
          accent="success"
        />
        <KpiCard
          title={t('cash.kpi.withdrawals')}
          value={money(Math.abs(summary.withdrawals))}
          hint={t('cash.kpi.withdrawalsHint')}
          icon="arrow-down"
          accent="error"
        />
        <KpiCard
          title={t('cash.kpi.balance')}
          value={money(summary.balance)}
          hint={t('cash.kpi.balanceHint')}
          icon="cash-register"
          accent="brand"
        />
        <KpiCard
          title={t('cash.kpi.subscriberExits')}
          value={summary.subscriberExits}
          hint={t('cash.kpi.subscriberExitsHint')}
          icon="ticket"
          accent="info"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="min-w-0">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { label: t('cash.tabToday'), icon: 'list', content: movesTable },
              { label: t('cash.tabHistory'), icon: 'clock', content: historyTable },
            ]}
          />
        </div>

        {/* ---------------- Fechamento ---------------- */}
        <aside className="surface-card min-w-0 self-start rounded-2xl border p-5 shadow-theme-sm">
          <h2 className="text-base font-semibold text-heading">{t('cash.closingTitle')}</h2>
          <p className="mt-1 mb-4 text-xs text-muted">{t('cash.closingSubtitle')}</p>

          <ul className="divide-y divide-themed rounded-xl border border-themed">
            {summary.rows.map((row) => (
              <li key={row.method} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <span className="inline-flex min-w-0 items-center gap-2 text-sm text-body">
                  <IconBase name={METHOD_ICON[row.method]} size={15} className="shrink-0 text-muted" />
                  <span className="truncate">{t(`payMethod.${row.method}`)}</span>
                  <span className="shrink-0 text-xs text-muted">({row.count})</span>
                </span>
                <span className="shrink-0 font-mono text-sm text-heading">{money(row.amount)}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">{t('cash.kpi.received')}</dt>
              <dd className="font-mono text-heading">{money(summary.received)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">{t('cash.kinds.sangria')}</dt>
              <dd className="font-mono text-error-500">{money(summary.withdrawals)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">{t('cash.kinds.ajuste')}</dt>
              <dd className="font-mono text-heading">{money(summary.adjustments)}</dd>
            </div>
          </dl>

          <div className="mt-4 flex items-end justify-between gap-3 rounded-xl bg-gray-50 px-3.5 py-3 dark:bg-gray-800/60">
            <span className="min-w-0 text-sm text-muted">{t('cash.kpi.balance')}</span>
            <span className="shrink-0 text-title-sm font-bold text-heading">{money(summary.balance)}</span>
          </div>

          <p className="mt-3 text-[11px] text-muted">{t('cash.closingFormula')}</p>

          <p className="mt-3 text-xs text-muted">
            {t('cash.subscriberNote', { count: summary.subscriberExits })}
          </p>

          <button
            type="button"
            onClick={() => {
              setClosed(true)
              notifySuccess(t('cash.closedToast', { value: money(summary.balance) }))
            }}
            disabled={closed}
            className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600 disabled:opacity-50"
          >
            <IconBase name={closed ? 'check-circle' : 'printer'} size={18} />
            {closed ? t('cash.closedLabel') : t('cash.closeCta')}
          </button>

          <p className="mt-3 text-center text-[11px] text-muted">
            {t('cash.dayRevenueLabel', { value: money(revenueOfDay(tickets, lotId)) })}
          </p>
        </aside>
      </div>

      {/* ---------------- Sangria / ajuste ---------------- */}
      <ModalBase
        open={moveKind !== null}
        onClose={() => setMoveKind(null)}
        title={moveKind === 'sangria' ? t('cash.withdrawalTitle') : t('cash.adjustTitle')}
        subtitle={moveKind === 'sangria' ? t('cash.withdrawalSubtitle') : t('cash.adjustSubtitle')}
        footer={(close) => (
          <>
            <button
              type="button"
              onClick={close}
              className="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:text-heading"
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={submitMove}
              className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('common.confirm')}
            </button>
          </>
        )}
      >
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-heading">{t('cash.amount')}</span>
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              inputMode="decimal"
              placeholder="0,00"
              className="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 font-mono text-sm text-body"
            />
            <span className="mt-1 block text-xs text-muted">
              {moveKind === 'sangria' ? t('cash.withdrawalHint') : t('cash.adjustHint')}
            </span>
          </label>

          <div>
            <span className="mb-2 block text-sm font-medium text-heading">{t('cash.method')}</span>
            <div className="grid grid-cols-2 gap-2">
              {CASH_METHODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                    method === m
                      ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                      : 'border-themed text-muted hover:border-brand-300'
                  }`}
                >
                  <IconBase name={METHOD_ICON[m]} size={15} />
                  <span className="truncate">{t(`payMethod.${m}`)}</span>
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-heading">{t('cash.note')}</span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('cash.notePlaceholder')}
              className="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
            />
          </label>
        </div>
      </ModalBase>
    </div>
  )
}
