import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Formik, Form } from 'formik'
import * as Yup from 'yup'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useParkingStore } from '@/stores/parking'
import { useUiStore } from '@/stores/ui'
import { FAQ_KEYS, MONTHLY_PLANS } from '@/data/mock'
import { isValidPlate } from '@/data/query'
import { formatCurrency } from '@/lib/format'
import { VEHICLE_TYPES } from '@/lib/parking'
import IconBase from '@/components/ui/IconBase'
import { SelectField, TextField } from '@/components/ui/FormikField'

const COMPARE_ROWS = ['spot', 'hours', 'guests', 'wash', 'cancel', 'support'] as const

/** Quais planos contemplam cada linha do comparativo. */
const COMPARE_MATRIX: Record<(typeof COMPARE_ROWS)[number], Record<string, boolean>> = {
  spot: { moto: false, carro: false, fixa: true },
  hours: { moto: true, carro: true, fixa: true },
  guests: { moto: false, carro: true, fixa: true },
  wash: { moto: false, carro: false, fixa: true },
  cancel: { moto: true, carro: true, fixa: true },
  support: { moto: false, carro: true, fixa: true },
}

export default function PlansPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('plans.title'))
  const lots = useParkingStore((s) => s.lots)
  const notify = useUiStore((s) => s.notifySuccess)

  const [openFaq, setOpenFaq] = useState<string | null>(FAQ_KEYS[0])
  const money = (v: number) => formatCurrency(v, i18n.language)

  const schema = Yup.object({
    name: Yup.string().min(3, t('validation.min', { count: 3 })).required(t('validation.required')),
    email: Yup.string().email(t('validation.email')).required(t('validation.required')),
    phone: Yup.string().min(8, t('validation.min', { count: 8 })).required(t('validation.required')),
    plate: Yup.string()
      .required(t('validation.required'))
      .test('plate', t('yard.errors.invalidPlate'), (value) => isValidPlate(value ?? '')),
    plan: Yup.string().required(t('validation.required')),
    lotId: Yup.string().required(t('validation.required')),
  })

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="mx-auto max-w-2xl text-center">
        <h1 className="text-title-sm font-bold text-heading">{t('plans.title')}</h1>
        <p className="mt-2 text-sm text-muted">{t('plans.subtitle')}</p>
      </header>

      {/* Cartões de plano */}
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {MONTHLY_PLANS.map((plan) => (
          <div
            key={plan.id}
            className={`surface-card relative flex flex-col rounded-2xl border p-6 ${
              plan.popular ? 'border-brand-500 shadow-theme-lg' : 'shadow-theme-sm'
            }`}
          >
            {plan.popular && (
              <span className="absolute -top-3 left-6 rounded-full bg-brand-500 px-3 py-1 text-[11px] font-semibold text-white">
                {t('plans.popular')}
              </span>
            )}
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
              <IconBase name={plan.icon} size={22} />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-heading">{t(`plans.items.${plan.id}.name`)}</h2>
            <p className="mt-1 text-sm text-muted">{t(`plans.items.${plan.id}.desc`)}</p>
            <p className="mt-4 text-title-sm font-bold text-heading">
              {money(plan.price)}
              <span className="ml-1 text-sm font-normal text-muted">{t('plans.perMonth')}</span>
            </p>
            <ul className="mt-5 flex-1 space-y-2.5">
              {Array.from({ length: plan.features }, (_, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-body">
                  <IconBase name="check-circle" size={16} className="mt-0.5 shrink-0 text-success-500" />
                  <span className="min-w-0">{t(`plans.items.${plan.id}.f${i + 1}`)}</span>
                </li>
              ))}
            </ul>
            <a
              href="#contratar"
              className={`mt-6 flex h-11 items-center justify-center rounded-lg text-sm font-medium transition ${
                plan.popular
                  ? 'bg-brand-500 text-white hover:bg-brand-600'
                  : 'border border-themed text-body hover:border-brand-500 hover:text-brand-600'
              }`}
            >
              {t('plans.subscribe')}
            </a>
          </div>
        ))}
      </div>

      {/* Comparativo */}
      <section className="mt-16">
        <h2 className="text-lg font-semibold text-heading">{t('plans.compareTitle')}</h2>
        <div className="surface-card mt-4 overflow-hidden rounded-2xl border">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead>
                <tr className="border-b border-themed text-xs text-muted uppercase">
                  <th className="px-4 py-3 font-medium">{t('plans.feature')}</th>
                  {MONTHLY_PLANS.map((plan) => (
                    <th key={plan.id} className="px-4 py-3 text-center font-medium">
                      {t(`plans.items.${plan.id}.name`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARE_ROWS.map((row) => (
                  <tr key={row} className="border-b border-themed last:border-0">
                    <td className="px-4 py-3 text-body">{t(`plans.compare.${row}`)}</td>
                    {MONTHLY_PLANS.map((plan) => (
                      <td key={plan.id} className="px-4 py-3 text-center">
                        {COMPARE_MATRIX[row][plan.id] ? (
                          <IconBase name="check-circle" size={18} className="mx-auto text-success-500" />
                        ) : (
                          <IconBase name="minus" size={18} className="mx-auto text-gray-300 dark:text-gray-600" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Contratação */}
      <section id="contratar" className="mt-16 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="surface-card min-w-0 rounded-2xl border p-6 shadow-theme-sm">
          <h2 className="text-lg font-semibold text-heading">{t('plans.formTitle')}</h2>
          <p className="mt-1 mb-6 text-sm text-muted">{t('plans.formSubtitle')}</p>

          <Formik
            initialValues={{ name: '', email: '', phone: '', plate: '', type: 'carro', plan: 'carro', lotId: String(lots[0]?.id ?? 1) }}
            validationSchema={schema}
            onSubmit={(values, helpers) => {
              notify(t('plans.formSuccess', { name: values.name }))
              helpers.resetForm()
            }}
          >
            {() => (
              <Form className="grid gap-4 sm:grid-cols-2">
                <TextField name="name" label={t('contact.name')} />
                <TextField name="email" type="email" label={t('contact.email')} />
                <TextField name="phone" label={t('contact.phone')} />
                <TextField name="plate" label={t('yard.plate')} maxLength={7} className="uppercase" />
                <SelectField name="type" label={t('yard.vehicleType')}>
                  {VEHICLE_TYPES.map((vt) => (
                    <option key={vt} value={vt}>
                      {t(`vehicle.${vt}`)}
                    </option>
                  ))}
                </SelectField>
                <SelectField name="plan" label={t('plans.choosePlan')}>
                  {MONTHLY_PLANS.map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {t(`plans.items.${plan.id}.name`)} — {money(plan.price)}
                    </option>
                  ))}
                </SelectField>
                <div className="sm:col-span-2">
                  <SelectField name="lotId" label={t('plans.chooseLot')}>
                    {lots.map((lot) => (
                      <option key={lot.id} value={lot.id}>
                        {lot.name}
                      </option>
                    ))}
                  </SelectField>
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600 sm:w-auto sm:px-8"
                  >
                    <IconBase name="ticket" size={18} />
                    {t('plans.submit')}
                  </button>
                </div>
              </Form>
            )}
          </Formik>
        </div>

        {/* FAQ */}
        <aside className="min-w-0">
          <h2 className="text-lg font-semibold text-heading">{t('plans.faqTitle')}</h2>
          <div className="mt-4 space-y-2">
            {FAQ_KEYS.map((key) => {
              const open = openFaq === key
              return (
                <div key={key} className="surface-card overflow-hidden rounded-xl border">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : key)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium text-heading"
                  >
                    <span className="min-w-0">{t(`plans.faq.${key}.q`)}</span>
                    <IconBase name={open ? 'chevron-up' : 'chevron-down'} size={16} className="shrink-0 text-muted" />
                  </button>
                  {open && <p className="border-t border-themed px-4 py-3 text-sm text-muted">{t(`plans.faq.${key}.a`)}</p>}
                </div>
              )
            })}
          </div>
        </aside>
      </section>
    </div>
  )
}
