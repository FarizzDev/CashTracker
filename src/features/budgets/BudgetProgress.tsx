import { cx } from '../../shared/lib/cx'
import { formatRupiah } from '../../shared/lib/money'
import { Badge, type BadgeStatus } from '../../shared/ui'
import { budgetStatus, type BudgetStatus } from './budgetStatus'
import './budgets.css'

const STATUS_BADGE: Record<
  BudgetStatus,
  { badge: BadgeStatus; label: string }
> = {
  aman: { badge: 'ok', label: 'Aman' },
  hampir: { badge: 'warn', label: 'Hampir habis' },
  terlewati: { badge: 'over', label: 'Terlewati' },
}

export interface BudgetProgressProps {
  name: string
  /** Ikon kategori (emoji), opsional. */
  icon?: string | null
  /** Terpakai bulan ini, integer rupiah. */
  spent: number
  /** Batas anggaran, integer rupiah. */
  limit: number
}

/**
 * Satu baris progres anggaran (pola `bud` di DS): nama, badge status,
 * jumlah terpakai dari batas, sisa, dan bar progres. Warna bar per status:
 * aman teal solid, hampir habis pola garis, terlewati rose solid.
 */
export function BudgetProgress({
  name,
  icon,
  spent,
  limit,
}: BudgetProgressProps) {
  const { percent, remaining, status } = budgetStatus(spent, limit)
  const { badge, label } = STATUS_BADGE[status]
  // Bar tidak pernah melebihi 100% walau persen teks bisa > 100.
  const barPercent = Math.min(percent, 100)

  return (
    <div className={cx('bud', `bud--${status}`)}>
      <div className="bud__head">
        <span className="bud__name">
          {icon && (
            <span className="bud__icon" aria-hidden="true">
              {icon}
            </span>
          )}
          {name}
        </span>
        <Badge status={badge}>{label}</Badge>
      </div>
      <p className="bud__amount">
        {formatRupiah(spent)} dari {formatRupiah(limit)} · {percent}%
      </p>
      <p className="bud__remaining">
        {remaining >= 0
          ? `Sisa ${formatRupiah(remaining)}`
          : `Lebih ${formatRupiah(-remaining)}`}
      </p>
      <div
        className="bud__track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={barPercent}
        aria-label={`${name}, ${percent}% terpakai`}
      >
        <div
          className={cx('bud__fill', `bud__fill--${status}`)}
          style={{ width: `${barPercent}%` }}
        />
      </div>
    </div>
  )
}
