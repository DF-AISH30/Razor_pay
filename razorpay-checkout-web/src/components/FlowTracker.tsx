import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Loader2,
  XCircle,
} from 'lucide-react';

export type StepState = 'idle' | 'active' | 'done' | 'warning' | 'error';

export interface FlowStep {
  id: string;
  label: string;
  detail: string;
  state: StepState;
}

interface FlowTrackerProps {
  steps: FlowStep[];
}

function StepIcon({ state }: { state: StepState }) {
  switch (state) {
    case 'done':
      return <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />;
    case 'active':
      return <Loader2 className="h-4 w-4 text-amber-700 animate-spin shrink-0" />;
    case 'warning':
      return <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />;
    case 'error':
      return <XCircle className="h-4 w-4 text-rose-600 shrink-0" />;
    default:
      return <Circle className="h-4 w-4 text-stone-300 shrink-0" />;
  }
}

export function FlowTracker({ steps }: FlowTrackerProps) {
  return (
    <section
      aria-label="Payment flow tracker"
      className="rounded-2xl border border-[#e7e2da] bg-white p-5 shadow-xs"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold tracking-tight text-stone-900">
          Live Payment Sequence
        </h2>
        <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-stone-600">
          Test Mode
        </span>
      </div>
      <ol className="space-y-3">
        {steps.map((step, index) => (
          <li key={step.id} className="flex items-start gap-3">
            <div className="mt-0.5">
              <StepIcon state={step.state} />
            </div>
            <div className="min-w-0 flex-1">
              <p
                className={`text-xs font-medium ${
                  step.state === 'idle' ? 'text-stone-500' : 'text-stone-900'
                }`}
              >
                {index + 1}. {step.label}
              </p>
              <p className="mt-0.5 text-xs text-stone-500 break-words">
                {step.detail}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
