import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, X, Search } from 'lucide-react';

interface FilterComboboxProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  required?: boolean;
  icon?: React.ReactNode;
  emptyHint?: string;
}

export const FilterCombobox: React.FC<FilterComboboxProps> = ({
  label,
  value,
  onChange,
  options,
  placeholder,
  required = false,
  icon,
  emptyHint = 'พิมพ์เพื่อใช้ชื่อนี้ได้เลย',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleClickOutside);
    return () => document.removeEventListener('pointerdown', handleClickOutside);
  }, []);

  const filteredOptions = useMemo(() => {
    const q = value.trim().toLowerCase();
    const unique = Array.from(new Set(options.map((o) => o.trim()).filter(Boolean)));
    if (!q) return unique.slice(0, 50);
    const startsWith: string[] = [];
    const contains: string[] = [];
    for (const item of unique) {
      const lower = item.toLowerCase();
      if (lower.startsWith(q)) {
        startsWith.push(item);
      } else if (lower.includes(q)) {
        contains.push(item);
      }
    }
    return [...startsWith, ...contains].slice(0, 50);
  }, [options, value]);

  return (
    <div ref={containerRef} className="relative">
      <label className="text-xs font-semibold text-slate-700 block mb-1">
        {label} {required ? '*' : ''}
      </label>
      <div className="relative flex items-center">
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
            {icon}
          </div>
        )}
        <input
          type="text"
          required={required}
          value={value}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setIsOpen(false);
            }
          }}
          placeholder={placeholder}
          className={`w-full ${icon ? 'pl-9' : 'pl-3'} pr-14 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-xs sm:text-sm`}
        />
        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {value && (
            <button
              type="button"
              tabIndex={-1}
              onClick={() => {
                onChange('');
                setIsOpen(true);
              }}
              className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
              title="ล้างข้อความ"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            onClick={() => {
              setIsOpen((prev) => !prev);
            }}
            className="p-1 text-slate-400 hover:text-blue-600 rounded cursor-pointer"
            title="แสดงตัวเลือกกรอง"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180 text-blue-600' : ''}`}
            />
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-40 max-h-48 overflow-y-auto py-1">
          <div className="px-2.5 py-1 text-[10px] font-semibold text-slate-400 border-b border-slate-100 flex items-center gap-1 sticky top-0 bg-white">
            <Search className="w-3 h-3" />
            <span>
              {value.trim()
                ? `ตัวเลือกที่ตรงกับ "${value.trim()}" (${filteredOptions.length})`
                : `เลือกจากรายการ (${filteredOptions.length}) หรือพิมพ์เพิ่มเอง`}
            </span>
          </div>
          {filteredOptions.length > 0 ? (
            filteredOptions.map((opt) => {
              const isExact = opt.trim().toLowerCase() === value.trim().toLowerCase();
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    onChange(opt);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-blue-50 transition-colors cursor-pointer ${
                    isExact ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-700'
                  }`}
                >
                  <span className="truncate">{opt}</span>
                  {isExact && <span className="text-[10px] text-blue-600 shrink-0">เลือกแล้ว</span>}
                </button>
              );
            })
          ) : (
            <div className="px-3 py-2.5 text-xs text-slate-500">
              {value.trim() ? (
                <span>
                  ไม่พบในรายการ — ระบบจะบันทึกค่า{' '}
                  <strong className="text-slate-800">&quot;{value.trim()}&quot;</strong>
                </span>
              ) : (
                <span>{emptyHint}</span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
