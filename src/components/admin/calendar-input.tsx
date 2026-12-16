"use client";

import { useEffect, useRef, useState } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from "lucide-react";

interface CalendarInputProps {
  name: string;
  defaultValue?: string;
  required?: boolean;
  includeTime?: boolean;
  placeholder?: string;
}

const DAYS_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function formatDisplay(val: string, includeTime: boolean): string {
  if (!val) return "";
  const [datePart, timePart] = val.split("T");
  const [y, m, d] = datePart.split("-").map(Number);
  if (!y || !m || !d) return val;
  const date = new Date(y, m - 1, d);
  const formatted = date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  return includeTime && timePart ? `${formatted}, ${timePart.slice(0, 5)}` : formatted;
}

export function CalendarInput({
  name,
  defaultValue = "",
  required = false,
  includeTime = false,
  placeholder = "Pilih tanggal...",
}: CalendarInputProps) {
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const initialDate = (() => {
    if (defaultValue) {
      const [y, m] = defaultValue.split("T")[0].split("-").map(Number);
      if (y && m) return new Date(y, m - 1, 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  })();

  const [viewMonth, setViewMonth] = useState<Date>(initialDate);
  const [timeStr, setTimeStr] = useState<string>(() => {
    if (includeTime && defaultValue.includes("T")) {
      return defaultValue.split("T")[1].slice(0, 5);
    }
    return "08:00";
  });

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const selectedDatePart = value ? value.split("T")[0] : "";

  const selectDay = (day: number) => {
    const mm = String(month + 1).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    const dateStr = `${year}-${mm}-${dd}`;
    setValue(includeTime ? `${dateStr}T${timeStr}` : dateStr);
    if (!includeTime) setOpen(false);
  };

  const handleTimeChange = (nextTime: string) => {
    setTimeStr(nextTime);
    if (selectedDatePart) {
      setValue(`${selectedDatePart}T${nextTime}`);
    }
  };

  return (
    <div ref={wrapperRef} className="relative">
      <input type="hidden" name={name} value={value} />

      <div className="relative flex items-center">
        <input
          type="text"
          readOnly
          required={required}
          value={formatDisplay(value, includeTime)}
          placeholder={placeholder}
          onClick={() => setOpen((o) => !o)}
          className="w-full cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] py-2 pl-3.5 pr-16 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
        />
        <div className="absolute right-2 flex items-center gap-1">
          {!required && value && (
            <button
              type="button"
              onClick={() => setValue("")}
              aria-label="Hapus tanggal"
              className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--status-danger)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-label="Buka kalender"
            className="rounded p-1 text-[var(--accent-primary)] hover:bg-[var(--bg-secondary)]"
          >
            <CalendarIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1.5 w-72 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 shadow-xl">
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewMonth(new Date(year, month - 1, 1))}
              className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              {viewMonth.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}
            </span>
            <button
              type="button"
              onClick={() => setViewMonth(new Date(year, month + 1, 1))}
              className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[var(--text-muted)]">
            {DAYS_ID.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
              const mm = String(month + 1).padStart(2, "0");
              const dd = String(day).padStart(2, "0");
              const isSelected = selectedDatePart === `${year}-${mm}-${dd}`;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => selectDay(day)}
                  className={`h-8 w-8 rounded-lg font-medium transition-colors ${
                    isSelected
                      ? "bg-[var(--accent-primary)] text-[var(--accent-primary-foreground)]"
                      : "text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {includeTime && (
            <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Jam:</label>
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={timeStr}
                  onChange={(e) => handleTimeChange(e.target.value)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1 text-xs text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg bg-[var(--accent-primary)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-primary-foreground)]"
                >
                  OK
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
