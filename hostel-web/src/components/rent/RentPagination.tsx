import { useMemo } from "react";
import { MoreHorizontal } from "lucide-react";

interface RentPaginationProps {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  visibleCount: number;
  onPageChange: (page: number) => void;
}

const getPageNumbers = (current: number, total: number): (number | "...")[] => {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "...")[] = [1];
  if (current > 3) pages.push("...");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) pages.push(i);
  if (current < total - 2) pages.push("...");
  pages.push(total);
  return pages;
};

/** Pagination footer for RentPage with numbered pages, ellipses, and record count. */
export default function RentPagination({
  currentPage,
  pageSize,
  totalItems,
  totalPages,
  visibleCount,
  onPageChange,
}: RentPaginationProps) {
  const pageNumbers = useMemo(
    () => getPageNumbers(currentPage + 1, totalPages),
    [currentPage, totalPages]
  );

  return (
    <div className="rent-mobile-pagination flex items-center justify-between px-5 py-4 border-t border-[#f1f5f9]">
      <div className="text-[13px] text-[#475569]" aria-live="polite">
        Showing {visibleCount === 0 ? 0 : currentPage * pageSize + 1} to{" "}
        {Math.min((currentPage + 1) * pageSize, totalItems)} of {totalItems} records
      </div>
      <nav aria-label="Pagination" className="flex gap-2 rt-page-row">
        <button
          type="button"
          className="rt-page-btn"
          aria-label="Previous page"
          disabled={currentPage === 0}
          onClick={() => onPageChange(Math.max(0, currentPage - 1))}
        >
          <span aria-hidden="true">&#8249;</span>
        </button>

        {pageNumbers.map((p, idx) =>
          p === "..." ? (
            <span
              key={`ellipsis-${idx}`}
              className="rt-page-btn rt-page-ellipsis"
              aria-hidden="true"
            >
              <MoreHorizontal size={14} />
            </span>
          ) : (
            <button
              type="button"
              key={p}
              className={`rt-page-btn ${p === currentPage + 1 ? "active" : ""}`}
              aria-label={`Page ${p}`}
              aria-current={p === currentPage + 1 ? "page" : undefined}
              onClick={() => onPageChange(p - 1)}
            >
              {p}
            </button>
          )
        )}

        <button
          type="button"
          className="rt-page-btn"
          aria-label="Next page"
          disabled={currentPage + 1 >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages - 1, currentPage + 1))}
        >
          <span aria-hidden="true">&#8250;</span>
        </button>
      </nav>
    </div>
  );
}
