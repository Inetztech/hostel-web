import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import type { SearchableOption } from "@/components/eb/ebHelpers";

interface EbSearchableSelectProps {
  value: string;
  onChange: (v: string) => void;
  options: SearchableOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  ariaLabel: string;
  disabled?: boolean;
  emptyText?: string;
  noun?: string;
}

/** Searchable Room / Flat dropdown used inside the Add EB Reading dialog. */
export default function EbSearchableSelect({
  value,
  onChange,
  options,
  placeholder = "Select",
  searchPlaceholder = "Search...",
  ariaLabel,
  disabled = false,
  emptyText = "No results found",
  noun = "result",
}: EbSearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const [dropUp, setDropUp] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const trimmed = term.trim().toLowerCase();

  const filtered = useMemo(
    () => (trimmed ? options.filter((o) => o.label.toLowerCase().includes(trimmed)) : options),
    [options, trimmed]
  );

  const selected = options.find((o) => o.value === value);

  const closeMenu = useCallback(() => {
    setOpen(false);
    setTerm("");
    setActiveIdx(0);
  }, []);

  const openMenu = () => {
    if (disabled) return;
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const spaceBelow = window.innerHeight - rect.bottom;
      setDropUp(spaceBelow < 320 && rect.top > spaceBelow);
    }
    const idx = options.findIndex((o) => o.value === value);
    setActiveIdx(idx >= 0 ? idx : 0);
    setOpen(true);
  };

  const pick = (v: string) => {
    onChange(v);
    closeMenu();
    triggerRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const handle = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) closeMenu();
    };
    document.addEventListener("pointerdown", handle);
    return () => document.removeEventListener("pointerdown", handle);
  }, [open, closeMenu]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        e.preventDefault();
        closeMenu();
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, closeMenu]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(`[data-idx="${activeIdx}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIdx, open]);

  useEffect(() => {
    setActiveIdx((i) => Math.min(i, Math.max(filtered.length - 1, 0)));
  }, [filtered.length]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, Math.max(filtered.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = filtered[activeIdx];
      if (item) pick(item.value);
    }
  };

  return (
    <div className="eb-ss" ref={wrapRef}>
      <button
        type="button"
        ref={triggerRef}
        className="eb-ss-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (open ? closeMenu() : openMenu())}
      >
        <span className={`eb-ss-trigger-label ${selected ? "" : "placeholder"}`}>
          {selected ? selected.label : placeholder}
        </span>
        {selected?.hint && <span className="eb-ss-badge">{selected.hint}</span>}
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`eb-ss-chevron ${open ? "open" : ""}`}
        />
      </button>

      {open && (
        <div className={`eb-ss-menu ${dropUp ? "up" : ""}`}>
          <div className="eb-ss-search">
            <Search size={14} color="#64748b" className="shrink-0" aria-hidden="true" />
            <input
              ref={inputRef}
              type="text"
              aria-label={searchPlaceholder}
              placeholder={searchPlaceholder}
              value={term}
              onChange={(e) => {
                setTerm(e.target.value);
                setActiveIdx(0);
              }}
              onKeyDown={handleKeyDown}
            />
            {term && (
              <button
                type="button"
                className="eb-ss-search-clear"
                aria-label="Clear search"
                onClick={() => {
                  setTerm("");
                  setActiveIdx(0);
                  inputRef.current?.focus();
                }}
              >
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="eb-ss-list" role="listbox" aria-label={ariaLabel} ref={listRef}>
            {filtered.map((item, idx) => {
              const isSelected = item.value === value;
              return (
                <button
                  type="button"
                  key={item.value}
                  role="option"
                  aria-selected={isSelected}
                  data-idx={idx}
                  className={`eb-ss-item ${isSelected ? "selected" : ""} ${
                    idx === activeIdx ? "active" : ""
                  }`}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => pick(item.value)}
                >
                  <span className="eb-ss-check">
                    {isSelected && <Check size={14} aria-hidden="true" />}
                  </span>
                  <span className="eb-ss-item-label">{item.label}</span>
                  {item.hint && <span className="eb-ss-badge">{item.hint}</span>}
                </button>
              );
            })}
            {filtered.length === 0 && <div className="eb-ss-empty">{emptyText}</div>}
          </div>

          {filtered.length > 0 && (
            <div className="eb-ss-footer">
              {filtered.length} {noun}
              {filtered.length > 1 ? "s" : ""}
              {trimmed && options.length !== filtered.length ? ` of ${options.length}` : ""}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
