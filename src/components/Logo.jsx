import { cx } from './ui'

export function Logo({ className, light = false }) {
  return (
    <div className={cx('flex items-center gap-2.5', className)}>
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 shadow-glow ring-1 ring-white/40">
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round"><path d="M6 7h12M6 12h8M6 17h12" /></svg>
      </div>
      <span className={cx('text-[17px] font-extrabold tracking-tight', light ? 'text-white' : 'text-slate-900')}>Hunny<span className={light ? 'text-indigo-200' : 'text-gradient'}>Bunny</span></span>
    </div>
  )
}
