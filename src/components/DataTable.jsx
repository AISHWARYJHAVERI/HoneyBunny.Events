import { useMemo, useState } from 'react'
import Icon from './Icon'
import { cx } from './ui'
import { sortBy } from '../lib/db'

/** columns: [{ key, label, render?, sortable?, className?, hideOnMobile? }] */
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
  return (
    <div>
      <div className="scroll-thin overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50/80">
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" onClick={() => toggle(c)}
                  className={cx('whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500', c.sortable !== false && 'cursor-pointer select-none hover:text-slate-800', c.hideOnMobile && 'hidden md:table-cell', c.className)}>
                  <span className="inline-flex items-center gap-1">
                    {c.label}
                    {sort?.key === c.key && <Icon name="chevronDown" className={cx('h-3 w-3', sort.dir === 'asc' && 'rotate-180')} strokeWidth={2.5} />}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {view.map((r) => (
              <tr key={r.id} onClick={onRowClick ? () => onRowClick(r) : undefined} className={cx(onRowClick && 'cursor-pointer hover:bg-slate-50')}>
                {columns.map((c) => (
                  <td key={c.key} className={cx('whitespace-nowrap px-4 py-3 text-slate-700', c.hideOnMobile && 'hidden md:table-cell', c.className)}>
                    {c.render ? c.render(r) : (r[c.key] || <span className="text-slate-300">—</span>)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2.5 text-xs text-slate-500">
          <span>{cur * pageSize + 1}–{Math.min(sorted.length, (cur + 1) * pageSize)} of {sorted.length}</span>
          <div className="flex gap-1">
            <button type="button" disabled={cur === 0} onClick={() => setPage(cur - 1)} className="rounded-md px-2 py-1 hover:bg-slate-100 disabled:opacity-40">Previous</button>
            <button type="button" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} className="rounded-md px-2 py-1 hover:bg-slate-100 disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </div>
  )
}
