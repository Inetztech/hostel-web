import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import type { Room } from "@/lib/types";
import { naturalCompare } from "@/components/eb/ebHelpers";

/** Searchable room filter dropdown for the EBReadingsPage toolbar. */
export default function EbRoomFilterDropdown({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: Room[];
}) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 220,
  });
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const trimmed = term.trim().toLowerCase();

  const sortedOptions = useMemo(
    () => [...options].sort((a, b) => naturalCompare(a.roomNumber, b.roomNumber)),
    [options]
  );

  const filtered = useMemo(
    () =>
      trimmed
        ? sortedOptions.filter((r) => String(r.roomNumber ?? "").toLowerCase().includes(trimmed))
        : sortedOptions,
    [sortedOptions, trimmed]
  );

  const items = useMemo(
    () => [
      ...(trimmed ? [] : [{ id: "all", label: "All Rooms" }]),
      ...filtered.map((r) => ({ id: String(r.id), label: String(r.roomNumber) })),
    ],
    [filtered, trimmed]
  );

  const selectedLabel =
    value === "all"
      ? "All Rooms"
      : (options.find((r) => String(r.id) === value)?.roomNumber ?? "Room");

  const closeMenu = useCallback(() => {
    setOpen(false);
    setTerm("");
    setActiveIdx(0);
  }, []);

  const openMenu = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const width = Math.min(Math.max(rect.width, 220), window.innerWidth - 16);
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
      setMenuPos({ top: rect.bottom + 4, left, width });
    }
    setOpen(true);
  };

  const pick = (id: string) => {
    onChange(id);
    closeMenu();
  };

  useEffect(() => {
    if (!open) return;
    const handle = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) closeMenu();
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open, closeMenu]);

  useEffect(() => {
    if (!open) return;
    const onScroll = (e: Event) => {
      if (listRef.current && e.target instanceof Node && listRef.current.contains(e.target)) return;
      closeMenu();
    };
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", closeMenu);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", closeMenu);
    };
  }, [open, closeMenu]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(`[data-idx="${activeIdx}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIdx, open]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, Math.max(items.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = items[activeIdx];
      if (item) pick(item.id);
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeMenu();
    }
  };

  return (
    <div className="eb-room-dd w-[150px]" ref={wrapRef}>
      <button
        type="button"
        ref={triggerRef}
        className="eb-room-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Filter by room"
        onClick={() => (open ? closeMenu() : openMenu())}
      >
        <span className="eb-room-trigger-label">{selectedLabel}</span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`eb-room-chevron ${open ? "open" : ""}`}
        />
      </button>

      {open && (
        <div
          className="eb-room-menu"
          style={{ top: menuPos.top, left: menuPos.left, width: menuPos.width }}
        >
          <div className="eb-room-search">
            <Search size={14} color="#64748b" className="shrink-0" aria-hidden="true" />
            <input
              ref={inputRef}
              type="text"
              aria-label="Search rooms"
              placeholder="Search room..."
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
                className="eb-room-search-clear"
                aria-label="Clear room search"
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

          <div className="eb-room-list" role="listbox" aria-label="Rooms" ref={listRef}>
            {items.map((item, idx) => {
              const isSelected = item.id === value;
              return (
                <button
                  type="button"
                  key={item.id}
                  role="option"
                  aria-selected={isSelected}
                  data-idx={idx}
                  className={`eb-room-item ${isSelected ? "selected" : ""} ${
                    idx === activeIdx ? "active" : ""
                  }`}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => pick(item.id)}
                >
                  <span className="eb-room-check">
                    {isSelected && <Check size={14} aria-hidden="true" />}
                  </span>
                  {item.label}
                </button>
              );
            })}
            {filtered.length === 0 && <div className="eb-room-empty">No rooms found</div>}
          </div>
        </div>
      )}
    </div>
  );
}
