import { Logo } from '../../components/Layout'

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-full">
      <div className="flex flex-1 flex-col justify-center px-6 py-12 sm:px-12 lg:flex-none lg:w-[520px] lg:px-16">
        <div className="mx-auto w-full max-w-sm">
          <Logo className="text-slate-900" />
          <h1 className="mt-10 text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-slate-500">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-sm text-slate-500">{footer}</div>}
        </div>
      </div>
      <div className="relative hidden flex-1 overflow-hidden bg-slate-900 lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(99,102,241,.45),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(139,92,246,.35),transparent_50%)]" />
        <div className="relative flex h-full flex-col justify-end p-14 text-white">
          <div className="mb-10 grid max-w-lg grid-cols-2 gap-3">
            {[['Events', 'Plan every detail'], ['Guests', 'RSVPs & check-in'], ['Pipeline', 'Win more bookings'], ['Budget', 'Track every cost']].map(([a, b]) => (
              <div key={a} className="rounded-xl bg-white/5 p-4 ring-1 ring-white/10 backdrop-blur">
                <p className="text-sm font-semibold">{a}</p>
                <p className="mt-0.5 text-xs text-slate-300">{b}</p>
              </div>
            ))}
          </div>
          <h2 className="max-w-lg text-3xl font-bold leading-tight">Run flawless events, from first inquiry to final applause.</h2>
          <p className="mt-3 max-w-md text-slate-300">One secure workspace for your team to manage events, guests, vendors, leads, tasks and budgets.</p>
        </div>
      </div>
    </div>
  )
}
