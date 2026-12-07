import Navbar from "@/components/Navbar";

/** Temporary maintenance placeholder shown on pages flagged as under maintenance. */
export default function MaintenancePageNotice() {
  return (
    <div className="min-h-screen bg-white font-['Plus_Jakarta_Sans',sans-serif] text-[#343434] flex flex-col selection:bg-[#00AEEF] selection:text-white">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-20">
        <p className="text-xl sm:text-2xl font-bold text-[#343434] text-center">
          Website under maintenance
        </p>
      </main>
    </div>
  );
}
