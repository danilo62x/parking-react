import { useTranslation } from 'react-i18next'
import { Formik, Form } from 'formik'
import * as Yup from 'yup'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useParkingStore } from '@/stores/parking'
import { useUiStore } from '@/stores/ui'
import IconBase from '@/components/ui/IconBase'
import { CheckboxField, SelectField, TextAreaField, TextField } from '@/components/ui/FormikField'

const SUBJECTS = ['monthly', 'event', 'lost', 'billing', 'other'] as const

export default function ContactPage() {
  const { t } = useTranslation()
  usePageTitle(t('contact.title'))
  const lots = useParkingStore((s) => s.lots)
  const notify = useUiStore((s) => s.notifySuccess)

  const schema = Yup.object({
    name: Yup.string().min(3, t('validation.min', { count: 3 })).required(t('validation.required')),
    email: Yup.string().email(t('validation.email')).required(t('validation.required')),
    phone: Yup.string().min(8, t('validation.min', { count: 8 })).required(t('validation.required')),
    subject: Yup.string().required(t('validation.required')),
    lotId: Yup.string().required(t('validation.required')),
    message: Yup.string().min(15, t('validation.min', { count: 15 })).required(t('validation.required')),
    accept: Yup.boolean().oneOf([true], t('validation.accept')),
  })

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="mx-auto max-w-2xl text-center">
        <h1 className="text-title-sm font-bold text-heading">{t('contact.title')}</h1>
        <p className="mt-2 text-sm text-muted">{t('contact.subtitle')}</p>
      </header>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="surface-card min-w-0 rounded-2xl border p-6 shadow-theme-sm sm:p-8">
          <Formik
            initialValues={{
              name: '',
              email: '',
              phone: '',
              subject: 'monthly',
              lotId: String(lots[0]?.id ?? 1),
              message: '',
              accept: false,
            }}
            validationSchema={schema}
            onSubmit={(values, helpers) => {
              notify(t('contact.success', { name: values.name }))
              helpers.resetForm()
            }}
          >
            {() => (
              <Form className="grid gap-5 sm:grid-cols-2">
                <TextField name="name" label={t('contact.name')} />
                <TextField name="email" type="email" label={t('contact.email')} />
                <TextField name="phone" label={t('contact.phone')} />
                <SelectField name="subject" label={t('contact.subject')}>
                  {SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {t(`contact.subjects.${s}`)}
                    </option>
                  ))}
                </SelectField>
                <div className="sm:col-span-2">
                  <SelectField name="lotId" label={t('contact.lot')}>
                    {lots.map((lot) => (
                      <option key={lot.id} value={lot.id}>
                        {lot.name}
                      </option>
                    ))}
                  </SelectField>
                </div>
                <div className="sm:col-span-2">
                  <TextAreaField name="message" label={t('contact.message')} rows={5} />
                </div>
                <div className="sm:col-span-2">
                  <CheckboxField name="accept" label={t('contact.accept')} />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600 sm:w-auto sm:px-8"
                  >
                    <IconBase name="send" size={18} />
                    {t('contact.submit')}
                  </button>
                </div>
              </Form>
            )}
          </Formik>
        </div>

        <aside className="min-w-0 space-y-4">
          {lots.map((lot) => (
            <div key={lot.id} className="surface-card rounded-2xl border p-5">
              <h2 className="text-sm font-semibold text-heading">{lot.name}</h2>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                <li className="flex items-start gap-2">
                  <IconBase name="map-pin" size={15} className="mt-0.5 shrink-0" />
                  <span className="min-w-0">
                    {lot.address} — {lot.city}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <IconBase name="phone" size={15} className="shrink-0" />
                  {lot.phone}
                </li>
                <li className="flex items-center gap-2">
                  <IconBase name="clock" size={15} className="shrink-0" />
                  {t('lots.hours', { open: lot.openTime, close: lot.closeTime })}
                </li>
              </ul>
            </div>
          ))}
        </aside>
      </div>
    </div>
  )
}
