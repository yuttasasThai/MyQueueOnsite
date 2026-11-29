// File: /src/components/JobModal.tsx | Revision: Rev 32 | Version: 1.6.3 | Modified: 2026-11-29
import React, { useState, useEffect, useMemo } from 'react';
import {
  Wrench,
  User,
  Phone,
  PhoneOff,
  MessageCircle,
  Facebook,
  MapPin,
  Calendar,
  Clock,
  Save,
  X,
  Tag,
  Lock,
  Edit3,
  MessageSquare,
  AlertTriangle,
  Home,
  Building2,
  Map as MapIcon,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { RepairJob, RepairStatus, UserAccount } from '../types';
import { getStatusFlowIndex } from './StatusStepperIcons';
import { FilterCombobox } from './FilterCombobox';
import {
  THAI_PROVINCES,
  THAI_DISTRICTS_BY_PROVINCE,
  ALL_THAI_DISTRICTS,
  COMMON_VILLAGES_BY_DISTRICT,
  ALL_COMMON_VILLAGES,
  findProvinceForDistrict,
} from '../data/thaiLocations';

interface JobModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (job: RepairJob) => void;
  initialJob?: RepairJob | null;
  defaultAppointmentDate?: string;
  users?: UserAccount[];
  repairCategories?: string[];
  technicians?: string[];
  nextQueueNumber: string;
  onOpenSettings?: () => void;
  jobs?: RepairJob[];
  dailyQueueLimit?: number;
}

const STATUS_OPTIONS: RepairStatus[] = [
  'รับงาน',
  'กำลังไป',
  'กำลังซ่อม',
  'ซ่อมแล้ว',
  'ปิดงาน',
  'นัดหมายต่อ',
  'ยกเลิก',
];

function formatDistrictLabel(district: string): string {
  const clean = district.trim();
  if (!clean) return '';
  if (clean.startsWith('อ.') || clean.startsWith('อำเภอ') || clean.startsWith('เขต')) {
    return clean;
  }
  return `อ.${clean}`;
}

function formatProvinceLabel(province: string): string {
  const clean = province.trim();
  if (!clean) return '';
  if (
    clean.startsWith('จ.') ||
    clean.startsWith('จังหวัด') ||
    clean.startsWith('กรุงเทพ')
  ) {
    return clean;
  }
  return `จ.${clean}`;
}

