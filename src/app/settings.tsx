import { useId, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { changeWorkspace, getSettings, type Settings } from "./api";
import { useWorkspace } from "./workspace";

/** The workspace's settings. A change shows at once and goes back if it could not be saved. */
export function useSettings() {
  const { place, admin } = useWorkspace();
  const queryClient = useQueryClient();
  const key = ["settings", place.id];
  const query = useQuery({ queryKey: key, queryFn: getSettings });
  const save = useMutation({
    mutationFn: (settings: Partial<Settings>) => changeWorkspace({ settings }),
    onSuccess: (r) => { queryClient.setQueryData(key, r.settings); queryClient.invalidateQueries({ queryKey: ["audit", place.id] }); },
  });
  const now = query.data && { ...query.data, ...(save.isPending ? save.variables : {}) };
  return { query, now, save, locked: !admin || save.isPending, admin };
}

export function Switch({ name, on, disabled, onChange, children }: { name: string; on: boolean; disabled: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  const id = useId();
  return (
    <div className="rule">
      <div><h3 id={id}>{name}</h3>{children}</div>
      <button type="button" role="switch" className="switch" aria-checked={on} aria-labelledby={id} disabled={disabled} onClick={() => onChange(!on)}>
        <i aria-hidden="true" /><span aria-hidden="true">{on ? "On" : "Off"}</span>
      </button>
    </div>
  );
}

export function Choice<T extends string>({ name, value, options, disabled, onChange, children }: { name: string; value: T; options: [T, string][]; disabled: boolean; onChange: (v: T) => void; children: ReactNode }) {
  const id = useId();
  return (
    <div className="rule">
      <div><h3 id={id}>{name}</h3>{children}</div>
      <select aria-labelledby={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value as T)}>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </div>
  );
}
