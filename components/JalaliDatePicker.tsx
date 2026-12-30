import React, { useState, useRef, useEffect } from 'react';
import {
  JALALI_MONTHS,
  JALALI_WEEKDAYS_SHORT,
  compareJalali,
  formatJalali,
  getJalaliMonthLength,
  getJalaliWeekdayOffset,
  getTodayJalali,
  parseJalaliString
} from '../utils/jalali';

interface JalaliDatePickerProps {
  label?: string;
  value: string;
  onChange: (formattedJalali: string) => void;
  disablePast?: boolean;
  placeholder?: string;
}

const JalaliDatePicker: React.FC<JalaliDatePickerProps> = ({
  label,
  value,
  onChange,
  disablePast = true,
  placeholder = 'انتخاب تاریخ شمسی...'
}) => {
  const today = getTodayJalali();
  const parsedValue = parseJalaliString(value);
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(parsedValue?.jy ?? today.jy);
  const [viewMonth, setViewMonth] = useState(parsedValue?.jm ?? today.jm);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const daysInMonth = getJalaliMonthLength(viewYear, viewMonth);
  const offset = getJalaliWeekdayOffset(viewYear, viewMonth);

  const prevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    const chosen = { jy: viewYear, jm: viewMonth, jd: day };
    if (disablePast && compareJalali(chosen, today) < 0) return;
    onChange(formatJalali(chosen));
    setOpen(false);
  };

  return (
    <div className="relative" ref={containerRef}>
      {label && <label className="block text-xs font-bold text-slate-700 mb-2">{label}</label>}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm text-right flex items-center justify-between hover:border-indigo-300 focus:ring-2 focus:ring-indigo-300 outline-none transition-all"
      >
        <span className={value ? 'font-bold text-slate-800' : 'text-slate-400'}>
          {value || placeholder}
        </span>
        <span className="text-base">📅</span>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-3xl border border-slate-200 shadow-2xl p-4 z-[95]">
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={prevMonth}
              className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-indigo-100 text-slate-700 font-black text-xs"
            >
              ›
            </button>
            <div className="text-xs font-black text-slate-800">
              {JALALI_MONTHS[viewMonth - 1]} {viewYear}
            </div>
            <button
              type="button"
              onClick={nextMonth}
              className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-indigo-100 text-slate-700 font-black text-xs"
            >
              ‹
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-2 text-center">
            {JALALI_WEEKDAYS_SHORT.map((d) => (
              <span key={d} className="text-[10px] font-black text-slate-400 py-1">
                {d}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: offset }).map((_, idx) => (
              <span key={`empty-${idx}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const cellDate = { jy: viewYear, jm: viewMonth, jd: day };
              const isPast = disablePast && compareJalali(cellDate, today) < 0;
              const isToday = compareJalali(cellDate, today) === 0;
              const isSelected = Boolean(parsedValue && compareJalali(cellDate, parsedValue) === 0);

              return (
                <button
                  type="button"
                  key={day}
                  disabled={isPast}
                  onClick={() => handleSelectDay(day)}
                  className={`h-8 rounded-xl text-xs font-bold transition-all ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : isToday
                        ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                        : isPast
                          ? 'text-slate-300 cursor-not-allowed'
                          : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="mt-3 pt-2 border-t border-slate-100 flex justify-between items-center">
            <button
              type="button"
              onClick={() => {
                setViewYear(today.jy);
                setViewMonth(today.jm);
                onChange(formatJalali(today));
                setOpen(false);
              }}
              className="text-[11px] font-bold text-indigo-600 hover:underline"
            >
              امروز ({formatJalali(today)})
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[11px] font-bold text-slate-400 hover:text-slate-600"
            >
              بستن
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default JalaliDatePicker;