export const JobModal: React.FC<JobModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialJob,
  defaultAppointmentDate,
  repairCategories = [],
  technicians = [],
  nextQueueNumber,
  onOpenSettings,
  jobs = [],
  dailyQueueLimit,
}) => {
  const isEditing = Boolean(initialJob);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [showExtraDetails, setShowExtraDetails] = useState(false);

  // Ordered Primary Fields (1-8)
  const [customerName, setCustomerName] = useState('');
  const [hasPhone, setHasPhone] = useState<boolean>(true);
  const [customerPhone, setCustomerPhone] = useState('');
  const [village, setVillage] = useState('');
  const [district, setDistrict] = useState('');
  const [province, setProvince] = useState('');
  const [productCategory, setProductCategory] = useState('');
  const [isCustomCategoryInput, setIsCustomCategoryInput] = useState(false);
  const [symptoms, setSymptoms] = useState('');
  const [estimatedCost, setEstimatedCost] = useState<number | string>('');

  // Queue, Schedule & Secondary Fields
  const [queueNumber, setQueueNumber] = useState(nextQueueNumber);
  const [loggedDate, setLoggedDate] = useState(new Date().toISOString().split('T')[0]);
  const [product, setProduct] = useState('');
  const [jobDetails, setJobDetails] = useState('');
  const [customerLineId, setCustomerLineId] = useState('');
  const [customerFacebook, setCustomerFacebook] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [mapCoordinates, setMapCoordinates] = useState('');
  const [appointmentDate, setAppointmentDate] = useState(
    defaultAppointmentDate || new Date().toISOString().split('T')[0]
  );
  const [appointmentTime, setAppointmentTime] = useState('10:00 - 12:00');
  const [actualCost, setActualCost] = useState<number | string>('');
  const [status, setStatus] = useState<RepairStatus>('รับงาน');
  const [isStatusEditUnlocked, setIsStatusEditUnlocked] = useState(false);
  const [assignedTechName, setAssignedTechName] = useState<string>('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    setIsStatusEditUnlocked(false);
    setGeoError(null);
    if (initialJob) {
      const rawPhone = (initialJob.customer.phone || '').trim();
      const jobHasPhone =
        initialJob.customer.hasPhone !== false &&
        rawPhone !== '' &&
        rawPhone !== 'ไม่มีเบอร์' &&
        rawPhone !== '-';

      setCustomerName(initialJob.customer.name);
      setHasPhone(jobHasPhone);
      setCustomerPhone(jobHasPhone ? rawPhone : '');
      setVillage(initialJob.customer.village || '');
      setDistrict(initialJob.customer.district || '');
      setProvince(initialJob.customer.province || '');
      setProductCategory(initialJob.productCategory || '');
      setIsCustomCategoryInput(false);
      setSymptoms(initialJob.symptoms || '');
      setEstimatedCost(initialJob.estimatedCost ? initialJob.estimatedCost : '');

      setQueueNumber(initialJob.queueNumber);
      setLoggedDate(initialJob.loggedDate);
      setProduct(initialJob.product || '');
      setJobDetails(initialJob.jobDetails || '');
      setCustomerLineId(initialJob.customer.lineId || '');
      setCustomerFacebook(initialJob.customer.facebook || '');
      setCustomerAddress(initialJob.customer.address || '');
      setMapCoordinates(initialJob.customer.mapCoordinates || '');
      setAppointmentDate(initialJob.appointmentDate);
      setAppointmentTime(initialJob.appointmentTime || '');
      setActualCost(initialJob.actualCost !== null ? initialJob.actualCost : '');
      setStatus(initialJob.status);
      setAssignedTechName(initialJob.assignedUserName || '');
      setNotes(initialJob.notes || '');
      setShowExtraDetails(
        Boolean(
          initialJob.jobDetails ||
            initialJob.customer.lineId ||
            initialJob.customer.facebook ||
            initialJob.customer.mapCoordinates ||
            initialJob.notes ||
            initialJob.actualCost !== null
        )
      );
    } else {
      setCustomerName('');
      setHasPhone(true);
      setCustomerPhone('');
      setVillage('');
      setDistrict('');
      setProvince('');
      setProductCategory('');
      setIsCustomCategoryInput(false);
      setSymptoms('');
      setEstimatedCost('');

      setQueueNumber(nextQueueNumber);
      setLoggedDate(new Date().toISOString().split('T')[0]);
      setProduct('');
      setJobDetails('');
      setCustomerLineId('');
      setCustomerFacebook('');
      setCustomerAddress('');
      setMapCoordinates('');
      setAppointmentDate(defaultAppointmentDate || new Date().toISOString().split('T')[0]);
      setAppointmentTime('10:00 - 12:00');
      setActualCost('');
      setStatus('รับงาน');
      setAssignedTechName('');
      setNotes('');
      setShowExtraDetails(false);
    }
  }, [initialJob, isOpen, nextQueueNumber, defaultAppointmentDate]);

  // Dynamic Filter Options (must run BEFORE any early return to follow Rules of Hooks)
  const provinceOptions = useMemo(() => {
    const fromHistory = jobs
      .map((j) => j.customer.province?.trim() || '')
      .filter(Boolean);
    return Array.from(new Set([...fromHistory, ...THAI_PROVINCES]));
  }, [jobs]);

  const districtOptions = useMemo(() => {
    const cleanProvince = province.trim().replace(/^จ\.|^จังหวัด/, '').trim();
    const fromHistory = jobs
      .filter((j) => {
        if (!cleanProvince) return true;
        const jobProv = (j.customer.province || '').trim().replace(/^จ\.|^จังหวัด/, '').trim();
        return !jobProv || jobProv === cleanProvince;
      })
      .map((j) => j.customer.district?.trim() || '')
      .filter(Boolean);

    const byProv =
      cleanProvince && THAI_DISTRICTS_BY_PROVINCE[cleanProvince]
        ? THAI_DISTRICTS_BY_PROVINCE[cleanProvince]
        : ALL_THAI_DISTRICTS;

    return Array.from(new Set([...fromHistory, ...byProv]));
  }, [jobs, province]);

  const villageOptions = useMemo(() => {
    const cleanDistrict = district.trim().replace(/^อ\.|^อำเภอ|^เขต/, '').trim();
    const fromHistory = jobs
      .filter((j) => {
        if (!cleanDistrict) return true;
        const jobDist = (j.customer.district || '')
          .trim()
          .replace(/^อ\.|^อำเภอ|^เขต/, '')
          .trim();
        return !jobDist || jobDist === cleanDistrict;
      })
      .map((j) => j.customer.village?.trim() || '')
      .filter(Boolean);

    const byDist =
      cleanDistrict && COMMON_VILLAGES_BY_DISTRICT[cleanDistrict]
        ? COMMON_VILLAGES_BY_DISTRICT[cleanDistrict]
        : ALL_COMMON_VILLAGES;

    return Array.from(new Set([...fromHistory, ...byDist]));
  }, [jobs, district]);

  const effectiveLimit =
    typeof dailyQueueLimit === 'number' && dailyQueueLimit > 0 ? dailyQueueLimit : 0;

  const nextAvailableDate = useMemo(() => {
    if (effectiveLimit <= 0 || !appointmentDate) return null;
    const [y, m, d] = appointmentDate.split('-').map(Number);
    if (!y || !m || !d) return null;
    const base = new Date(y, m - 1, d);
    for (let offset = 1; offset <= 60; offset++) {
      const candidate = new Date(base);
      candidate.setDate(base.getDate() + offset);
      const cy = candidate.getFullYear();
      const cm = String(candidate.getMonth() + 1).padStart(2, '0');
      const cd = String(candidate.getDate()).padStart(2, '0');
      const dateStr = `${cy}-${cm}-${cd}`;
      const count = jobs.filter(
        (j) =>
          j.appointmentDate === dateStr &&
          j.status !== 'ยกเลิก' &&
          j.id !== initialJob?.id
      ).length;
      if (count < effectiveLimit) {
        return dateStr;
      }
    }
    return null;
  }, [effectiveLimit, appointmentDate, jobs, initialJob?.id]);

  // Safe early return AFTER all hooks
  if (!isOpen) return null;

  const categoryChoices = Array.from(
    new Set([
      ...repairCategories,
      ...(initialJob?.productCategory ? [initialJob.productCategory] : []),
    ])
  ).filter(Boolean);

  const technicianChoices = Array.from(
    new Set([
      ...technicians,
      ...(initialJob?.assignedUserName ? [initialJob.assignedUserName] : []),
    ])
  ).filter(Boolean);

  const activeOtherJobsOnDate = appointmentDate
    ? jobs.filter(
        (j) =>
          j.appointmentDate === appointmentDate &&
          j.status !== 'ยกเลิก' &&
          j.id !== initialJob?.id
      ).length
    : 0;

  const isChangingToNewDate = !initialJob || initialJob.appointmentDate !== appointmentDate;
  const isDayQuotaExceeded =
    effectiveLimit > 0 &&
    status !== 'ยกเลิก' &&
    activeOtherJobsOnDate >= effectiveLimit &&
    (isChangingToNewDate || initialJob?.status === 'ยกเลิก');

  const handleDistrictChange = (val: string) => {
    setDistrict(val);
    if (!province.trim()) {
      const matchedProvince = findProvinceForDistrict(val);
      if (matchedProvince) {
        setProvince(matchedProvince);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isDayQuotaExceeded) {
      return;
    }

    const cleanCategory = productCategory.trim();
    if (!cleanCategory) {
      return;
    }

    const cleanTech = assignedTechName.trim();
    const cleanVillage = village.trim();
    const cleanDistrict = district.trim();
    const cleanProvince = province.trim();
    const cleanExtraAddr = customerAddress.trim();

    const locationParts = [
      cleanVillage,
      formatDistrictLabel(cleanDistrict),
      formatProvinceLabel(cleanProvince),
    ].filter(Boolean);

    let composedAddress = cleanExtraAddr;
    if (locationParts.length > 0) {
      const missingParts = locationParts.filter(
        (part) => !cleanExtraAddr.includes(part.replace(/^อ\.|^จ\./, ''))
      );
      if (missingParts.length > 0) {
        composedAddress = cleanExtraAddr
          ? `${cleanExtraAddr} ${missingParts.join(' ')}`
          : missingParts.join(' ');
      }
    }

    // ระยะประกัน: เอาออกตอนสร้างคิวงาน (ไปกำหนดตอนปิดงานแทน) โดยคงค่าเดิมหากเป็นการแก้ไขงานเก่าที่มีอยู่
    const preservedWarrantyDays = initialJob ? initialJob.warrantyDays : 0;
    const preservedWarrantyStart = initialJob ? initialJob.warrantyStartDate : '';
    const preservedWarrantyEnd = initialJob ? initialJob.warrantyEndDate : '';

    const resolvedProduct = product.trim() || cleanCategory;

    const jobToSave: RepairJob = {
      id: initialJob ? initialJob.id : `job-${Date.now()}`,
      queueNumber: queueNumber.trim(),
      loggedDate,
      product: resolvedProduct,
      productCategory: cleanCategory,
      jobDetails: jobDetails.trim(),
      symptoms: symptoms.trim(),
      customer: {
        name: customerName.trim(),
        phone: hasPhone ? customerPhone.trim() : '',
        hasPhone,
        lineId: customerLineId.trim(),
        facebook: customerFacebook.trim(),
        address: composedAddress,
        village: cleanVillage || undefined,
        district: cleanDistrict || undefined,
        province: cleanProvince || undefined,
        mapCoordinates: mapCoordinates.trim(),
      },
      appointmentDate,
      appointmentTime: appointmentTime.trim(),
      estimatedCost: estimatedCost !== '' ? Number(estimatedCost) || 0 : 0,
      actualCost: actualCost !== '' ? Number(actualCost) : null,
      status,
      warrantyDays: preservedWarrantyDays,
      warrantyStartDate: preservedWarrantyStart,
      warrantyEndDate: preservedWarrantyEnd,
      assignedUserId: cleanTech ? `tech_${cleanTech}` : undefined,
      assignedUserName: cleanTech || undefined,
      photos: initialJob?.photos,
      statusPhotos: initialJob?.statusPhotos,
      closedAt:
        initialJob?.closedAt ||
        (status === 'ปิดงาน' ? new Date().toISOString().split('T')[0] : undefined),
      notes: notes.trim(),
    };

    onSave(jobToSave);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex justify-center items-start sm:items-center overflow-y-auto p-2 sm:p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 my-2 sm:my-6 max-h-[92vh] flex flex-col overflow-hidden">
        {/* Sticky Header */}
        <div className="flex items-center justify-between border-b border-slate-100 p-4 sm:p-5 bg-slate-50/90 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base leading-tight">
                {isEditing ? 'แก้ไขข้อมูลงานซ่อม' : 'เปิดรับคิวงานซ่อมนอกสถานที่ใหม่'}
              </h3>
              <p className="text-xs text-slate-500">
                กรอกข้อมูลตามลำดับ (ระยะประกันระบุตอนปิดงาน)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs sm:text-sm"
        >
          {/* Primary Ordered Fields 1 - 8 */}
          <div className="p-3.5 sm:p-4 bg-slate-50/80 rounded-xl border border-slate-200 space-y-3.5">
            {/* 1. กรอกชื่อลูกค้า */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                1. ชื่อลูกค้า *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="กรอกชื่อลูกค้า เช่น คุณสมเกียรติ"
                  className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                />
              </div>
            </div>

            {/* 2. เบอร์โทร หากไม่มีเบอร์ เลือก /ไม่มีเบอร์ */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="text-xs font-semibold text-slate-700">
                  2. เบอร์โทรศัพท์ {hasPhone ? '*' : ''}
                </label>
                <div className="inline-flex rounded-lg bg-slate-200/80 p-0.5 border border-slate-300/70">
                  <button
                    type="button"
                    onClick={() => setHasPhone(true)}
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      hasPhone
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Phone className="w-3 h-3" />
                    <span>มีเบอร์</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHasPhone(false);
                      setCustomerPhone('');
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      !hasPhone
                        ? 'bg-slate-800 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <PhoneOff className="w-3 h-3" />
                    <span>ไม่มีเบอร์</span>
                  </button>
                </div>
              </div>

              {hasPhone ? (
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="081-234-5678"
                    className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-mono"
                  />
                </div>
              ) : (
                <div className="w-full px-3 py-2 border border-dashed border-slate-300 rounded-lg bg-slate-100 text-slate-600 text-xs flex items-center gap-2">
                  <PhoneOff className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>ไม่มีเบอร์ — สามารถบันทึกคิวงานได้โดยไม่ต้องกรอกเบอร์โทร</span>
                </div>
              )}
            </div>

            {/* 3. หมู่บ้าน สามารถพิมพ์ และ มีfilter ให้เลือก */}
            <FilterCombobox
              label="3. หมู่บ้าน (พิมพ์หรือเลือกจากตัวกรอง)"
              value={village}
              onChange={setVillage}
              options={villageOptions}
              placeholder="พิมพ์ชื่อหมู่บ้าน เช่น บ้านโนนหัน หรือกดเลือก..."
              icon={<Home className="w-4 h-4 text-emerald-600" />}
            />

            {/* 4. อำเภอ และ 5. จังหวัด สามารถพิมพ์ และ มีfilter ให้เลือก */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FilterCombobox
                label="4. อำเภอ (พิมพ์หรือเลือกจากตัวกรอง)"
                value={district}
                onChange={handleDistrictChange}
                options={districtOptions}
                placeholder="พิมพ์ชื่ออำเภอ เช่น ชุมแพ หรือกดเลือก..."
                icon={<Building2 className="w-4 h-4 text-blue-600" />}
              />

              <FilterCombobox
                label="5. จังหวัด (พิมพ์หรือเลือกจากตัวกรอง)"
                value={province}
                onChange={setProvince}
                options={provinceOptions}
                placeholder="พิมพ์ชื่อจังหวัด เช่น ขอนแก่น หรือกดเลือก..."
                icon={<MapIcon className="w-4 h-4 text-indigo-600" />}
              />
            </div>

            {/* 6. หมวดงานซ่อม ต้องใส่ */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-blue-600" />
                  <span>6. หมวดงานซ่อม *</span>
                </label>
                <div className="flex items-center gap-2">
                  {categoryChoices.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomCategoryInput((prev) => !prev);
                        if (!isCustomCategoryInput) {
                          setProductCategory('');
                        }
                      }}
                      className="text-[11px] font-semibold text-slate-600 hover:text-blue-600 cursor-pointer"
                    >
                      {isCustomCategoryInput ? 'เลือกจากรายการ' : 'พิมพ์หมวดเอง'}
                    </button>
                  )}
                  {onOpenSettings && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSettings();
                      }}
                      className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                    >
                      + เพิ่มในตั้งค่า
                    </button>
                  )}
                </div>
              </div>

              {categoryChoices.length > 0 && !isCustomCategoryInput ? (
                <select
                  required
                  value={productCategory}
                  onChange={(e) => setProductCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-medium"
                >
                  <option value="">-- เลือกหมวดงานซ่อม (จำเป็นต้องใส่) --</option>
                  {categoryChoices.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  required
                  value={productCategory}
                  onChange={(e) => setProductCategory(e.target.value)}
                  placeholder="พิมพ์หมวดงานซ่อม เช่น ซ่อมรถไฟฟ้า, แอร์, อินเวอร์เตอร์โซล่าเซลล์ *"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                />
              )}
            </div>

            {/* 7. อาการเสีย ใส่หรือไม่ใส่ก็ได้ */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                7. อาการเสีย <span className="text-slate-400 font-normal">(ใส่หรือไม่ใส่ก็ได้)</span>
              </label>
              <input
                type="text"
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="เช่น รถไม่วิ่ง แบตเสื่อม แอร์ไม่เย็น (ไม่ใส่ก็ได้)"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>

            {/* 8. ราคาประเมิน ใส่หรือไม่ใส่ก็ได้ */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                8. ราคาประเมิน (บาท){' '}
                <span className="text-slate-400 font-normal">(ใส่หรือไม่ใส่ก็ได้)</span>
              </label>
              <input
                type="number"
                min="0"
                placeholder="กรอกราคาประเมินเบื้องต้น (ไม่ใส่ก็ได้)"
                value={estimatedCost}
                onChange={(e) => setEstimatedCost(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-mono"
              />
            </div>
          </div>

          {/* Schedule, Queue & Technician Section */}
          <div className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  คิวงาน (Queue No.) *
                </label>
                <input
                  type="text"
                  required
                  value={queueNumber}
                  onChange={(e) => setQueueNumber(e.target.value)}
                  placeholder="Q-01"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono font-bold text-blue-700"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  วันที่รับแจ้ง *
                </label>
                <input
                  type="date"
                  required
                  value={loggedDate}
                  onChange={(e) => setLoggedDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>

              <div className="col-span-2 sm:col-span-1">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                    {!isStatusEditUnlocked && <Lock className="w-3 h-3 text-emerald-600" />}
                    <span>สถานะงาน *</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsStatusEditUnlocked(!isStatusEditUnlocked)}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                      isStatusEditUnlocked
                        ? 'bg-slate-100 text-slate-700 border-slate-300'
                        : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                    }`}
                  >
                    <Edit3 className="w-2.5 h-2.5" />
                    <span>{isStatusEditUnlocked ? 'ล็อกสถานะ' : 'แก้ไขสถานะ'}</span>
                  </button>
                </div>

                {!isEditing && !isStatusEditUnlocked ? (
                  <div className="w-full px-3 py-2 border border-blue-200 bg-blue-50/70 rounded-lg font-bold text-blue-800 flex items-center justify-between text-xs">
                    <span>{status}</span>
                    <span className="text-[10px] font-normal text-blue-600">เดินหน้าทางเดียว</span>
                  </div>
                ) : (
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as RepairStatus)}
                    className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 font-medium ${
                      isStatusEditUnlocked
                        ? 'border-amber-400 bg-amber-50/40 focus:ring-amber-500 text-amber-900'
                        : 'border-slate-200 focus:ring-blue-500'
                    }`}
                  >
                    {STATUS_OPTIONS.map((st) => {
                      const baseStatus = initialJob ? initialJob.status : 'รับงาน';
                      const baseIdx = getStatusFlowIndex(baseStatus);
                      const optIdx = getStatusFlowIndex(st);
                      const isBackward =
                        !isStatusEditUnlocked &&
                        st !== baseStatus &&
                        (baseIdx === -1 || optIdx === -1 || optIdx < baseIdx);

                      return (
                        <option key={st} value={st} disabled={isBackward}>
                          {st}
                          {isBackward ? ' (ย้อนหลังไม่ได้)' : ''}
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <div className="flex items-center justify-between gap-1.5 mb-1">
                  <label className="text-xs font-semibold text-slate-700">วันนัดหมาย *</label>
                  {effectiveLimit > 0 && appointmentDate && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold tabular-nums border ${
                        isDayQuotaExceeded
                          ? 'bg-rose-50 text-rose-700 border-rose-300'
                          : activeOtherJobsOnDate >= effectiveLimit - 1
                          ? 'bg-amber-50 text-amber-800 border-amber-300'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {activeOtherJobsOnDate}/{effectiveLimit} คิว
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="date"
                    required
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    className={`w-full pl-9 pr-3 py-2 border rounded-lg focus:outline-none focus:ring-2 font-mono ${
                      isDayQuotaExceeded
                        ? 'border-rose-400 bg-rose-50/40 focus:ring-rose-500 text-rose-900'
                        : 'border-slate-200 focus:ring-blue-500'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  เวลานัดหมาย (เตือนก่อน 30 นาที)
                </label>
                <div className="relative">
                  <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={appointmentTime}
                    onChange={(e) => setAppointmentTime(e.target.value)}
                    placeholder="เช่น 09:30 - 11:30"
                    className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {['09:00 - 11:00', '10:00 - 12:00', '13:00 - 15:00', '15:00 - 17:00'].map(
                    (slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setAppointmentTime(slot)}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors cursor-pointer ${
                          appointmentTime === slot
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-200'
                        }`}
                      >
                        {slot.split(' ')[0]}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    ช่างผู้รับผิดชอบงาน
                  </label>
                  {technicians.length === 0 && onOpenSettings && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSettings();
                      }}
                      className="text-[11px] font-semibold text-emerald-600 hover:underline cursor-pointer"
                    >
                      + เพิ่มในตั้งค่า
                    </button>
                  )}
                </div>
                <select
                  value={assignedTechName}
                  onChange={(e) => setAssignedTechName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                >
                  <option value="">
                    {technicianChoices.length === 0
                      ? '-- ยังไม่มีรายชื่อช่าง --'
                      : '-- ยังไม่มอบหมายช่าง --'}
                  </option>
                  {technicianChoices.map((tech) => (
                    <option key={tech} value={tech}>
                      {tech}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Collapsible Optional Extra Fields */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowExtraDetails((prev) => !prev)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-600 hover:bg-slate-100/80 transition-colors cursor-pointer"
            >
              <span>ข้อมูลเพิ่มเติม (ยี่ห้อ/รุ่นสินค้า, ที่อยู่ละเอียด, LINE/FB, พิกัด GPS)</span>
              {showExtraDetails ? (
                <ChevronUp className="w-4 h-4 text-slate-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500" />
              )}
            </button>

            {showExtraDetails && (
              <div className="p-3.5 pt-1 space-y-3 border-t border-slate-200/80">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      สินค้า / ยี่ห้อ / รุ่น (ถ้ามี)
                    </label>
                    <input
                      type="text"
                      value={product}
                      onChange={(e) => setProduct(e.target.value)}
                      placeholder="หากเว้นว่างจะใช้ชื่อหมวดงานซ่อม"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      ค่าซ่อมจริง (บาท)
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder="เว้นว่างไว้หากยังไม่ปิดงาน"
                      value={actualCost}
                      onChange={(e) => setActualCost(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    รายละเอียดงาน / หมายเหตุ
                  </label>
                  <textarea
                    rows={2}
                    value={jobDetails}
                    onChange={(e) => setJobDetails(e.target.value)}
                    placeholder="รายละเอียดเพิ่มเติมหรือวิธีการแก้ไข..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white resize-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    รายละเอียดที่อยู่เพิ่มเติม (บ้านเลขที่ / ซอย / จุดสังเกต)
                  </label>
                  <input
                    type="text"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="เช่น บ้านเลขที่ 45 ใกล้โรงเรียน..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      LINE ID ลูกค้า
                    </label>
                    <div className="relative">
                      <MessageCircle className="w-4 h-4 text-emerald-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={customerLineId}
                        onChange={(e) => setCustomerLineId(e.target.value)}
                        placeholder="LINE ID ลูกค้า (หากมี)"
                        className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                      />
                    </div>
                    {hasPhone && !customerLineId.trim() && customerPhone.trim().length >= 8 && (
                      <p className="mt-1.5 text-[11px] text-sky-700 bg-sky-50 border border-sky-200 rounded-md px-2 py-1 flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <span>หลังบันทึกสามารถส่ง SMS แจ้งเตือนเข้าเบอร์โทรลูกค้าได้ทันที</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Facebook ลูกค้า
                    </label>
                    <div className="relative">
                      <Facebook className="w-4 h-4 text-blue-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={customerFacebook}
                        onChange={(e) => setCustomerFacebook(e.target.value)}
                        placeholder="ชื่อ Facebook ลูกค้า (หากมี)"
                        className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    พิกัด GPS ละติจูด,ลองจิจูด (สำหรับนำทาง Google Maps)
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <MapPin className="w-4 h-4 text-rose-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={mapCoordinates}
                        onChange={(e) => setMapCoordinates(e.target.value)}
                        placeholder="เช่น 16.5442,102.0991 หรือวางลิงก์ Google Maps"
                        className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-mono text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setGeoError(null);
                        if (navigator.geolocation) {
                          navigator.geolocation.getCurrentPosition(
                            (pos) => {
                              setMapCoordinates(
                                `${pos.coords.latitude.toFixed(5)},${pos.coords.longitude.toFixed(5)}`
                              );
                            },
                            () =>
                              setGeoError('ไม่สามารถดึงตำแหน่งปัจจุบันได้ กรุณากรอกพิกัดเอง')
                          );
                        } else {
                          setGeoError('เบราว์เซอร์ไม่รองรับการดึงพิกัด GPS');
                        }
                      }}
                      className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
                    >
                      ใช้พิกัดปัจจุบัน
                    </button>
                  </div>
                  {geoError && <p className="mt-1 text-[11px] text-amber-700">{geoError}</p>}
                </div>
              </div>
            )}
          </div>

          {/* Daily Quota Exceeded Warning */}
          {isDayQuotaExceeded && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">
                    วันนัดหมาย {appointmentDate} มีคิวงานครบกำหนดแล้ว ({activeOtherJobsOnDate}/
                    {effectiveLimit} คิว)
                  </div>
                  <div className="text-[11px] text-rose-700">
                    กรุณาเลือกวันนัดหมายอื่น หรือปรับจำนวนคิวสูงสุดต่อวันในเมนูตั้งค่า
                  </div>
                </div>
              </div>
              {nextAvailableDate && (
                <button
                  type="button"
                  onClick={() => setAppointmentDate(nextAvailableDate)}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  เลื่อนไปวันว่างถัดไป ({nextAvailableDate})
                </button>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isDayQuotaExceeded}
              className={`flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-lg shadow-xs transition-colors ${
                isDayQuotaExceeded
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
              }`}
            >
              <Save className="w-4 h-4" />
              <span>{isEditing ? 'บันทึกการแก้ไข' : 'บันทึกคิวงานซ่อม'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
