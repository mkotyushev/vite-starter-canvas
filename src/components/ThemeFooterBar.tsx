import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

export type ThemePreference = "system" | "light" | "dark";

export const THEME_STORAGE_KEY = "halo-monograph-theme";

/**
 * Executed synchronously in <head> before first paint so dark-mode users
 * never experience a light flash on SSR load or reload.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k="${THEME_STORAGE_KEY}";var p=localStorage.getItem(k);if(p!=="light"&&p!=="dark"&&p!=="system"){p="system";}var s=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches;var d=p==="dark"||(p==="system"&&s);document.documentElement.classList.toggle("dark",d);document.documentElement.dataset.themePref=p;}catch(e){}})();`;

function readStoredPreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === "light" || raw === "dark" || raw === "system") return raw;
  } catch {
    // Ignore storage restriction inside sandboxed preview frames
  }
  return "system";
}

function getSystemDark(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function applyDocumentTheme(pref: ThemePreference, systemDark: boolean): void {
  if (typeof document === "undefined") return;
  const isDark = pref === "dark" || (pref === "system" && systemDark);
  document.documentElement.classList.toggle("dark", isDark);
  document.documentElement.dataset.themePref = pref;
}

export function ThemeFooterBar() {
  // Start with SSR-safe defaults; hydrate exact stored + OS state on mount
  const [pref, setPref] = useState<ThemePreference>("system");
  const [systemDark, setSystemDark] = useState<boolean>(false);
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    const stored = readStoredPreference();
    const sysDark = getSystemDark();
    setPref(stored);
    setSystemDark(sysDark);
    setMounted(true);
    applyDocumentTheme(stored, sysDark);

    if (typeof window.matchMedia !== "function") return;
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => {
      setSystemDark(e.matches);
      applyDocumentTheme(readStoredPreference(), e.matches);
    };
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const selectTheme = (next: ThemePreference) => {
    setPref(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage restriction inside sandboxed preview frames
    }
    applyDocumentTheme(next, getSystemDark());
  };

  const options: Array<{
    id: ThemePreference;
    label: string;
    title: string;
    Icon: typeof Monitor;
  }> = [
    { id: "system", label: "System", title: "Follow OS light/dark preference automatically", Icon: Monitor },
    { id: "light", label: "Light", title: "Warm Archival Paper light theme", Icon: Sun },
    { id: "dark", label: "Dark", title: "Warm Obsidian dark theme", Icon: Moon },
  ];

  const sysLabel = systemDark ? "Dark" : "Light";

  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-3.5 pb-1 font-mono text-[11px] text-muted-foreground">
      <span>White Circle Halo Competition · Editorial Research Monograph</span>

      <div className="inline-flex items-center gap-2.5">
        {mounted && (
          <span className="text-[10.5px] text-muted-foreground">
            {pref === "system" ? `Auto → ${sysLabel}` : `OS: ${sysLabel}`}
          </span>
        )}
        <div
          role="group"
          aria-label="Color theme"
          className="inline-flex items-center gap-0.5 rounded-md border border-border bg-paper-warm p-0.5"
        >
          {options.map(({ id, label, title, Icon }) => {
            const active = mounted ? pref === id : id === "system";
            return (
              <button
                key={id}
                type="button"
                title={title}
                aria-pressed={active}
                onClick={() => selectTheme(id)}
                className={`inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-[11px] transition ${
                  active
                    ? "bg-card font-semibold text-foreground shadow-2xs ring-1 ring-border"
                    : "font-medium text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
