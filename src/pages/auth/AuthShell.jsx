import { Logo } from '../../components/Layout'
import Icon from '../../components/Icon'

const FEATURES = [
  ['ticket', 'Events', 'Plan every detail'],
  ['users', 'Guests', 'RSVPs & check-in'],
  ['funnel', 'Pipeline', 'Win more bookings'],
  ['money', 'Budget', 'Track every cost'],
]

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-dvh">
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-8 lg:w-[560px] lg:flex-none">
        <div className="w-full max-w-md">
          <Logo className="mb-8 justify-center lg:justify-start" />
          <div className="glass-strong rounded-3xl p-6 sm:p-8">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{title}</h1>
            {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
            <div className="mt-7">{children}</div>
          </div>
          {footer && <div className="mt-6 text-center text-sm text-slate-600">{footer}</div>}
        </div>
      </div>
      <div className="relative m-3 hidden flex-1 overflow-hidden rounded-[2rem] bg-slate-950 lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(129,140,248,.55),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(217,70,239,.40),transparent_55%),radial-gradient(circle_at_60%_60%,rgba(56,189,248,.25),transparent_45%)]" />
        <div className="absolute -right-24 top-24 h-72 w-72 rounded-full bg-indigo-500/30 blur-3xl" />
        <div className="relative flex h-full flex-col justify-end p-14 text-white">
          <div className="mb-10 grid max-w-lg grid-cols-2 gap-3">
            {FEATURES.map(([icon, a, b]) => (
              <div key={a} className="glass-dark rounded-2xl p-4 shadow-xl">
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20"><Icon name={icon} className="h-5 w-5" /></div>
                <p className="text-sm font-bold">{a}</p>
                <p className="mt-0.5 text-xs text-slate-300">{b}</p>
              </div>
            ))}
          </div>
          <h2 className="max-w-lg text-4xl font-extrabold leading-tight tracking-tight">Run flawless events, from first inquiry to final applause.</h2>
          <p className="mt-4 max-w-md text-slate-300">One secure workspace for your team to manage events, guests, vendors, leads, tasks and budgets.</p>
        </div>
      </div>
    </div>
  )
}
