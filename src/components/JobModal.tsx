// File: /src/components/JobModal.tsx | Revision: Rev 16 | Version: 1.3.1 | Modified: 2026-11-14
import React, { useState, useEffect } from 'react';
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
} from 'lucide-react';
import { RepairJob, RepairStatus, UserAccount } from '../types';
import { getStatusFlowIndex } from './StatusStepperIcons';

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

  // Form states
  const [queueNumber, setQueueNumber] = useState(nextQueueNumber);
  const [loggedDate, setLoggedDate] = useState(new Date().toISOString().split('T')[0]);
  const [product, setProduct] = useState('');
  const [productCategory, setProductCategory] = useState('');
  const [jobDetails, setJobDetails] = useState('');
  const [symptoms, setSymptoms] = useState('');

  // Customer states
  const [customerName, setCustomerName] = useState('');
  const [hasPhone, setHasPhone] = useState<boolean>(true);
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerLineId, setCustomerLineId] = useState('');
  const [customerFacebook, setCustomerFacebook] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [mapCoordinates, setMapCoordinates] = useState('');

  // Appointment & Costs
  const [appointmentDate, setAppointmentDate] = useState(
    defaultAppointmentDate || new Date().toISOString().split('T')[0]
  );
  const [appointmentTime, setAppointmentTime] = useState('10:00 - 12:00');
  const [estimatedCost, setEstimatedCost] = useState<number | string>('');
  const [actualCost, setActualCost] = useState<number | string>('');
  const [status, setStatus] = useState<RepairStatus>('รับงาน');
  const [isStatusEditUnlocked, setIsStatusEditUnlocked] = useState(false);

  // Warranty & Technician
  const [warrantyDays, setWarrantyDays] = useState<number>(90);
  const [assignedTechName, setAssignedTechName] = useState<string>('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    setIsStatusEditUnlocked(false);
    if (initialJob) {
      const rawPhone = (initialJob.customer.phone || '').trim();
      const jobHasPhone =
        initialJob.customer.hasPhone !== false &&
        rawPhone !== '' &&
        rawPhone !== 'ไม่มีเบอร์' &&
        rawPhone !== '-';

      setQueueNumber(initialJob.queueNumber);
      setLoggedDate(initialJob.loggedDate);
      setProduct(initialJob.product);
      setProductCategory(initialJob.productCategory || '');
      setJobDetails(initialJob.jobDetails);
      setSymptoms(initialJob.symptoms);
      setCustomerName(initialJob.customer.name);
      setHasPhone(jobHasPhone);
      setCustomerPhone(jobHasPhone ? rawPhone : '');
      setCustomerLineId(initialJob.customer.lineId || '');
      setCustomerFacebook(initialJob.customer.facebook || '');
      setCustomerAddress(initialJob.customer.address || '');
      setMapCoordinates(initialJob.customer.mapCoordinates || '');
      setAppointmentDate(initialJob.appointmentDate);
      setAppointmentTime(initialJob.appointmentTime || '');
      setEstimatedCost(initialJob.estimatedCost ? initialJob.estimatedCost : '');
      setActualCost(initialJob.actualCost !== null ? initialJob.actualCost : '');
      setStatus(initialJob.status);
      setWarrantyDays(initialJob.warrantyDays);
      setAssignedTechName(initialJob.assignedUserName || '');
      setNotes(initialJob.notes || '');
    } else {
      setQueueNumber(nextQueueNumber);
      setLoggedDate(new Date().toISOString().split('T')[0]);
      setProduct('');
      setProductCategory('');
      setJobDetails('');
      setSymptoms('');
      setCustomerName('');
      setHasPhone(true);
      setCustomerPhone('');
      setCustomerLineId('');
      setCustomerFacebook('');
      setCustomerAddress('');
      setMapCoordinates('');
      setAppointmentDate(defaultAppointmentDate || new Date().toISOString().split('T')[0]);
      setAppointmentTime('10:00 - 12:00');
      setEstimatedCost('');
      setActualCost('');
      setStatus('รับงาน');
      setWarrantyDays(90);
      setAssignedTechName('');
      setNotes('');
    }
  }, [initialJob, isOpen, nextQueueNumber, defaultAppointmentDate]);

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

  const effectiveLimit =
    typeof dailyQueueLimit === 'number' && dailyQueueLimit > 0 ? dailyQueueLimit : 0;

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

  const nextAvailableDate = React.useMemo(() => {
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isDayQuotaExceeded) {
      return;
    }

    // Calculate warranty end date from appointmentDate or loggedDate
    const baseDate = new Date(appointmentDate || loggedDate);
    const endDate = new Date(baseDate);
    endDate.setDate(endDate.getDate() + Number(warrantyDays));
    const warrantyEndDate = endDate.toISOString().split('T')[0];

    const cleanTech = assignedTechName.trim();

    const jobToSave: RepairJob = {
      id: initialJob ? initialJob.id : `job-${Date.now()}`,
      queueNumber: queueNumber.trim(),
      loggedDate,
      product: product.trim(),
      productCategory: productCategory.trim(),
      jobDetails: jobDetails.trim(),
      symptoms: symptoms.trim(),
      customer: {
        name: customerName.trim(),
        phone: hasPhone ? customerPhone.trim() : '',
        hasPhone,
        lineId: customerLineId.trim(),
        facebook: customerFacebook.trim(),
        address: customerAddress.trim(),
        mapCoordinates: mapCoordinates.trim(),
      },
      appointmentDate,
      appointmentTime: appointmentTime.trim(),
      estimatedCost: estimatedCost !== '' ? Number(estimatedCost) || 0 : 0,
      actualCost: actualCost !== '' ? Number(actualCost) : null,
      status,
      warrantyDays: Number(warrantyDays),
      warrantyStartDate: appointmentDate,
      warrantyEndDate,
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
        {/* Sticky Header: ตารางและหัวข้อบนสุดมองเห็นชัดเจน ไม่ถูกดันหลุดจอ */}
        <div className="flex items-center justify-between border-b border-slate-100 p-4 sm:p-5 bg-slate-50/90 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base leading-tight">
                {isEditing ? 'แก้ไขข้อมูลงานซ่อม' : 'เปิดรับคิวงานซ่อมนอกสถานที่ใหม่'}
              </h3>
              <p className="text-xs text-slate-500">กรอกข้อมูลงาน ลูกค้า และรายละเอียดนัดหมาย</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body: เลื่อนดูข้อมูลได้พอดีกับหน้าจอมือถือและเดสก์ท็อป */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs sm:text-sm">
          {/* Row 1: Queue Number & Logged Date */}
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

          {/* Section: Product & Problem Symptoms */}
          <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200 space-y-3">
            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-blue-600" />
              <span>สินค้า และอาการที่รับแจ้ง</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  สินค้า / ยี่ห้อ / รุ่น *
                </label>
                <input
                  type="text"
                  required
                  value={product}
                  onChange={(e) => setProduct(e.target.value)}
                  placeholder="เช่น แอร์ Daikin Inverter 18000 BTU"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    หมวดงานซ่อม
                  </label>
                  {repairCategories.length === 0 && onOpenSettings && (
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
                <select
                  value={productCategory}
                  onChange={(e) => setProductCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="">
                    {categoryChoices.length === 0
                      ? '-- ยังไม่มีหมวดงานซ่อม (เพิ่มได้ที่เมนูตั้งค่า) --'
                      : '-- เลือกหมวดงานซ่อม --'}
                  </option>
                  {categoryChoices.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                อาการที่รับแจ้ง (Symptom / ปัญหา) *
              </label>
              <input
                type="text"
                required
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="เช่น แอร์ไม่เย็น พัดลมไม่หมุน มีกลิ่นเหม็นไหม้"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                รายละเอียดงาน (Job Details / วิธีการแก้ไข)
              </label>
              <textarea
                rows={2}
                value={jobDetails}
                onChange={(e) => setJobDetails(e.target.value)}
                placeholder="เช่น ล้างทำความสะอาดชุดใหญ่ เช็คเติมน้ำยา เปลี่ยนแคปสตาร์ท..."
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white resize-none"
              />
            </div>
          </div>

          {/* Section: Customer Information (ชื่อ, เบอร์, ไลน์, เฟสบุ๊ค, พิกัด) */}
          <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200 space-y-3">
            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-blue-600" />
              <span>ข้อมูลลูกค้า & พิกัดนำทาง</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  ชื่อลูกค้า *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="คุณสมเกียรติ"
                    className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    เบอร์โทรศัพท์ลูกค้า {hasPhone ? '*' : ''}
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
                    <span>เลือก &quot;ไม่มีเบอร์&quot; — สามารถบันทึกคิวงานได้โดยไม่ต้องกรอกเบอร์โทร</span>
                  </div>
                )}
              </div>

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
                    <span>ไม่มี LINE ลูกค้า — หลังบันทึกสามารถส่ง SMS แจ้งเตือนเข้าเบอร์โทรลูกค้าได้ทันที</span>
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
                ที่อยู่หน้างาน Onsite
              </label>
              <textarea
                rows={2}
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                placeholder="บ้านเลขที่ ซอย ถนน ตำบล/แขวง อำเภอ/เขต จังหวัด... (หากมี)"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white resize-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                พิกัด GPS ละติจูด,ลองจิจูด (สำหรับคลิกนำทาง Google Maps)
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <MapPin className="w-4 h-4 text-rose-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={mapCoordinates}
                    onChange={(e) => setMapCoordinates(e.target.value)}
                    placeholder="เช่น 13.7563,100.5018 หรือวางลิงก์ Google Maps"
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
                          setMapCoordinates(`${pos.coords.latitude.toFixed(5)},${pos.coords.longitude.toFixed(5)}`);
                        },
                        () => setGeoError('ไม่สามารถดึงตำแหน่งปัจจุบันได้ กรุณากรอกพิกัดเอง')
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
              {geoError && (
                <p className="mt-1 text-[11px] text-amber-700">{geoError}</p>
              )}
            </div>
          </div>

          {/* Section: Appointment, Cost & Warranty */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            <div>
              <div className="flex items-center justify-between gap-1.5 mb-1">
                <label className="text-xs font-semibold text-slate-700">
                  วันนัดหมาย *
                </label>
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
                เวลานัดหมาย (แจ้งเตือนล่วงหน้า 30 นาที)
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
                {['09:00 - 11:00', '10:00 - 12:00', '13:00 - 15:00', '15:00 - 17:00'].map((slot) => (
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
                ))}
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
                    ? '-- ยังไม่มีรายชื่อช่าง (เพิ่มในเมนูตั้งค่า) --'
                    : '-- ยังไม่มอบหมายช่าง --'}
                </option>
                {technicianChoices.map((tech) => (
                  <option key={tech} value={tech}>
                    {tech}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                ประเมินค่าซ่อม (บาท)
              </label>
              <input
                type="number"
                min="0"
                placeholder="ประเมินค่าซ่อมเบื้องต้น"
                value={estimatedCost}
                onChange={(e) => setEstimatedCost(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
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
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                ระยะประกันงานซ่อม (วัน) *
              </label>
              <select
                value={warrantyDays}
                onChange={(e) => setWarrantyDays(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
              >
                <option value={0}>ไม่มีประกัน (0 วัน)</option>
                <option value={30}>30 วัน (1 เดือน)</option>
                <option value={60}>60 วัน (2 เดือน)</option>
                <option value={90}>90 วัน (3 เดือน)</option>
                <option value={180}>180 วัน (6 เดือน)</option>
                <option value={365}>365 วัน (1 ปี)</option>
                {![0, 30, 60, 90, 180, 365].includes(warrantyDays) && (
                  <option value={warrantyDays}>{warrantyDays} วัน (กำหนดเอง)</option>
                )}
              </select>
            </div>
          </div>

          {/* Daily Quota Exceeded Warning */}
          {isDayQuotaExceeded && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">
                    วันนัดหมาย {appointmentDate} มีคิวงานครบกำหนดแล้ว ({activeOtherJobsOnDate}/{effectiveLimit} คิว)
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
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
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
