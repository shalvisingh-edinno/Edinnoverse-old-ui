'use client';

import { useMemo, useState } from 'react';
import { Check, ChevronRight, CircuitBoard } from 'lucide-react';
import type { Class8CircuitAssemblyConfig } from './circuitTypes';

interface Class8CircuitAssemblyProps {
  config: Class8CircuitAssemblyConfig;
  onComplete?: (options?: { navigate?: boolean }) => void;
}

export function Class8CircuitAssembly({ config, onComplete }: Class8CircuitAssemblyProps) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const doneCount = useMemo(
    () => config.connections.filter((c) => checked[c.id]).length,
    [checked, config.connections],
  );
  const allDone = doneCount === config.connections.length && config.connections.length > 0;

  const toggle = (id: string) => {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 overflow-auto p-4 sm:p-6">
      <header className="rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-emerald-500/20 p-2 text-emerald-300">
            <CircuitBoard size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="m-0 text-lg font-bold text-white sm:text-xl">{config.title}</h2>
            <p className="mt-1 m-0 text-sm text-white/70">
              Confirm each wire from the project guide, then complete assembly to unlock coding.
            </p>
            <p className="mt-2 m-0 text-xs text-white/50">
              Components: {config.components.join(' · ')}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white">
            {doneCount}/{config.connections.length}
          </span>
        </div>
      </header>

      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {config.connections.map((row) => {
          const isOn = Boolean(checked[row.id]);
          return (
            <li key={row.id}>
              <button
                type="button"
                onClick={() => toggle(row.id)}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
                  isOn
                    ? 'border-emerald-400/50 bg-emerald-500/15'
                    : 'border-white/10 bg-white/5 hover:border-white/25'
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                    isOn ? 'border-emerald-300 bg-emerald-500 text-white' : 'border-white/30 text-transparent'
                  }`}
                >
                  <Check size={14} />
                </span>
                <span className="min-w-0 flex-1 text-sm text-white">
                  <span className="font-semibold">{row.from}</span>
                  <span className="mx-2 text-white/40">→</span>
                  <span className="font-semibold text-emerald-200">{row.to}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto flex justify-end pt-2">
        <button
          type="button"
          disabled={!allDone}
          onClick={() => onComplete?.({ navigate: true })}
          className="diy-domain-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
        >
          Complete Assembly
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

export function createClass8CircuitAssembly(config: Class8CircuitAssemblyConfig) {
  function AssemblyLab({ onComplete }: { onComplete?: (options?: { navigate?: boolean }) => void }) {
    return <Class8CircuitAssembly config={config} onComplete={onComplete} />;
  }
  AssemblyLab.displayName = 'Class8CircuitAssemblyLab';
  return AssemblyLab;
}
