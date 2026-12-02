import type { CycleEnd } from '../../calc/cycle'
import { t } from '../../i18n'
import { num } from '../../i18n/format'
import { Card } from '../../ui/kit'

/** "The usual cycle time is complete" note for meat groups at or past their end age. */
export function CycleEndCard({ end }: { end: CycleEnd | null }) {
  if (!end?.done) return null
  const n = num(end.endAge)
  const last = num(end.lastDay)
  return (
    <Card tone="leaf" className="mt-4">
      <h2 className="font-extrabold text-leaf">
        {t(end.daysOver === 0 ? 'cycle.end.todayTitle' : 'cycle.end.pastTitle')}
      </h2>
      <p className="mt-1 text-sm leading-relaxed">
        {end.daysOver === 0
          ? t('cycle.end.todayBody', { n, last })
          : t('cycle.end.pastBody', { n, over: num(end.daysOver), last })}
      </p>
      {end.beyondData && (
        <p className="mt-2 text-sm font-semibold text-warn">
          {t('cycle.end.beyondBody', { last })}
        </p>
      )}
    </Card>
  )
}
