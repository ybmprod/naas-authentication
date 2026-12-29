"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

type ThemeChoice = "light" | "system" | "dark";

function applyTheme(choice: ThemeChoice) {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const resolved = choice === "dark" || (choice === "system" && prefersDark) ? "dark" : "light";
  document.documentElement.dataset.theme = resolved;
}

export function ThemeToggle() {
  const [choice, setChoice] = useState<ThemeChoice>("system");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("opengate-theme");
      if (saved === "light" || saved === "dark" || saved === "system") {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setChoice(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  function select(next: ThemeChoice) {
    setChoice(next);
    try {
      localStorage.setItem("opengate-theme", next);
    } catch {
      // Ignore storage errors
    }
    applyTheme(next);
  }

  const options: Array<{ value: ThemeChoice; label: string; icon: React.ReactNode }> = [
    { value: "light", label: "Light", icon: <Sun className="h-3.5 w-3.5" /> },
    { value: "system", label: "System", icon: <Monitor className="h-3.5 w-3.5" /> },
    { value: "dark", label: "Dark", icon: <Moon className="h-3.5 w-3.5" /> },
  ];

  return (
    <div
      role="group"
      aria-label="Theme Switcher"
      className="inline-flex items-center rounded-md p-0.5"
      style={{ background: "var(--color-surface-subtle)", boxShadow: "0 0 0 1px var(--color-border)" }}
    >
      {options.map((opt) => {
        const active = choice === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => select(opt.value)}
            aria-label={`Switch To ${opt.label} Theme`}
            aria-pressed={active}
            className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded px-2 text-xs font-medium transition-colors"
            style={{
              background: active ? "var(--color-surface)" : "transparent",
              color: active ? "var(--color-text)" : "var(--color-text-tertiary)",
              boxShadow: active ? "0 0 0 1px var(--color-border)" : "none",
            }}
          >
            {opt.icon}
          </button>
        );
      })}
    </div>
  );
}
