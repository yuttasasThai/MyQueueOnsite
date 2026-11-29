// File: /src/components/Dashboard.tsx | Revision: Rev 31 | Version: 1.6.2 | Modified: 2026-11-29
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Target,
  CheckCircle2,
  Clock,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  ArrowRight,
  ListChecks,
} from 'lucide-react';
import { RepairJob, ShopSettings, UserAccount } from '../types';
import { HeroCover } from './HeroCover';
import { buildPendingQueueSpeech, warrantyAlarmService } from '../services/soundAlarm';

interface DashboardProps {
  jobs: RepairJob[];
  users?: UserAccount[];
  settings?: ShopSettings;
  onNavigateToQueue: (statusFilter?: string) => void;
  onSelectJob?: (job: RepairJob) => void;
  onOpenNewJob: () => void;
  onOpenExpiredWarrantyModal?: () => void;
  onClearAllJobs?: () => void;
  onOpenSettings?: () => void;
  isAdmin?: boolean;
}

function toLocalYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const Dashboard: React.FC<DashboardProps> = ({
  jobs,
  settings,
  onNavigateToQueue,
  onSelectJob,
  onOpenNewJob,
  onClearAllJobs,
  onOpenSettings,
  isAdmin = false,
}) => {
  const [isSpeakingRecap, setIsSpeakingRecap] = useState(false);
  const [activeSpokenIdx, setActiveSpokenIdx] = useState<number | null>(null);
  const startedSpeechRef = useRef(false);

  useEffect(() => {
    return () => {
      if (startedSpeechRef.current) {
        warrantyAlarmService.stopAlarm();
        startedSpeechRef.current = false;
      }
    };
  }, []);

  const todayStr = toLocalYMD(new Date());

  // Daily goal vs completed calculations
  const todayStats = useMemo(() => {
    const todayActiveJobs = jobs.filter(
      (j) =>
        (j.appointmentDate === todayStr || j.loggedDate === todayStr) &&
        j.status !== 'ยกเลิก'
    );
    const completedToday = todayActiveJobs.filter(
      (j) => j.status === 'ซ่อมแล้ว' || j.status === 'ปิดงาน'
    );
    const pendingToday = todayActiveJobs.filter(
      (j) => j.status !== 'ซ่อมแล้ว' && j.status !== 'ปิดงาน'
    );
    const configuredLimit = settings?.dailyQueueLimit;
    const hasConfiguredLimit =
      typeof configuredLimit === 'number' && configuredLimit > 0;
    const targetToday = hasConfiguredLimit
      ? configuredLimit
      : todayActiveJobs.length;
    const remainingToGoal = Math.max(0, targetToday - completedToday.length);
    const pct =
      targetToday > 0
        ? Math.min(100, Math.round((completedToday.length / targetToday) * 100))
        : 0;

    return {
      totalToday: todayActiveJobs.length,
      completedCount: completedToday.length,
      pendingTodayCount: pendingToday.length,
      targetToday,
      hasConfiguredLimit,
      remainingToGoal,
      pct,
    };
  }, [jobs, todayStr, settings?.dailyQueueLimit]);

  // Last 7 days bar chart data
  const last7Days = useMemo(() => {
    const now = new Date();
    const list: {
      dateStr: string;
      shortLabel: string;
      total: number;
      completed: number;
      isToday: boolean;
    }[] = [];

    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(now);
      d.setDate(now.getDate() - offset);
      const dateStr = toLocalYMD(d);
      const dayJobs = jobs.filter(
        (j) =>
          (j.appointmentDate === dateStr || j.loggedDate === dateStr) &&
          j.status !== 'ยกเลิก'
      );
      const completed = dayJobs.filter(
        (j) => j.status === 'ซ่อมแล้ว' || j.status === 'ปิดงาน'
      ).length;

      list.push({
        dateStr,
        shortLabel:
          offset === 0
            ? 'วันนี้'
            : `${String(d.getDate()).padStart(2, '0')}/${String(
                d.getMonth() + 1
              ).padStart(2, '0')}`,
        total: dayJobs.length,
        completed,
        isToday: offset === 0,
      });
    }
    return list;
  }, [jobs]);

  const maxBarScale = useMemo(() => {
    const maxDay = Math.max(
      1,
      todayStats.targetToday,
      ...last7Days.map((d) => d.total)
    );
    return maxDay;
  }, [last7Days, todayStats.targetToday]);

  // All pending repair queues for itemized voice recap
  const pendingJobs = useMemo(() => {
    return jobs
      .filter(
        (j) =>
          j.status !== 'ซ่อมแล้ว' &&
          j.status !== 'ปิดงาน' &&
          j.status !== 'ยกเลิก'
      )
      .sort((a, b) => {
        const dCmp = (a.appointmentDate || '').localeCompare(
          b.appointmentDate || ''
        );
        if (dCmp !== 0) return dCmp;
        return (a.appointmentTime || '').localeCompare(b.appointmentTime || '');
      });
  }, [jobs]);

  const speechPlan = useMemo(
    () => buildPendingQueueSpeech(pendingJobs),
    [pendingJobs]
  );

  const handleToggleSpeechRecap = () => {
    if (isSpeakingRecap) {
      startedSpeechRef.current = false;
      warrantyAlarmService.stopAlarm();
      setIsSpeakingRecap(false);
      setActiveSpokenIdx(null);
      return;
    }

    if (pendingJobs.length === 0 || speechPlan.segments.length === 0) {
      return;
    }

    startedSpeechRef.current = true;
    setIsSpeakingRecap(true);
    setActiveSpokenIdx(0);
    warrantyAlarmService.speakSegmentsOnce(speechPlan.segments, {
      playBeep: true,
      onItemStart: (idx) => {
        setActiveSpokenIdx(idx);
      },
      onComplete: () => {
        startedSpeechRef.current = false;
        setIsSpeakingRecap(false);
        setActiveSpokenIdx(null);
      },
    });
  };

  // SVG Donut ring metrics
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - todayStats.pct / 100);

  const todayFormattedThai = new Date().toLocaleDateString('th-TH', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="w-full max-w-6xl mx-auto py-2 sm:py-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Left Column: Hero Cover */}
      <div className="lg:col-span-6 flex items-stretch justify-center">
        <HeroCover
          jobs={jobs}
          settings={settings}
          onOpenNewJob={onOpenNewJob}
          onNavigateToQueue={(status) => onNavigateToQueue(status)}
          onClearAllJobs={onClearAllJobs}
          isAdmin={isAdmin}
        />
      </div>

      {/* Right Column: Today Goal vs Completed Chart + Pending Queue Voice Recap */}
      <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-6 flex flex-col justify-between gap-5">
        {/* Section A: Today's Goal vs Completed Graph */}
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center shrink-0">
                  <Target className="w-4 h-4" />
                </div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  กราฟเป้าหมายคิวงานวันนี้ vs งานสำเร็จ
                </h2>
              </div>
              <p className="text-xs text-slate-500 pl-10 tabular-nums">
                ประจำวันที่ {todayFormattedThai}
              </p>
            </div>

            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="ปรับจำนวนคิวสูงสุดต่อวัน"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>ตั้งเป้า/วัน</span>
              </button>
            )}
          </div>

          {/* 3 KPI Summary Cells */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] font-semibold text-slate-500">
                เป้าหมายวันนี้
              </div>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-xl sm:text-2xl font-black font-mono text-slate-900 tabular-nums">
                  {todayStats.targetToday}
                </span>
                <span className="text-xs text-slate-500">คิว</span>
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5 truncate tabular-nums">
                {todayStats.hasConfiguredLimit
                  ? `จำกัด ${todayStats.targetToday} คิว/วัน`
                  : 'ตามคิวที่นัดวันนี้'}
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200">
              <div className="text-[11px] font-semibold text-emerald-700">
                งานสำเร็จวันนี้
              </div>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-xl sm:text-2xl font-black font-mono text-emerald-700 tabular-nums">
                  {todayStats.completedCount}
                </span>
                <span className="text-xs text-emerald-700">คิว</span>
              </div>
              <div className="text-[10px] text-emerald-700/80 mt-0.5 truncate">
                ซ่อมแล้ว / ปิดงาน
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200">
              <div className="text-[11px] font-semibold text-amber-800">
                คงเหลือวันนี้
              </div>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-xl sm:text-2xl font-black font-mono text-amber-800 tabular-nums">
                  {todayStats.pendingTodayCount}
                </span>
                <span className="text-xs text-amber-800">คิว</span>
              </div>
              <div className="text-[10px] text-amber-800/80 mt-0.5 truncate tabular-nums">
                รับแล้ว {todayStats.totalToday} คิว
              </div>
            </div>
          </div>

          {/* Donut Goal Gauge + Comparison Bars */}
          <div className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
            {/* SVG Donut Progress Ring */}
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg
                className="w-24 h-24 -rotate-90"
                viewBox="0 0 96 96"
                aria-label={`ความสำเร็จวันนี้ ${todayStats.pct}%`}
              >
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="10"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  fill="none"
                  stroke={todayStats.pct >= 100 ? '#059669' : '#2563eb'}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-lg font-black font-mono text-slate-900 tabular-nums leading-none">
                  {todayStats.pct}%
                </span>
                <span className="text-[10px] font-medium text-slate-500 mt-0.5">
                  สำเร็จ
                </span>
              </div>
            </div>

            {/* Horizontal Comparison Progress Bars */}
            <div className="flex-1 w-full space-y-2.5 text-xs">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-slate-700 font-semibold">
                  <span>เป้าหมายวันนี้</span>
                  <span className="font-mono tabular-nums">
                    {todayStats.targetToday} คิว
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-slate-700 transition-all duration-500"
                    style={{
                      width: `${todayStats.targetToday > 0 ? 100 : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-blue-800 font-semibold">
                  <span>รับคิวงานแล้ววันนี้</span>
                  <span className="font-mono tabular-nums">
                    {todayStats.totalToday} / {todayStats.targetToday || 0} คิว
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-500"
                    style={{
                      width: `${
                        todayStats.targetToday > 0
                          ? Math.min(
                              100,
                              Math.round(
                                (todayStats.totalToday /
                                  todayStats.targetToday) *
                                  100
                              )
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-emerald-800 font-semibold">
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>งานสำเร็จแล้ววันนี้</span>
                  </span>
                  <span className="font-mono tabular-nums">
                    {todayStats.completedCount} / {todayStats.targetToday || 0}{' '}
                    คิว
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                    style={{ width: `${todayStats.pct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 7-Day Daily Target vs Completed Bar Chart */}
          <div className="p-3.5 rounded-2xl border border-slate-200 bg-white space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-slate-800">
                สถิติรายวัน 7 วันล่าสุด (คิวงาน vs สำเร็จ)
              </span>
              <div className="flex items-center gap-3 text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-blue-200 border border-blue-400 inline-block" />
                  <span>คิวงาน</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                  <span>สำเร็จ</span>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 items-end h-28 pt-3">
              {last7Days.map((day) => {
                const totalHeightPct = Math.round(
                  (day.total / maxBarScale) * 100
                );
                const doneHeightPct = Math.round(
                  (day.completed / maxBarScale) * 100
                );
                return (
                  <div
                    key={day.dateStr}
                    className="flex flex-col items-center justify-end h-full gap-1"
                    title={`${day.dateStr}: ทั้งหมด ${day.total} คิว, สำเร็จ ${day.completed} คิว`}
                  >
                    <div className="text-[10px] font-mono font-bold text-slate-600 tabular-nums leading-none">
                      {day.completed}/{day.total}
                    </div>
                    <div className="w-full max-w-[34px] flex-1 bg-slate-100 rounded-md relative overflow-hidden flex items-end justify-center gap-0.5 p-0.5 border border-slate-200/80">
                      <div
                        className="w-1/2 rounded-xs bg-blue-300 transition-all duration-300"
                        style={{
                          height: `${
                            day.total > 0 ? Math.max(10, totalHeightPct) : 0
                          }%`,
                        }}
                      />
                      <div
                        className="w-1/2 rounded-xs bg-emerald-600 transition-all duration-300"
                        style={{
                          height: `${
                            day.completed > 0 ? Math.max(10, doneHeightPct) : 0
                          }%`,
                        }}
                      />
                    </div>
                    <span
                      className={`text-[10px] font-mono tabular-nums truncate ${
                        day.isToday
                          ? 'font-bold text-blue-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {day.shortLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Section B: Pending Queue Itemized Voice Recap */}
        <div className="border-t border-slate-200 pt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${
                  isSpeakingRecap
                    ? 'bg-rose-50 text-rose-600 border-rose-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                <ListChecks className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-slate-900">
                    เสียงเตือนทวนรายการคิวงานค้าง
                  </h3>
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-mono font-bold tabular-nums">
                    {pendingJobs.length} คิว
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  อ่านออกเสียงรายละเอียดคิวงานค้างซ่อมทีละลำดับอัตโนมัติ
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleToggleSpeechRecap}
              disabled={pendingJobs.length === 0 && !isSpeakingRecap}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                pendingJobs.length === 0 && !isSpeakingRecap
                  ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                  : isSpeakingRecap
                  ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer'
                  : 'bg-slate-900 hover:bg-slate-800 text-white shadow-xs cursor-pointer'
              }`}
            >
              {isSpeakingRecap ? (
                <>
                  <VolumeX className="w-4 h-4 shrink-0" />
                  <span>หยุดเสียงทวน</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 shrink-0" />
                  <span>กดฟังเสียงทวนคิวค้าง</span>
                </>
              )}
            </button>
          </div>

          {pendingJobs.length === 0 ? (
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-center text-xs text-emerald-800 font-semibold">
              ไม่มีคิวงานค้างซ่อมในขณะนี้
            </div>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {speechPlan.items.map((item) => {
                const isCurrentlySpoken =
                  isSpeakingRecap && activeSpokenIdx === item.index;
                return (
                  <button
                    key={item.job.id}
                    type="button"
                    onClick={() =>
                      onSelectJob
                        ? onSelectJob(item.job)
                        : onNavigateToQueue('all')
                    }
                    className={`w-full text-left px-3 py-2 rounded-xl border transition-colors flex items-center justify-between gap-2 text-xs cursor-pointer ${
                      isCurrentlySpoken
                        ? 'bg-amber-50 border-amber-400 text-slate-900 shadow-2xs'
                        : 'bg-slate-50/80 hover:bg-slate-100 border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`px-1.5 py-0.5 rounded font-mono font-bold text-[10px] shrink-0 tabular-nums ${
                          isCurrentlySpoken
                            ? 'bg-amber-600 text-white'
                            : 'bg-slate-800 text-white'
                        }`}
                      >
                        {item.job.queueNumber}
                      </span>
                      <span className="font-medium truncate">
                        {item.spokenLine}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 font-mono tabular-nums">
                        <Clock className="w-3 h-3" />
                        <span>{item.job.appointmentDate}</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
