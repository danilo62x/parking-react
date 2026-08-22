import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { useParkingStore } from '@/stores/parking'
import { useDeskStore } from '@/stores/desk'
import { LANGUAGES } from '@/i18n'
import { countByType, lotById, occupancyOfLot, occupancyOfSector, spotsOfLot } from '@/data/query'
import { SPOT_STATE_STYLE, VEHICLE_ICON, VEHICLE_TYPES, floorKey } from '@/lib/parking'
import PageHeader from '@/components/app/PageHeader'
import IconBase from '@/components/ui/IconBase'
import Tabs from '@/components/ui/Tabs'
import SwitchToggle from '@/components/ui/SwitchToggle'
import OccupancyBar from '@/components/pk/OccupancyBar'
import ModalBase from '@/components/ui/ModalBase'

export default function SettingsPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('settings.title'))

  const user = useAuthStore((s) => s.user)
  const updateProfile = useAuthStore((s) => s.updateProfile)
  const darkMode = useUiStore((s) => s.darkMode)
  const setDarkMode = useUiStore((s) => s.setDarkMode)
  const openCookieBanner = useUiStore((s) => s.openCookieBanner)
  const notify = useUiStore((s) => s.notifySuccess)

  const lots = useParkingStore((s) => s.lots)
  const spots = useParkingStore((s) => s.spots)
  const tickets = useParkingStore((s) => s.tickets)
  const resetDemo = useParkingStore((s) => s.resetDemo)
  const lotId = useDeskStore((s) => s.lotId)
  const setLot = useDeskStore((s) => s.setLot)

  const [tab, setTab] = useState(0)
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [role, setRole] = useState(user?.role ?? '')
  const [alerts, setAlerts] = useState(true)
  const [autoPrint, setAutoPrint] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  const lot = lotById(lots, lotId)
  const lotSpots = useMemo(() => spotsOfLot(spots, lotId), [spots, lotId])
  const occupancy = occupancyOfLot(spots, tickets, lotId)
  const byType = countByType(spots, lotId)

  const input = 'focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body'

  const profileTab = (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="surface-card min-w-0 rounded-2xl border p-5">
        <h3 className="mb-4 text-base font-semibold text-heading">{t('settings.profileTitle')}</h3>
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-heading">{t('contact.name')}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className={input} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-heading">{t('contact.email')}</span>
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" className={input} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-heading">{t('settings.role')}</span>
            <input value={role} onChange={(e) => setRole(e.target.value)} className={input} />
          </label>
          <button
            type="button"
            onClick={() => {
              updateProfile({ name, email, role })
              notify(t('settings.profileSaved'))
            }}
            className="flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="check" size={18} />
            {t('common.save')}
          </button>
        </div>
      </div>

      <div className="surface-card min-w-0 rounded-2xl border p-5">
        <h3 className="mb-4 text-base font-semibold text-heading">{t('settings.prefsTitle')}</h3>
        <ul className="divide-y divide-themed">
          <li className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-heading">{t('settings.alerts')}</p>
              <p className="text-xs text-muted">{t('settings.alertsHint')}</p>
            </div>
            <SwitchToggle checked={alerts} onChange={setAlerts} />
          </li>
          <li className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-heading">{t('settings.autoPrint')}</p>
              <p className="text-xs text-muted">{t('settings.autoPrintHint')}</p>
            </div>
            <SwitchToggle checked={autoPrint} onChange={setAutoPrint} />
          </li>
        </ul>
      </div>
    </div>
  )

  const lotTab = (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="surface-card min-w-0 rounded-2xl border p-5">
        <h3 className="mb-4 text-base font-semibold text-heading">{t('settings.lotTitle')}</h3>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-heading">{t('appNav.lot')}</span>
          <select value={lotId} onChange={(e) => setLot(Number(e.target.value))} className={input}>
            {lots.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        {lot && (
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">{t('settings.address')}</dt>
              <dd className="min-w-0 truncate text-right text-heading">{lot.address}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">{t('settings.city')}</dt>
              <dd className="text-heading">{lot.city}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">{t('settings.hours')}</dt>
              <dd className="text-heading">
                {lot.openTime} — {lot.closeTime}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">{t('contact.phone')}</dt>
              <dd className="text-heading">{lot.phone}</dd>
            </div>
          </dl>
        )}
        <div className="mt-5 border-t border-themed pt-4">
          <p className="mb-2 text-xs font-medium text-muted uppercase">{t('lots.occupancyNow')}</p>
          <OccupancyBar occupancy={occupancy} />
        </div>
      </div>

      <div className="surface-card min-w-0 rounded-2xl border p-5">
        <h3 className="mb-4 text-base font-semibold text-heading">{t('settings.capacityTitle')}</h3>
        <ul className="space-y-3">
          {VEHICLE_TYPES.filter((vt) => byType[vt] > 0).map((vt) => (
            <li key={vt} className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                <IconBase name={VEHICLE_ICON[vt]} size={17} />
              </span>
              <span className="min-w-0 flex-1 truncate text-sm text-body">{t(`vehicle.${vt}`)}</span>
              <span className="shrink-0 text-sm font-semibold text-heading">{byType[vt]}</span>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex items-end justify-between gap-3 border-t border-themed pt-4">
          <span className="text-sm text-muted">{t('settings.totalSpots')}</span>
          <span className="text-title-sm font-bold text-heading">{lotSpots.length}</span>
        </div>
      </div>
    </div>
  )

  const sectorsTab = (
    <div className="space-y-4">
      {lot?.sectors.map((sector) => {
        const occ = occupancyOfSector(spots, tickets, sector.id)
        const fk = floorKey(sector.floor)
        return (
          <div key={sector.id} className="surface-card rounded-2xl border p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-heading">{t('map.sector', { name: sector.name })}</h3>
                <p className="text-xs text-muted">
                  {t(`map.floor.${fk.key}`, fk.params)} · {t('map.spotsTotal', { count: sector.spotCount })}
                </p>
              </div>
              <div className="w-full sm:w-64">
                <OccupancyBar occupancy={occ} size="sm" />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-themed pt-4">
              {(['livre', 'ocupada', 'mensalista', 'reservada', 'bloqueada'] as const).map((state) => {
                const count = spots.filter(
                  (s) => s.sectorId === sector.id && (state === 'ocupada' ? false : s.state === state)
                ).length
                const value = state === 'ocupada' ? occ.occupied : state === 'livre' ? occ.free : count
                return (
                  <span
                    key={state}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${SPOT_STATE_STYLE[state].badge}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${SPOT_STATE_STYLE[state].dot}`} />
                    {t(`spotState.${state}`)}: {value}
                  </span>
                )
              })}
            </div>
          </div>
        )
      })}
      <p className="text-xs text-muted">{t('settings.sectorsHint')}</p>
    </div>
  )

  const appearanceTab = (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="surface-card min-w-0 rounded-2xl border p-5">
        <h3 className="mb-4 text-base font-semibold text-heading">{t('settings.themeTitle')}</h3>
        <div className="grid grid-cols-2 gap-3">
          {[
            { value: false, icon: 'sun', key: 'light' },
            { value: true, icon: 'moon', key: 'dark' },
          ].map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setDarkMode(option.value)}
              className={`flex flex-col items-center gap-2 rounded-xl border px-4 py-5 text-sm font-medium transition ${
                darkMode === option.value
                  ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                  : 'border-themed text-muted hover:border-brand-300'
              }`}
            >
              <IconBase name={option.icon} size={22} />
              {t(`settings.themes.${option.key}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="surface-card min-w-0 rounded-2xl border p-5">
        <h3 className="mb-4 text-base font-semibold text-heading">{t('settings.languageTitle')}</h3>
        <div className="space-y-2">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => i18n.changeLanguage(lang.code)}
              className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition ${
                i18n.language === lang.code
                  ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                  : 'border-themed text-body hover:border-brand-300'
              }`}
            >
              <span aria-hidden>{lang.flag}</span>
              <span className="min-w-0 flex-1 truncate text-left">{lang.label}</span>
              {i18n.language === lang.code && <IconBase name="check" size={16} />}
            </button>
          ))}
        </div>
      </div>

      <div className="surface-card min-w-0 rounded-2xl border p-5 lg:col-span-2">
        <h3 className="mb-1 text-base font-semibold text-heading">{t('settings.dataTitle')}</h3>
        <p className="mb-4 text-sm text-muted">{t('settings.dataDesc')}</p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={openCookieBanner}
            className="flex h-11 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:text-heading"
          >
            <IconBase name="cookie" size={16} />
            {t('settings.cookiePrefs')}
          </button>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="flex h-11 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-error-600 transition hover:border-error-500"
          >
            <IconBase name="refresh-cw" size={16} />
            {t('settings.reset')}
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div>
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { label: t('settings.tabProfile'), icon: 'user', content: profileTab },
          { label: t('settings.tabLot'), icon: 'map-pin', content: lotTab },
          { label: t('settings.tabSectors'), icon: 'grid', content: sectorsTab },
          { label: t('settings.tabAppearance'), icon: 'palette', content: appearanceTab },
        ]}
      />

      <ModalBase
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title={t('settings.resetTitle')}
        subtitle={t('settings.resetSubtitle')}
        size="sm"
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
              onClick={() => {
                resetDemo()
                setConfirmReset(false)
                notify(t('settings.resetDone'))
              }}
              className="rounded-lg bg-error-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-error-600"
            >
              {t('settings.reset')}
            </button>
          </>
        )}
      >
        <p className="text-sm text-body">{t('settings.resetConfirm')}</p>
      </ModalBase>
    </div>
  )
}
