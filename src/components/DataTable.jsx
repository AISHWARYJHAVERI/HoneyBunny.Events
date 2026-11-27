import { useMemo, useState } from 'react'
import Icon from './Icon'
import { cx } from './ui'
import { sortBy } from '../lib/db'

const cell = (c, r) => (c.render ? c.render(r) : (r[c.key] || <span className="text-slate-300">—</span>))

/**
 * columns: [{ key, label, render?, sortable?, className?, hideOnMobile? }]
 * Desktop/tablet: sortable table. Phones: stacked cards (first column is the card title).
 */
export default function DataTable({ columns, rows, onRowClick, empty, initialSort, pageSize = 50 }) {
  const [sort, setSort] = useState(initialSort || null)
  const [page, setPage] = useState(0)
  const sorted = useMemo(() => (sort ? sortBy(rows, sort.key, sort.dir) : rows), [rows, sort])
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const cur = Math.min(page, pages - 1)
  const view = sorted.slice(cur * pageSize, cur * pageSize + pageSize)

  if (!rows.length) return empty || null
  const toggle = (c) => {
    if (c.sortable === false) return
    setSort((s) => (s?.key === c.key ? { key: c.key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key: c.key, dir: 'asc' }))
  }
  const [head, ...rest] = columns
  const mobileRest = rest.filter((c) => !c.hideOnMobile)

  return (
    <div>
      {/* Phones, tablets & laptops: cards (two columns from md) */}
      <ul className="grid md:grid-cols-2 xl:hidden">
        {view.map((r) => (
          <li key={r.id} onClick={onRowClick ? () => onRowClick(r) : undefined}
            className={cx('min-w-0 border-b border-slate-900/[0.06] px-4 py-3.5 md:odd:border-r', onRowClick && 'cursor-pointer transition hover:bg-white/50 active:bg-white/60')}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">{cell(head, r)}</div>
              {onRowClick && <Icon name="chevronRight" className="mt-1 h-4 w-4 shrink-0 text-slate-400" />}
            </div>
            {mobileRest.length > 0 && (
              <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2">
                {mobileRest.map((c) => (
                  <div key={c.key} className="min-w-0">
                    <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{c.label}</dt>
                    <dd className={cx('mt-0.5 text-sm text-slate-700', c.wrap ? 'break-words [&_.truncate]:whitespace-normal' : 'truncate')}>{cell(c, r)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        ))}
      </ul>

      {/* Wide screens: sortable table */}
      <div className="scroll-thin hidden overflow-x-auto xl:block">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-slate-900/[0.06] bg-white/30">
              {columns.map((c) => (
                <th key={c.key} scope="col" onClick={() => toggle(c)}
                  className={cx('whitespace-nowrap px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500', c.sortable !== false && 'cursor-pointer select-none hover:text-indigo-600', c.className)}>
                  <span className="inline-flex items-center gap-1">
                    {c.label}
                    {sort?.key === c.key && <Icon name="chevronDown" className={cx('h-3 w-3 text-indigo-600', sort.dir === 'asc' && 'rotate-180')} strokeWidth={2.5} />}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-900/[0.05]">
            {view.map((r) => (
              <tr key={r.id} onClick={onRowClick ? () => onRowClick(r) : undefined} className={cx('transition-colors', onRowClick && 'cursor-pointer hover:bg-white/55')}>
                {columns.map((c) => (
                  <td key={c.key} className={cx('px-4 py-3 text-slate-700', c.wrap ? 'min-w-[9rem] max-w-[15rem] whitespace-normal [&_.truncate]:whitespace-normal' : 'whitespace-nowrap', c.className)}>{cell(c, r)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-900/[0.06] px-4 py-2.5 text-xs text-slate-500">
          <span>{cur * pageSize + 1}–{Math.min(sorted.length, (cur + 1) * pageSize)} of {sorted.length}</span>
          <div className="flex gap-1">
            <button type="button" disabled={cur === 0} onClick={() => setPage(cur - 1)} className="rounded-lg px-2.5 py-1.5 font-semibold hover:bg-white/60 disabled:opacity-40">Previous</button>
            <button type="button" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} className="rounded-lg px-2.5 py-1.5 font-semibold hover:bg-white/60 disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </div>
  )
}
