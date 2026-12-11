/** Scoped styles for the Rent Collection page, filter dropdown, and pagination bar. */
export const RENT_PAGE_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
  .rt-wrap { font-family: 'Inter', sans-serif; padding: 20px 10px; max-width: none; margin: 0 auto; }

  .rt-header { margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; }
  .rt-title { font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 4px; }
  .rt-subtitle { font-size: 13px; color: #475569; font-weight: 500; }

  .rt-layout { display: flex; flex-direction: column; gap: 24px; align-items: stretch; }
  @media (min-width: 1536px) { .rt-layout { flex-direction: row; } .rt-content { flex: 1; min-width: 0; } .rt-sidebar { width: 340px; flex-shrink: 0; } }

  .rt-panel { background: #fff; border-radius: 16px; border: 1px solid #f1f5f9; box-shadow: 0 1px 3px rgba(0,0,0,0.02); overflow: hidden; margin-bottom: 24px; }
  .rt-panel-header { padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #f1f5f9; }
  .rt-panel-title { font-size: 15px; font-weight: 700; color: #0f172a; }

  .rt-table { width: 100%; table-layout: fixed; border-collapse: collapse; min-width: 0; }
  .rt-table th { font-size: 10px; font-weight: 700; color: #475569; text-transform: uppercase; padding: 12px 8px; text-align: left; border-bottom: 1px solid #f1f5f9; background: #fafafa; letter-spacing: 0.3px; line-height: 1.35; vertical-align: middle; overflow-wrap: normal; word-break: normal; hyphens: none; }
  .rt-table td { padding: 10px 8px; border-bottom: 1px solid #f8fafc; vertical-align: middle; font-size: 12px; overflow-wrap: normal; word-break: normal; hyphens: none; }
  .rt-table tr:hover { background: #fdfcff; }
  .rt-empty { color: #475569; }
  .rt-table .rt-value { font-size: 12px; }
  .rt-table .rt-tenant-name { font-size: 12px; line-height: 1.25; }
  .rt-table .rt-tenant-phone { font-size: 10px; }
  .rt-table .rt-room { font-size: 12px; }
  .rt-table .rt-room-type { white-space: nowrap; font-size: 10px; padding: 2px 5px; }
  .rt-table .rt-tenant-name { overflow-wrap: normal; word-break: normal; }
  .rt-table .rt-avatar { display: none; }
  @media (min-width: 1500px) { .rt-table .rt-avatar { display: flex; width: 26px; height: 26px; font-size: 10px; margin-right: 8px; } }
  .rt-table .rt-status { padding: 2px 0; font-size: 10.5px; gap: 4px; white-space: nowrap; overflow-wrap: normal; word-break: normal; }
  .rt-table .rt-status::before { flex-shrink: 0; }
  .rt-table td.rt-actions-cell { overflow-wrap: normal; }
  @media (max-width: 1199px) { .rt-table { min-width: 1000px; } }

  .rt-avatar { width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; margin-right: 12px; flex-shrink: 0; }
  .rt-tenant-name { font-size: 13px; font-weight: 600; color: #0f172a; }
  .rt-tenant-phone { font-size: 11px; color: #475569; margin-top: 2px; }

  .rt-room { font-size: 13px; font-weight: 600; color: #0f172a; }
  .rt-room-type { font-size: 10px; font-weight: 600; padding: 2px 6px; border-radius: 4px; display: inline-block; margin-top: 4px; }
  .rt-value { font-size: 13px; font-weight: 600; color: #0f172a; }
  .rt-value.muted { color: #64748b; font-weight: 500; }
  .rt-date { font-size: 13px; font-weight: 500; color: #475569; }

  .rt-status { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; background: #fff; }
  .rt-status::before { content: ''; width: 6px; height: 6px; border-radius: 50%; }
  .rt-status.paid { color: #15803d; }
  .rt-status.paid::before { background: #15803d; }
  .rt-status.pending { color: #c2410c; }
  .rt-status.pending::before { background: #c2410c; }
  .rt-status.overdue { color: #be123c; }
  .rt-status.overdue::before { background: #be123c; }
  .rt-status.not-due { color: #1d4ed8; }
  .rt-status.not-due::before { background: #1d4ed8; }
  .rt-status.ungenerated { color: #475569; }
  .rt-status.ungenerated::before { background: #475569; }

  .rt-eb-badge { font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 20px; display: inline-block; }
  .rt-eb-badge.refund { color: #15803d; background: #f0fdf4; }
  .rt-eb-badge.due    { color: #be123c; background: #fef2f2; }
  .rt-eb-badge.even   { color: #475569; background: #f8fafc; }

  .rt-chart-container { padding: 20px; display: flex; flex-direction: column; align-items: center; position: relative; }

  .rt-sum-item { display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px dashed #e2e8f0; }
  .rt-sum-item:last-child { border-bottom: none; }

  .rt-loading-cell { padding: 40px 0; text-align: center; color: #475569; font-size: 13px; }
  .rt-spinner { display: inline-block; width: 16px; height: 16px; border: 2px solid #e2e8f0; border-top-color: #5200FF; border-radius: 50%; animation: rt-spin 0.7s linear infinite; vertical-align: -3px; margin-right: 8px; }
  @keyframes rt-spin { to { transform: rotate(360deg); } }
  .rt-refresh-bar { height: 2px; background: linear-gradient(90deg, transparent, #5200FF, transparent); background-size: 200% 100%; animation: rt-bar 1s linear infinite; }
  @keyframes rt-bar { from { background-position: 200% 0; } to { background-position: -200% 0; } }
  @media (prefers-reduced-motion: reduce) { .rt-spinner, .rt-refresh-bar { animation: none; } }

  .rt-room-dd { position: relative; }
  .rt-room-trigger {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    width: 100%; height: 36px; padding: 0 12px;
    border: 1px solid #e2e8f0; border-radius: 6px; background: #fff;
    font-size: 14px; font-weight: 500; color: #475569; cursor: pointer; text-align: left;
  }
  .rt-room-trigger:focus-visible { outline: none; border-color: #5200FF; box-shadow: 0 0 0 3px rgba(82,0,255,0.12); }
  .rt-room-trigger-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .rt-room-chevron { color: #64748b; flex-shrink: 0; transition: transform 0.15s; }
  .rt-room-chevron.open { transform: rotate(180deg); }
  .rt-room-menu {
    position: fixed; z-index: 60;
    background: #fff; border: 1px solid #e2e8f0; border-radius: 10px;
    box-shadow: 0 8px 24px rgba(15,23,42,0.12); padding: 6px;
  }
  .rt-room-search {
    display: flex; align-items: center; gap: 8px;
    border: 1px solid #e2e8f0; border-radius: 8px; padding: 0 10px; height: 34px;
    margin-bottom: 6px; background: #fafafa;
  }
  .rt-room-search:focus-within { border-color: #5200FF; box-shadow: 0 0 0 3px rgba(82,0,255,0.12); background: #fff; }
  .rt-room-search input { border: none; outline: none; width: 100%; font-size: 13px; background: transparent; min-width: 0; }
  .rt-room-search input::placeholder { color: #64748b; }
  .rt-room-search-clear { display: flex; align-items: center; justify-content: center; width: 20px; height: 20px; border: none; background: transparent; border-radius: 4px; color: #64748b; cursor: pointer; flex-shrink: 0; }
  .rt-room-search-clear:hover { background: #e2e8f0; }
  .rt-room-list { max-height: 260px; overflow-y: auto; }
  .rt-room-item {
    display: flex; align-items: center; gap: 8px; width: 100%;
    padding: 8px 10px; border: none; background: transparent; border-radius: 8px;
    font-size: 13.5px; font-weight: 500; color: #334155; cursor: pointer; text-align: left;
  }
  .rt-room-item.active { background: #f8fafc; }
  .rt-room-item.selected { background: #f3e8ff; color: #5200FF; font-weight: 600; }
  .rt-room-check { width: 14px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .rt-room-empty { padding: 12px 10px; font-size: 12.5px; color: #64748b; text-align: center; }

  .rt-page-row { flex-wrap: wrap; }
  .rt-page-btn {
    width: 32px; height: 32px; min-width: 32px; border-radius: 6px;
    border: 1px solid #e2e8f0; display: flex; align-items: center;
    justify-content: center; color: #475569; background: #fff;
    font-weight: 500; font-size: 14px; cursor: pointer;
  }
  .rt-page-btn:hover:not(:disabled) { background: #f8fafc; }
  .rt-page-btn:focus-visible { outline: 2px solid #5200FF; outline-offset: 2px; }
  .rt-page-btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .rt-page-btn.active { background: #5200FF; border-color: #5200FF; color: #fff; }
  .rt-page-ellipsis { cursor: default; color: #64748b; }

  .rt-wrap, .rt-layout, .rt-content, .rt-panel { min-width: 0; }
  .rt-table-scroll { width: 100%; max-width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
  .rt-table-scroll:focus, .rt-table-scroll:focus-visible { outline: none; }
  @media (max-width: 767px) {
    .rt-wrap { width: 100%; max-width: 100%; padding: 14px 10px 24px; }
    .rt-layout { width: 100%; gap: 12px; }
    .rt-layout > div { width: 100%; max-width: 100%; min-width: 0; }
    .rt-header { margin-bottom: 14px; }
    .rt-title { font-size: 20px; }
    .rt-panel { width: 100%; max-width: 100%; margin-bottom: 12px; border-radius: 12px; }
    .rt-panel-header { padding: 14px 12px; gap: 10px; flex-wrap: wrap; }
    .rt-panel-title { font-size: 15px; }
    .rt-panel-header button { min-height: 36px; font-size: 12px; white-space: nowrap; }
    .rent-mobile-filters {
      display: grid !important;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px !important;
      padding: 12px !important;
      align-items: stretch;
    }
    .rent-mobile-filters > div { width: 100% !important; min-width: 0 !important; max-width: 100%; }
    .rent-mobile-filters [role="combobox"] { width: 100%; min-width: 0; font-size: 12px; padding-left: 8px; padding-right: 8px; }
    .rent-mobile-filters input { width: 100%; min-width: 0; font-size: 12px; }
    .rt-room-trigger { font-size: 12px; padding: 0 8px; }
    .rent-mobile-filters > div:has(input) { grid-column: 1 / -1; }
    .rent-mobile-filters > button { grid-column: 1 / -1; justify-self: start; margin-left: 0 !important; min-height: 36px; }
    .rt-table { min-width: 1000px; }
    .rt-table th, .rt-table td { padding: 10px 8px; }
    .rent-mobile-pagination { padding: 12px !important; gap: 10px; flex-wrap: wrap; }
    .rent-mobile-pagination > div { font-size: 12px; }
    .rent-mobile-pagination nav { margin-left: auto; max-width: 100%; }
    .rt-page-btn { width: 30px; height: 30px; min-width: 30px; }
  }
  @media (max-width: 359px) {
    .rt-wrap { padding: 10px 6px 18px; }
    .rent-mobile-filters { gap: 7px !important; padding: 9px !important; }
    .rt-panel-header { padding: 12px 9px; }
  }
`;
