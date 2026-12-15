interface ToggleSwitchProps {
  enabled: boolean;
  label: string;
}

export function ToggleSwitch({ enabled, label }: ToggleSwitchProps) {
  return (
    <button
      type="submit"
      role="switch"
      aria-checked={enabled}
      aria-label={label}
      title={label}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] focus:ring-offset-2 ${
        enabled ? "bg-[var(--accent-primary)]" : "bg-[var(--border-strong)]"
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
          enabled ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}
