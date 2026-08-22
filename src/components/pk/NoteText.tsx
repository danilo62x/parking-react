import { useTranslation } from 'react-i18next'
import { noteToken } from '@/lib/parking'

interface Props {
  note: string
  /** Prefixo do namespace i18n das notas semeadas. */
  scope?: 'cash' | 'ticket'
  fallback?: string
}

/**
 * Notas de exemplo chegam como `#chave` e são traduzidas; o que o operador
 * digita aparece exatamente como digitou.
 */
export default function NoteText({ note, scope = 'cash', fallback = '—' }: Props) {
  const { t } = useTranslation()
  if (!note) return <>{fallback}</>
  const token = noteToken(note)
  return <>{token ? t(`${scope}.notes.${token}`) : note}</>
}
