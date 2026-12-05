import React, { useMemo, useState } from 'react';
import {
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  MapPin,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Search,
  Sun,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import {
  CAMPUS_CATEGORIES,
  CAMPUS_LOCATIONS,
  CAMPUS_ZONES,
  CampusLocation,
} from './data/campusData';
import { CampusViewport3D } from './components/CampusViewport3D';

type GroupMode = 'zone' | 'category';

function formatThaiTime(hourFloat: number): { clock: string; period: string } {
  const h = Math.floor(hourFloat) % 24;
  const m = Math.round((hourFloat - Math.floor(hourFloat)) * 60) % 60;
  const clock = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} น.`;
  let period = 'กลางวัน';
  if (h >= 5 && h < 9) period = 'เช้า';
  else if (h >= 9 && h < 16) period = 'กลางวัน';
  else if (h >= 16 && h < 19) period = 'เย็น';
  else period = 'กลางคืน';
  return { clock, period };
}

export function App() {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [groupMode, setGroupMode] = useState<GroupMode>('zone');
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [mobileTimeOpen, setMobileTimeOpen] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState<number>(13.5);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [overviewNonce, setOverviewNonce] = useState<number>(0);

  const isNight = timeOfDay >= 18.5 || timeOfDay < 6.0;
  const timeDisplay = formatThaiTime(timeOfDay);

  const selectedLocation = useMemo(
    () => CAMPUS_LOCATIONS.find((loc) => loc.id === selectedId) ?? null,
    [selectedId]
  );

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return CAMPUS_LOCATIONS;
    return CAMPUS_LOCATIONS.filter((loc) => {
      if (String(loc.id) === q || `#${loc.id}` === q) return true;
      if (loc.name.toLowerCase().includes(q)) return true;
      if (loc.shortName.toLowerCase().includes(q)) return true;
      if (loc.zone.toLowerCase().includes(q)) return true;
      if (loc.category.toLowerCase().includes(q)) return true;
      if (
        loc.floorUnits?.some(
          (fg) =>
            fg.floor.toLowerCase().includes(q) ||
            fg.units.some((u) => u.toLowerCase().includes(q))
        )
      ) {
        return true;
      }
      return loc.details.some((d) => d.toLowerCase().includes(q));
    });
  }, [searchQuery]);

  const groupedLocations = useMemo(() => {
    const keys = groupMode === 'zone' ? CAMPUS_ZONES : CAMPUS_CATEGORIES;
    return keys
      .map((groupName) => ({
        groupName,
        items: filteredLocations
          .filter((loc) => (groupMode === 'zone' ? loc.zone === groupName : loc.category === groupName))
          .sort((a, b) => a.id - b.id),
      }))
      .filter((g) => g.items.length > 0);
  }, [filteredLocations, groupMode]);

  const handleResetOverview = () => {
    setSelectedId(null);
    setOverviewNonce((n) => n + 1);
  };

  const handleStepLocation = (delta: number) => {
    if (selectedId === null) {
      setSelectedId(1);
      return;
    }
    const total = CAMPUS_LOCATIONS.length;
    const nextId = ((selectedId - 1 + delta + total) % total) + 1;
    setSelectedId(nextId);
  };

  const handleSelectFromSidebar = (id: number) => {
    setSelectedId(id);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  // Surface tokens synced cleanly between Day & Night
  const panelSurface = isNight
    ? 'bg-slate-900/95 text-slate-100 border-slate-700/90'
    : 'bg-white/95 text-slate-900 border-slate-200/90';
  const mutedText = isNight ? 'text-slate-400' : 'text-slate-500';
  const subtleSurface = isNight
    ? 'bg-slate-800/90 border-slate-700 text-slate-200'
    : 'bg-slate-100/90 border-slate-200 text-slate-700';

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-slate-950">
      {/* Fullscreen Interactive 3D Campus Canvas */}
      <CampusViewport3D
        selectedId={selectedId}
        onSelectLocation={setSelectedId}
        timeOfDay={timeOfDay}
        showLabels={showLabels}
        overviewNonce={overviewNonce}
        hideCompass={mobileTimeOpen}
      />

      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/45 md:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* LEFT SIDEBAR: Search & Building Directory (1–30) */}
      <aside
        className={`fixed top-3 left-3 bottom-3 z-40 md:z-30 flex flex-col w-[308px] max-w-[calc(100vw-24px)] rounded-xl border shadow-xl transition-transform duration-200 ease-out ${panelSurface} ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-[calc(100%+20px)]'
        }`}
        aria-label="สารบัญอาคารวิทยาลัยเทคนิคอุดรธานี"
      >
        {/* Header */}
        <div
          className={`flex items-start justify-between gap-2 px-4 pt-4 pb-3 border-b ${
            isNight ? 'border-slate-800' : 'border-slate-200/80'
          }`}
        >
          <div className="min-w-0">
            <h1 className="font-display text-base font-bold leading-snug tracking-tight truncate">
              วิทยาลัยเทคนิคอุดรธานี
            </h1>
            <p className={`text-xs mt-0.5 ${mutedText}`}>
              แผนที่ 3 มิติ <span aria-hidden="true">·</span> {CAMPUS_LOCATIONS.length} อาคารและสถานที่
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className={`p-2 rounded-lg transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
              isNight ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-600'
            }`}
            title="ซ่อนแถบเมนูด้านซ้าย"
            aria-label="ซ่อนแถบเมนูด้านซ้าย"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Grouping Controls */}
        <div className="px-3.5 pt-3 pb-2.5 space-y-2.5">
          <div className="relative">
            <Search
              className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${mutedText}`}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`ค้นหาเลข 1-${CAMPUS_LOCATIONS.length} หรือชื่อแผนก...`}
              className={`w-full pl-9 pr-8 py-2 text-xs rounded-lg border outline-none transition-colors ${
                isNight
                  ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-400 focus:border-amber-400'
                  : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className={`absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded cursor-pointer ${mutedText} hover:text-amber-500`}
                aria-label="ล้างคำค้นหา"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div
            className={`grid grid-cols-2 gap-1 p-1 rounded-lg border ${
              isNight ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-100 border-slate-200/80'
            }`}
          >
            <button
              type="button"
              onClick={() => setGroupMode('zone')}
              className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                groupMode === 'zone'
                  ? isNight
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-white text-slate-900 shadow-sm font-semibold'
                  : `${mutedText} hover:text-amber-500`
              }`}
            >
              จัดกลุ่มตามโซน
            </button>
            <button
              type="button"
              onClick={() => setGroupMode('category')}
              className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                groupMode === 'category'
                  ? isNight
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-white text-slate-900 shadow-sm font-semibold'
                  : `${mutedText} hover:text-amber-500`
              }`}
            >
              จัดกลุ่มตามประเภท
            </button>
          </div>
        </div>

        {/* Scrollable Location Directory */}
        <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-4 campus-scroll">
          {groupedLocations.length === 0 ? (
            <div className={`py-10 text-center text-xs ${mutedText}`}>
              ไม่พบสถานที่ที่ตรงกับ &ldquo;{searchQuery}&rdquo;
            </div>
          ) : (
            groupedLocations.map((group) => (
              <div key={group.groupName} className="space-y-1.5">
                <div className="flex items-center justify-between px-1.5 pt-1">
                  <h2
                    className={`text-[11px] font-semibold tracking-wide ${
                      isNight ? 'text-amber-300' : 'text-blue-800'
                    }`}
                  >
                    {group.groupName}
                  </h2>
                  <span className={`text-[11px] tabular-nums ${mutedText}`}>
                    {group.items.length}
                  </span>
                </div>
                <div className="space-y-1">
                  {group.items.map((loc: CampusLocation) => {
                    const isActive = selectedId === loc.id;
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => handleSelectFromSidebar(loc.id)}
                        className={`w-full flex items-start gap-2.5 p-2 rounded-lg text-left transition-colors cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                          isActive
                            ? isNight
                              ? 'bg-amber-500/15 border-amber-400/70 text-white'
                              : 'bg-blue-50 border-blue-500 text-slate-900'
                            : isNight
                            ? 'bg-transparent border-transparent hover:bg-slate-800/80 text-slate-200'
                            : 'bg-transparent border-transparent hover:bg-slate-100/90 text-slate-800'
                        }`}
                      >
                        <span
                          className={`inline-flex items-center justify-center min-w-[24px] h-6 px-1 rounded text-xs font-bold tabular-nums shrink-0 mt-0.5 ${
                            isActive
                              ? 'bg-amber-500 text-slate-950'
                              : isNight
                              ? 'bg-slate-800 text-amber-300 border border-slate-700'
                              : 'bg-blue-700 text-white'
                          }`}
                        >
                          {loc.id}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold leading-snug truncate">
                            {loc.name}
                          </div>
                          <div className={`text-[11px] leading-snug truncate mt-0.5 ${mutedText}`}>
                            {loc.details[0]}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Bottom Utility Actions */}
        <div
          className={`flex items-center gap-2 px-3 py-2.5 border-t ${
            isNight ? 'border-slate-800' : 'border-slate-200/80'
          }`}
        >
          <button
            type="button"
            onClick={handleResetOverview}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${subtleSurface} hover:border-amber-500`}
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>ภาพรวม 360°</span>
          </button>
          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${subtleSurface} hover:border-amber-500`}
            title={showLabels ? 'ซ่อนหมายเลขอาคาร' : 'แสดงหมายเลขอาคาร'}
          >
            {showLabels ? (
              <Eye className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <EyeOff className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>หมายเลข</span>
          </button>
        </div>
      </aside>

      {/* Re-open Sidebar Button when collapsed (touch-friendly on mobile) */}
      {!sidebarOpen && (
        <div className="fixed top-3 left-3 z-30 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className={`flex items-center gap-2 min-h-[40px] px-3 sm:px-3.5 py-2 rounded-xl border shadow-lg text-xs font-semibold cursor-pointer transition-colors hover:border-amber-500 ${panelSurface}`}
          >
            <PanelLeftOpen className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="whitespace-nowrap">
              <span className="sm:hidden">อาคาร (1–{CAMPUS_LOCATIONS.length})</span>
              <span className="hidden sm:inline">รายชื่ออาคาร (1–{CAMPUS_LOCATIONS.length})</span>
            </span>
          </button>
          <button
            type="button"
            onClick={handleResetOverview}
            title="มุมมองภาพรวม 360°"
            aria-label="มุมมองภาพรวม 360°"
            className={`sm:hidden flex items-center justify-center min-h-[40px] min-w-[40px] rounded-xl border shadow-lg cursor-pointer transition-colors hover:border-amber-500 ${panelSurface}`}
          >
            <RotateCcw className="w-4 h-4 text-blue-500" />
          </button>
        </div>
      )}

      {/* MOBILE COMPACT TIME CHIP (collapsed by default on < 640px so compass & map stay clear) */}
      {!mobileTimeOpen && (
        <button
          type="button"
          onClick={() => setMobileTimeOpen(true)}
          className={`sm:hidden fixed top-3 right-3 z-30 flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-xl border shadow-lg text-xs font-semibold cursor-pointer transition-colors ${panelSurface}`}
          aria-label="เปิดแถบปรับเวลากลางวันและกลางคืน"
        >
          {isNight ? (
            <Moon className="w-4 h-4 text-amber-400 shrink-0" />
          ) : (
            <Sun className="w-4 h-4 text-amber-500 shrink-0" />
          )}
          <span className="tabular-nums whitespace-nowrap">{timeDisplay.clock}</span>
          <ChevronDown className="w-3.5 h-3.5 opacity-70 shrink-0" />
        </button>
      )}

      {/* Mobile Tap-Outside Backdrop for Expanded Time Panel */}
      {mobileTimeOpen && (
        <div
          className="fixed inset-0 z-35 sm:hidden"
          onClick={() => setMobileTimeOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* RIGHT SIDEBAR CONTROL: Day / Night Time Control (always shown on sm+, expandable on mobile) */}
      <div
        className={`${
          mobileTimeOpen ? 'block' : 'hidden sm:block'
        } fixed top-3 right-3 z-40 sm:z-30 w-[236px] max-w-[calc(100vw-24px)] rounded-xl border shadow-xl p-3.5 transition-colors ${panelSurface}`}
        aria-label="แถบปรับเวลากลางวันและกลางคืน"
      >
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5">
            {isNight ? (
              <Moon className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <Sun className="w-4 h-4 text-amber-500 shrink-0" />
            )}
            <span className="text-xs font-semibold">ช่วงเวลา</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={`text-xs font-medium tabular-nums ${isNight ? 'text-amber-300' : 'text-blue-700'}`}>
              {timeDisplay.clock} · {timeDisplay.period}
            </span>
            <button
              type="button"
              onClick={() => setMobileTimeOpen(false)}
              className={`sm:hidden p-1 rounded-md cursor-pointer ${
                isNight ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
              }`}
              aria-label="ย่อแถบปรับเวลา"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <input
          type="range"
          min={6}
          max={23.5}
          step={0.25}
          value={timeOfDay}
          onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
          aria-label="เลื่อนปรับเวลา กลางวัน ถึง กลางคืน"
          className="w-full accent-amber-500 cursor-pointer h-3 sm:h-2 rounded-lg"
        />

        <div className="grid grid-cols-4 gap-1 mt-2.5">
          {[
            { label: 'เช้า', hour: 8.0, Icon: Sunrise },
            { label: 'กลางวัน', hour: 13.0, Icon: Sun },
            { label: 'เย็น', hour: 17.75, Icon: Sunset },
            { label: 'กลางคืน', hour: 20.5, Icon: Moon },
          ].map(({ label, hour, Icon }) => {
            const active = Math.abs(timeOfDay - hour) < 1.1;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setTimeOfDay(hour)}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 sm:py-1.5 px-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? isNight
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                      : 'bg-blue-700 text-white border-blue-700 font-semibold'
                    : isNight
                    ? 'bg-slate-800/70 border-slate-700 text-slate-300 hover:border-amber-400'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-blue-500'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SELECTED BUILDING DETAIL CARD (bottom sheet on mobile, floating card on desktop) */}
      {selectedLocation && (
        <section
          className={`fixed bottom-0 left-0 right-0 sm:bottom-4 sm:right-3 sm:left-auto z-30 w-full sm:w-[350px] max-h-[46dvh] sm:max-h-[calc(100dvh-220px)] overflow-y-auto campus-scroll rounded-t-2xl rounded-b-none sm:rounded-xl border shadow-2xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-4 transition-colors ${panelSurface}`}
          aria-live="polite"
        >
          <div className="w-10 h-1 rounded-full bg-slate-400/45 mx-auto mb-3 sm:hidden" aria-hidden="true" />
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="inline-flex items-center justify-center min-w-[30px] h-[30px] px-1.5 rounded-lg bg-amber-500 text-slate-950 font-display text-sm font-bold tabular-nums shrink-0">
                {selectedLocation.id}
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-sm font-bold leading-snug">
                  {selectedLocation.name}
                </h2>
                <p className={`text-xs mt-0.5 ${mutedText}`}>
                  {selectedLocation.zone} <span aria-hidden="true">·</span>{' '}
                  {selectedLocation.floors > 1 ? `${selectedLocation.floors} ชั้น` : selectedLocation.category}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className={`p-1.5 rounded-lg transition-colors shrink-0 cursor-pointer ${
                isNight ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
              }`}
              aria-label="ปิดรายละเอียดอาคาร"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className={`text-xs leading-relaxed mt-3 ${isNight ? 'text-slate-300' : 'text-slate-600'}`}>
            {selectedLocation.description}
          </p>

          <div className={`mt-3 pt-2.5 border-t ${isNight ? 'border-slate-800' : 'border-slate-200/80'}`}>
            <div className="flex items-center gap-1.5 text-xs font-semibold mb-2">
              <Building2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>รายละเอียด / หน่วยงานภายใน</span>
            </div>
            {selectedLocation.floorUnits && selectedLocation.floorUnits.length > 0 ? (
              <div className="space-y-2.5">
                {selectedLocation.floorUnits.map((group) => (
                  <div
                    key={group.floor}
                    className={`rounded-lg border p-2 ${
                      isNight
                        ? 'bg-slate-800/60 border-slate-700/80'
                        : 'bg-slate-50/90 border-slate-200/80'
                    }`}
                  >
                    <div
                      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold mb-1.5 ${
                        isNight
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-blue-700 text-white'
                      }`}
                    >
                      {group.floor}
                    </div>
                    <ul className="space-y-1">
                      {group.units.map((unit) => (
                        <li
                          key={unit}
                          className={`flex items-start gap-2 text-xs ${
                            isNight ? 'text-slate-200' : 'text-slate-700'
                          }`}
                        >
                          <MapPin className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                          <span>{unit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <ul className="space-y-1">
                {selectedLocation.details.map((item) => (
                  <li
                    key={item}
                    className={`flex items-start gap-2 text-xs ${
                      isNight ? 'text-slate-200' : 'text-slate-700'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div
            className={`flex items-center justify-between gap-2 mt-3.5 pt-2.5 border-t ${
              isNight ? 'border-slate-800' : 'border-slate-200/80'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleStepLocation(-1)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${subtleSurface} hover:border-amber-500`}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>ก่อนหน้า</span>
              </button>
              <button
                type="button"
                onClick={() => handleStepLocation(1)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${subtleSurface} hover:border-amber-500`}
              >
                <span>ถัดไป</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleResetOverview}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 text-white hover:bg-blue-600 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>มุมมองภาพรวม</span>
            </button>
          </div>
        </section>
      )}

      {/* Subtle Bottom Helper Hint when no building is selected (desktop & mobile touch hint) */}
      {!selectedLocation && (
        <>
          <div
            className={`fixed bottom-3 right-3 z-20 hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[11px] shadow-sm pointer-events-none ${panelSurface}`}
          >
            <span>ลากเพื่อหมุน 360°</span>
            <span aria-hidden="true">·</span>
            <span>เลื่อนลูกกลิ้งเพื่อซูม</span>
            <span aria-hidden="true">·</span>
            <span>คลิกขวาเพื่อเลื่อน</span>
            <span aria-hidden="true">·</span>
            <span>ชี้ที่หมายเลขเพื่อดูชื่ออาคาร</span>
            <span aria-hidden="true">·</span>
            <span>คลิกหมายเลขหรืออาคารเพื่อดูรายละเอียด</span>
          </div>
          {!sidebarOpen && (
            <div
              className={`fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-20 flex sm:hidden items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] shadow-sm pointer-events-none whitespace-nowrap ${panelSurface}`}
            >
              <span>1 นิ้วหมุน</span>
              <span aria-hidden="true">·</span>
              <span>2 นิ้วซูม/เลื่อน</span>
              <span aria-hidden="true">·</span>
              <span>แตะเลขเพื่อดูข้อมูล</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default App;
