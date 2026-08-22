import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Formik, Form } from 'formik'
import * as Yup from 'yup'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useParkingStore } from '@/stores/parking'
import { useUiStore } from '@/stores/ui'
import { pkImage } from '@/data/mock'
import { countByType, freeByType, isValidPlate, lotBySlug, occupancyOfLot, spotsOfLot } from '@/data/query'
import { VEHICLE_ICON, VEHICLE_TYPES, floorKey } from '@/lib/parking'
import IconBase from '@/components/ui/IconBase'
import Breadcrumb from '@/components/ui/Breadcrumb'
import { SelectField, TextField } from '@/components/ui/FormikField'
import OccupancyBar from '@/components/pk/OccupancyBar'
import SpotMap from '@/components/pk/SpotMap'
import SpotLegend from '@/components/pk/SpotLegend'
import RateTable from '@/components/pk/RateTable'
import NotFoundPage from '@/pages/app/NotFoundPage'

export default function LotDetailPage() {
  const { t } = useTranslation()
  const { slug = '' } = useParams()

  const lots = useParkingStore((s) => s.lots)
  const spots = useParkingStore((s) => s.spots)
  const tickets = useParkingStore((s) => s.tickets)
  const rates = useParkingStore((s) => s.rates)
  const notify = useUiStore((s) => s.notifySuccess)

  const lot = lotBySlug(lots, slug)
  const [photo, setPhoto] = useState(0)

  usePageTitle(lot?.name)

  const lotSpots = useMemo(() => (lot ? spotsOfLot(spots, lot.id) : []), [spots, lot])
  const lotRates = useMemo(() => (lot ? rates.filter((r) => r.lotId === lot.id) : []), [rates, lot])

  if (!lot) return <NotFoundPage />

  const occupancy = occupancyOfLot(spots, tickets, lot.id)
  const free = freeByType(spots, tickets, lot.id)
  const total = countByType(spots, lot.id)

  const schema = Yup.object({
    name: Yup.string().min(3, t('validation.min', { count: 3 })).required(t('validation.required')),
    plate: Yup.string()
      .required(t('validation.required'))
      .test('plate', t('yard.errors.invalidPlate'), (value) => isValidPlate(value ?? '')),
    type: Yup.string().required(t('validation.required')),
    date: Yup.string().required(t('validation.required')),
    time: Yup.string().required(t('validation.required')),
  })

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumb
        items={[
          { label: t('nav.home'), href: '/' },
          { label: t('nav.lots'), href: '/unidades' },
          { label: lot.name },
        ]}
      />

      <header className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-title-sm font-bold text-heading">{lot.name}</h1>
          <p className="mt-1.5 flex items-start gap-1.5 text-sm text-muted">
            <IconBase name="map-pin" size={16} className="mt-0.5 shrink-0" />
            <span className="min-w-0">
              {lot.address} — {lot.city}
            </span>
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5">
            <IconBase name="clock" size={16} />
            {t('lots.hours', { open: lot.openTime, close: lot.closeTime })}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <IconBase name="phone" size={16} />
            {lot.phone}
          </span>
        </div>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-10">
          {/* Fotos */}
          <section>
            <div className="overflow-hidden rounded-2xl border border-themed">
              <img
                src={pkImage(lot.seeds[photo] ?? lot.seeds[0], 1200, 675)}
                alt={lot.name}
                className="aspect-[16/9] w-full object-cover"
              />
            </div>
            <div className="mt-3 grid grid-cols-4 gap-3">
              {lot.seeds.map((seed, i) => (
                <button
                  key={seed}
                  type="button"
                  onClick={() => setPhoto(i)}
                  aria-label={t('lotDetail.photo', { n: i + 1 })}
                  className={`overflow-hidden rounded-xl border transition ${
                    photo === i ? 'border-brand-500 ring-2 ring-brand-500/30' : 'border-themed hover:border-brand-300'
                  }`}
                >
                  <img src={pkImage(seed, 320, 200)} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover" />
                </button>
              ))}
            </div>
          </section>

          {/* Tarifas */}
          <section>
            <h2 className="text-lg font-semibold text-heading">{t('lotDetail.ratesTitle')}</h2>
            <p className="mt-1 mb-4 text-sm text-muted">{t('lotDetail.ratesSubtitle')}</p>
            <RateTable rates={lotRates} />
          </section>

          {/* Mapa simplificado */}
          <section>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-heading">{t('lotDetail.mapTitle')}</h2>
                <p className="mt-1 text-sm text-muted">{t('lotDetail.mapSubtitle')}</p>
              </div>
            </div>
            <div className="mb-4">
              <SpotLegend />
            </div>
            <div className="max-h-[26rem] overflow-y-auto rounded-2xl">
              <SpotMap lot={lot} spots={lotSpots} tickets={tickets} compact />
            </div>
          </section>
        </div>

        {/* Coluna lateral */}
        <aside className="min-w-0 space-y-6">
          <div className="surface-card rounded-2xl border p-5 shadow-theme-sm">
            <h2 className="text-sm font-semibold text-heading">{t('lots.occupancyNow')}</h2>
            <p className="mt-2 text-title-sm font-bold text-heading">{t('lots.freeNow', { count: occupancy.free })}</p>
            <div className="mt-3">
              <OccupancyBar occupancy={occupancy} />
            </div>
            <ul className="mt-4 space-y-2 border-t border-themed pt-4 text-sm">
              {VEHICLE_TYPES.filter((vt) => total[vt] > 0).map((vt) => (
                <li key={vt} className="flex min-w-0 items-center gap-2 text-muted">
                  <IconBase name={VEHICLE_ICON[vt]} size={15} className="shrink-0 text-brand-500" />
                  <span className="min-w-0 truncate">{t(`vehicle.${vt}`)}</span>
                  <span className="ml-auto shrink-0 font-medium text-heading">
                    {free[vt]}/{total[vt]}
                  </span>
                </li>
              ))}
            </ul>
            <ul className="mt-4 space-y-1.5 border-t border-themed pt-4 text-xs text-muted">
              {lot.sectors.map((sector) => {
                const fk = floorKey(sector.floor)
                return (
                  <li key={sector.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">{t('map.sector', { name: sector.name })}</span>
                    <span className="shrink-0">{t(`map.floor.${fk.key}`, fk.params)}</span>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="surface-card rounded-2xl border p-5 shadow-theme-sm">
            <h2 className="text-sm font-semibold text-heading">{t('lotDetail.reserveTitle')}</h2>
            <p className="mt-1 mb-4 text-xs text-muted">{t('lotDetail.reserveSubtitle')}</p>

            <Formik
              initialValues={{ name: '', plate: '', type: 'carro', date: '', time: '' }}
              validationSchema={schema}
              onSubmit={(values, helpers) => {
                notify(t('lotDetail.reserveSuccess', { plate: values.plate }))
                helpers.resetForm()
              }}
            >
              {() => (
                <Form className="space-y-4">
                  <TextField name="name" label={t('contact.name')} />
                  <TextField name="plate" label={t('yard.plate')} maxLength={7} className="uppercase" />
                  <SelectField name="type" label={t('yard.vehicleType')}>
                    {VEHICLE_TYPES.map((vt) => (
                      <option key={vt} value={vt}>
                        {t(`vehicle.${vt}`)}
                      </option>
                    ))}
                  </SelectField>
                  <div className="grid grid-cols-2 gap-3">
                    <TextField name="date" type="date" label={t('lotDetail.date')} />
                    <TextField name="time" type="time" label={t('lotDetail.time')} />
                  </div>
                  <button
                    type="submit"
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600"
                  >
                    <IconBase name="check-circle" size={18} />
                    {t('lotDetail.reserveCta')}
                  </button>
                  <p className="text-center text-[11px] text-muted">{t('lotDetail.reserveNote')}</p>
                </Form>
              )}
            </Formik>
          </div>

          <div className="rounded-2xl bg-brand-500 p-5 text-white">
            <h2 className="text-sm font-semibold">{t('lotDetail.monthlyTitle')}</h2>
            <p className="mt-1.5 text-xs text-brand-50">{t('lotDetail.monthlyDesc')}</p>
            <Link
              to="/planos"
              className="mt-4 flex h-10 items-center justify-center rounded-lg bg-white text-sm font-semibold text-brand-600 transition hover:bg-brand-50"
            >
              {t('nav.plans')}
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
