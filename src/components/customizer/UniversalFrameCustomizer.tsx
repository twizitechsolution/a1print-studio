import React, { useState, useEffect, useRef, useMemo } from 'react';
import { UniversalFrameTemplate, PhotoSlotConfig, TextZoneConfig } from '../../types/template';
import { PhotoCropModal } from './PhotoCropModal';
import { generateHighResPrintFile } from '../../utils/printExporter';
import { Eye, ArrowRight, Image as ImageIcon, Sparkles, Loader2, X, ShieldCheck, Truck, CreditCard, RefreshCw, Star, Tag, Clock, Flame, Wand2 } from 'lucide-react';
import { InteractiveCalendarZone } from './InteractiveCalendarZone';
import { getRandomBirthdayMessage } from '../../data/messageBank';
import { DeliveryPincodeChecker } from '../cart/DeliveryPincodeChecker';
import { getFrameShapeStyles } from '../../utils/shapeStyles';
import { resolveVisibility } from '../../admin/template-studio/utils/templateDefaults';
import { renderTemplateComposite } from '../../utils/templateCompositor';
import { useCustomizerSessionStore } from '../../store/useCustomizerSessionStore';

interface UniversalFrameCustomizerProps {
  template: UniversalFrameTemplate;
  onProceedToCheckout: (
    photoValues: Record<string, string>,
    textValues: Record<string, string>,
    selectedSize: string,
    compiledFrameDataUrl?: string
  ) => void;
}

// 🗓️ LovecraftbySE Style Date Dropdown Picker Component
const DatePickerControl: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
}> = ({ label, value, onChange }) => {
  const days = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 50 }, (_, i) => String(currentYear - i));

  // Parse existing formatted date string (e.g. "20 Nov 2023" or "16/10/2023")
  let selectedDay = '';
  let selectedMonth = '';
  let selectedYear = '';

  if (value) {
    const slashMatch = value.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
    if (slashMatch) {
      selectedDay = slashMatch[1].padStart(2, '0');
      const mNum = parseInt(slashMatch[2], 10);
      selectedMonth = months[mNum - 1] || '';
      selectedYear = slashMatch[3].length === 2 ? `20${slashMatch[3]}` : slashMatch[3];
    } else {
      const parts = value.trim().split(/\s+/);
      selectedDay = parts[0]?.padStart(2, '0') || '';
      selectedMonth = parts[1] || '';
      selectedYear = parts[2] || '';
    }
  }

  const updateDate = (day: string, month: string, year: string) => {
    if (!day && !month && !year) {
      onChange('');
      return;
    }
    const d = day || '01';
    const m = month || 'Jan';
    const y = year || String(currentYear);
    onChange(`${d} ${m} ${y}`);
  };

  return (
    <div className="space-y-1.5 col-span-full">
      <label className="text-xs font-bold text-gray-800">{label} :</label>
      <div className="grid grid-cols-3 gap-2">
        <select
          value={selectedDay}
          onChange={(e) => updateDate(e.target.value, selectedMonth, selectedYear)}
          className="w-full px-3 py-2 text-xs bg-white border border-gray-300 rounded-xl focus:outline-hidden focus:border-[#F82BA9] font-bold text-gray-800 cursor-pointer"
        >
          <option value="">Day</option>
          {days.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>

        <select
          value={selectedMonth}
          onChange={(e) => updateDate(selectedDay, e.target.value, selectedYear)}
          className="w-full px-3 py-2 text-xs bg-white border border-gray-300 rounded-xl focus:outline-hidden focus:border-[#F82BA9] font-bold text-gray-800 cursor-pointer"
        >
          <option value="">Month</option>
          {months.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>

        <select
          value={selectedYear}
          onChange={(e) => updateDate(selectedDay, selectedMonth, e.target.value)}
          className="w-full px-3 py-2 text-xs bg-white border border-gray-300 rounded-xl focus:outline-hidden focus:border-[#F82BA9] font-bold text-gray-800 cursor-pointer"
        >
          <option value="">Year</option>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>
    </div>
  );
};

// ⏰ LovecraftbySE Style Time Dropdown Picker Component (Hour, Minute & AM/PM Pills)
const TimePickerControl: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
}> = ({ label, value, onChange }) => {
  const hours = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
  const minutes = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

  // Parse existing formatted time string (e.g. "08:20 PM" or "04:35.p.m" or "04:35")
  const match = (value || '').match(/(\d{1,2})[:.](\d{2})\s*(?:([ap]\.?m\.?)|([ap]m))?/i);
  const selectedHour = match ? match[1].padStart(2, '0') : '';
  const selectedMinute = match ? match[2] : '';
  let selectedPeriod = 'AM';
  if (match && (match[3] || match[4])) {
    const rawP = (match[3] || match[4]).toLowerCase();
    selectedPeriod = rawP.includes('p') ? 'PM' : 'AM';
  }

  const updateTime = (hour: string, minute: string, period: string) => {
    if (!hour && !minute) {
      onChange('');
      return;
    }
    const h = hour || '12';
    const m = minute || '00';
    const p = period || 'AM';
    onChange(`${h}:${m} ${p}`);
  };

  return (
    <div className="space-y-1.5 col-span-full">
      <label className="text-xs font-bold text-gray-800">{label} :</label>
      <div className="flex items-center gap-2">
        <select
          value={selectedHour}
          onChange={(e) => updateTime(e.target.value, selectedMinute, selectedPeriod)}
          className="flex-1 px-3 py-2 text-xs bg-white border border-gray-300 rounded-xl focus:outline-hidden focus:border-[#F82BA9] font-bold text-gray-800 cursor-pointer"
        >
          <option value="">Hour</option>
          {hours.map((h) => (
            <option key={h} value={h}>{h}</option>
          ))}
        </select>

        <span className="font-extrabold text-gray-500 text-sm">:</span>

        <select
          value={selectedMinute}
          onChange={(e) => updateTime(selectedHour, e.target.value, selectedPeriod)}
          className="flex-1 px-3 py-2 text-xs bg-white border border-gray-300 rounded-xl focus:outline-hidden focus:border-[#F82BA9] font-bold text-gray-800 cursor-pointer"
        >
          <option value="">Minute</option>
          {minutes.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>

        <div className="flex items-center rounded-xl border border-gray-300 overflow-hidden bg-white shrink-0 shadow-2xs">
          <button
            type="button"
            onClick={() => updateTime(selectedHour, selectedMinute, 'AM')}
            className={`px-3 py-2 text-xs font-black cursor-pointer transition-colors ${
              selectedPeriod === 'AM'
                ? 'bg-[#160E4B] text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            AM
          </button>
          <button
            type="button"
            onClick={() => updateTime(selectedHour, selectedMinute, 'PM')}
            className={`px-3 py-2 text-xs font-black cursor-pointer transition-colors ${
              selectedPeriod === 'PM'
                ? 'bg-[#F82BA9] text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            PM
          </button>
        </div>
      </div>
    </div>
  );
};

export const UniversalFrameCustomizer: React.FC<UniversalFrameCustomizerProps> = ({
  template,
  onProceedToCheckout,
}) => {
  const {
    photoValues,
    textValues,
    setTextValue,
    setPhotoValue,
    uploadCustomerPhoto,
    selectedSize,
    setSelectedSize,
    initSession,
  } = useCustomizerSessionStore();

  const liveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fontValues, setFontValues] = useState<Record<string, string>>({});
  const [validationError, setValidationError] = useState<string | null>(null);
  const [missingSlotIds, setMissingSlotIds] = useState<Set<string>>(new Set());
  const [missingZoneIds, setMissingZoneIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    initSession(template);
  }, [template.id]);

  // Active Angle Image state for multi-angle photo gallery switching (declared before liveCanvasRef effect!)
  const [activeAngleImage, setActiveAngleImage] = useState<string | null>(null);

  // Track exact rendered canvas aspect ratio so frame border fits image edge-to-edge with ZERO white gaps
  const [liveCanvasAspect, setLiveCanvasAspect] = useState<number>(() => {
    if (template.documentDimensions?.width && template.documentDimensions?.height) {
      return template.documentDimensions.width / template.documentDimensions.height;
    }
    const orient = (template.product as any)?.orientation || (template as any).orientation;
    return orient === 'landscape' ? 4 / 3 : 4 / 5;
  });

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (liveCanvasRef.current && active) {
        renderTemplateComposite({
          canvas: liveCanvasRef.current,
          template,
          customerInputs: { photoValues, textValues },
          targetWidth: 1000,
          targetHeight: 1250,
          drawFrameBorder: false,
        })
          .then(() => {
            if (active && liveCanvasRef.current && liveCanvasRef.current.width > 0 && liveCanvasRef.current.height > 0) {
              const nextAspect = liveCanvasRef.current.width / liveCanvasRef.current.height;
              setLiveCanvasAspect((prev) => (Math.abs(prev - nextAspect) > 0.005 ? nextAspect : prev));
            }
          })
          .catch((err) => {
            if (active) console.warn('Live canvas render error:', err);
          });
      }
    }, 100);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [template, photoValues, textValues, activeAngleImage]);

  const FONT_OPTIONS = [
    'Playfair Display',
    'Poppins',
    'Dancing Script',
    'Cinzel',
    'Bebas Neue',
    'Great Vibes',
    'Pacifico',
    'Lobster',
    'Caveat',
    'Montserrat',
    'Raleway',
    'Lora',
    'Cormorant Garamond',
    'Baloo 2',
    'Jost',
  ];

  // Helper to map PSD embedded font names to available Google Fonts with cursive/serif fallbacks
  const resolvePSDWebFont = (fontFamily?: string) => {
    if (!fontFamily) return "'Jost', sans-serif";
    const f = fontFamily.toLowerCase();
    if (f.includes('floryfic') || f.includes('cinderella') || f.includes('script') || f.includes('great vibes') || f.includes('dancing') || f.includes('cursive') || f.includes('calligraph')) {
      return "'Great Vibes', 'Dancing Script', cursive";
    }
    if (f.includes('clarendon') || f.includes('times') || f.includes('georgia') || f.includes('serif')) {
      return "'Playfair Display', serif";
    }
    if (f.includes('cinzel')) {
      return "'Cinzel', serif";
    }
    if (f.includes('montserrat')) {
      return "'Montserrat', sans-serif";
    }
    if (f.includes('poppins')) {
      return "'Poppins', sans-serif";
    }
    return `'${fontFamily}', 'Jost', sans-serif`;
  };

  // Responsive font size calculation based on container width query
  const resolveResponsiveFontSize = (zone: TextZoneConfig) => {
    const baseSize = zone.fontSize || 24;
    if (baseSize >= 50) {
      return 'clamp(12px, 4.2cqw, 18px)';
    }
    if (baseSize >= 25) {
      return 'clamp(11px, 3.2cqw, 15px)';
    }
    return 'clamp(9px, 2.6cqw, 12px)';
  };

  const [activeSlotForCrop, setActiveSlotForCrop] = useState<any | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewModalImage, setPreviewModalImage] = useState<string | null>(null);

  const samplePreviewImg =
    template.baseImageUrl ||
    template.cleanBaseImageUrl ||
    'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=800&q=80';

  const cleanArtworkImg =
    template.cleanBaseImageUrl ||
    template.baseImageUrl ||
    'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=800&q=80';

  const hasCustomPhotos = Object.values(photoValues).some((v) => Boolean(v && v.trim() !== ''));
  const hasCustomTexts = Object.values(textValues).some((v) => Boolean(v && v.trim() !== ''));
  const isCustomized = hasCustomPhotos || hasCustomTexts;

  const baseImg = isCustomized ? cleanArtworkImg : samplePreviewImg;
  const rawAngleImages = 
    (template as any).images || 
    (template as any).angleImages || 
    (template as any).product?.images || 
    (template as any).product?.angleImages || 
    [];
  
  // Uploader 1 (samplePreviewImg) MUST ALWAYS be Position 1 (Default Main View), followed by Uploader 2 gallery photos!
  const availableAngleImages: string[] = Array.from(
    new Set([samplePreviewImg, ...(Array.isArray(rawAngleImages) ? rawAngleImages.filter(Boolean) : [])])
  );
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState<boolean>(false);
  const [compiledPreviewUrl, setCompiledPreviewUrl] = useState<string | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState<boolean>(false);
  const [isExportingCanvas, setIsExportingCanvas] = useState<boolean>(false);
  const [liveViewers, setLiveViewers] = useState<number>(360);
  const [generatedZones, setGeneratedZones] = useState<Record<string, boolean>>({});

  const [watermarkSettings, setWatermarkSettings] = useState<{ enabled: boolean; text: string }>(() => {
    const saved = localStorage.getItem('a1print_watermark_settings');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return { enabled: false, text: '' };
  });

  const handleOpenPreviewModal = async () => {
    setIsLoadingPreview(true);
    setIsPreviewModalOpen(true);
    try {
      const compiled = await Promise.race([
        generateHighResPrintFile(template, photoValues, textValues, 1200, 1760),
        new Promise<string>((res) => setTimeout(() => res(''), 2500)),
      ]);
      if (compiled) {
        setCompiledPreviewUrl(compiled);
      }
    } catch (e) {
      console.warn('Preview compilation fallback:', e);
    } finally {
      setIsLoadingPreview(false);
    }
  };

  // ⚡ Auto-Snap Back to Uploader 1 Main Frame Image only when customer actively makes a new edit
  const prevCustomInputsRef = useRef({ photoValues, textValues });
  useEffect(() => {
    const prev = prevCustomInputsRef.current;
    const photoChanged = JSON.stringify(prev.photoValues) !== JSON.stringify(photoValues);
    const textChanged = JSON.stringify(prev.textValues) !== JSON.stringify(textValues);
    prevCustomInputsRef.current = { photoValues, textValues };

    if ((photoChanged || textChanged) && activeAngleImage !== null && activeAngleImage !== baseImg) {
      setActiveAngleImage(null); // Switch back to main frame only when customer makes an actual edit!
    }
  }, [photoValues, textValues, activeAngleImage, baseImg]);

  useEffect(() => {
    const loadWatermark = () => {
      const saved = localStorage.getItem('a1print_watermark_settings');
      if (saved) {
        try { setWatermarkSettings(JSON.parse(saved)); } catch (e) {}
      }
    };
    loadWatermark();
  }, [isPreviewModalOpen]);

  // Deterrent against saving/printing/capturing the high-res preview modal
  const [previewShielded, setPreviewShielded] = useState(false);
  const [copyWarning, setCopyWarning] = useState(false);

  useEffect(() => {
    if (!isPreviewModalOpen) {
      setPreviewShielded(false);
      setCopyWarning(false);
      return;
    }

    const triggerWarning = () => {
      setCopyWarning(true);
      setTimeout(() => setCopyWarning(false), 2600);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (
        e.key === 'PrintScreen' ||
        ((e.ctrlKey || e.metaKey) && (key === 's' || key === 'p' || key === 'u')) ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && (key === 's' || key === 'i'))
      ) {
        e.preventDefault();
        e.stopPropagation();
        triggerWarning();
        if (e.key === 'PrintScreen' && navigator.clipboard?.writeText) {
          navigator.clipboard.writeText('').catch(() => {});
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen') {
        triggerWarning();
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText('').catch(() => {});
        }
      }
    };

    const handleBlur = () => setPreviewShielded(true);
    const handleFocus = () => setPreviewShielded(false);
    const handleVisibility = () => setPreviewShielded(document.hidden);

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isPreviewModalOpen]);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    const scheduleNextViewerUpdate = () => {
      const randomInterval = Math.floor(Math.random() * 5000) + 10000;

      timeoutId = setTimeout(() => {
        const delta = Math.floor(Math.random() * 15) - 7;
        setLiveViewers((prev) => Math.min(380, Math.max(305, prev + delta)));
        scheduleNextViewerUpdate();
      }, randomInterval);
    };

    scheduleNextViewerUpdate();

    return () => clearTimeout(timeoutId);
  }, []);

  // Crop Modal state
  const [cropModalOpen, setCropModalOpen] = useState<boolean>(false);
  const [activeSlotId, setActiveSlotId] = useState<string | null>(null);
  const [tempUploadedImage, setTempUploadedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const photoSlots = template.photoSlots || [];
  const textZones = template.textZones || [];
  const rawPhotoSlots = photoSlots;
  const rawTextZones = textZones;

  // Phase 4: Enforce LayerVisibility & visibleToCustomer
  // Layers with visibleToCustomer === false or userVisible === false are hidden from the customer's customization controls
  const visiblePhotoSlots = useMemo(
    () => rawPhotoSlots.filter((slot) => slot.visibleToCustomer !== false && resolveVisibility(slot.visibility).userVisible),
    [rawPhotoSlots]
  );

  const visibleTextZones = useMemo(
    () => rawTextZones.filter((zone) => zone.visibleToCustomer !== false && resolveVisibility(zone.visibility).userVisible),
    [rawTextZones]
  );

  // Unified ordered customization elements (Photo Slots + Text Zones) matching admin layer ordering
  const orderedCustomizerElements = useMemo(() => {
    const slotsMap = new Map<string, PhotoSlotConfig>(visiblePhotoSlots.map((s) => [s.id, s]));
    const zonesMap = new Map<string, TextZoneConfig>(visibleTextZones.map((z) => [z.id, z]));

    if (template.fieldOrder && template.fieldOrder.length > 0) {
      const result: ({ kind: 'slot'; data: PhotoSlotConfig } | { kind: 'zone'; data: TextZoneConfig })[] = [];
      const handled = new Set<string>();

      template.fieldOrder.forEach((id) => {
        if (slotsMap.has(id)) {
          result.push({ kind: 'slot', data: slotsMap.get(id)! });
          handled.add(id);
        } else if (zonesMap.has(id)) {
          result.push({ kind: 'zone', data: zonesMap.get(id)! });
          handled.add(id);
        }
      });

      // Append any remaining slots/zones not in fieldOrder
      visiblePhotoSlots.forEach((s) => {
        if (!handled.has(s.id)) result.push({ kind: 'slot', data: s });
      });
      visibleTextZones.forEach((z) => {
        if (!handled.has(z.id)) result.push({ kind: 'zone', data: z });
      });

      return result;
    }

    // Default: photo slots first, then text zones
    return [
      ...visiblePhotoSlots.map((s) => ({ kind: 'slot' as const, data: s })),
      ...visibleTextZones.map((z) => ({ kind: 'zone' as const, data: z })),
    ];
  }, [visiblePhotoSlots, visibleTextZones, template.fieldOrder]);

  // Handle Photo Select -> Opens Crop Modal
  const handleOpenCropModal = (slotId: string) => {
    const slot = rawPhotoSlots.find((s) => s.id === slotId);
    if (slot && !resolveVisibility(slot.visibility).userEditable) {
      return; // Non-editable slot
    }
    setActiveSlotId(slotId);
    setActiveSlotForCrop(slot || null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const rawBase64 = reader.result as string;
        setTempUploadedImage(rawBase64);
        setCropModalOpen(true);
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle Crop Confirmation
  const handleCropAndSubmit = (croppedDataUrl: string) => {
    if (activeSlotId) {
      setPhotoValue(activeSlotId, croppedDataUrl);
      if (missingSlotIds.has(activeSlotId)) {
        setMissingSlotIds((prev) => {
          const next = new Set(prev);
          next.delete(activeSlotId);
          return next;
        });
      }
      uploadCustomerPhoto(activeSlotId, croppedDataUrl).catch((err) => {
        console.warn('Background upload of customer photo to Cloudinary:', err);
      });
    }
    setCropModalOpen(false);
    setTempUploadedImage(null);
    setActiveSlotId(null);
    setActiveSlotForCrop(null);
  };

  // Proceed with High-Res Export -> Checkout (Strict Validation on REQUIRED Visible Fields Only!)
  const handleProceedWithExport = async () => {
    // 1. Mandatory Text Fields Validation (only for visible & required text zones)
    const missingText = visibleTextZones.filter((z) => {
      const isReq = z.required || resolveVisibility(z.visibility).required;
      if (!isReq) return false;
      return !textValues[z.id] || textValues[z.id].trim() === '';
    });

    // 2. Mandatory Photo Slots Validation (only for visible & required photo slots)
    const missingPhotos = visiblePhotoSlots.filter((s) => {
      const isReq = s.required || resolveVisibility(s.visibility).required;
      if (!isReq) return false;
      return !photoValues[s.id];
    });

    if (missingText.length > 0 || missingPhotos.length > 0) {
      setMissingZoneIds(new Set(missingText.map((z) => z.id)));
      setMissingSlotIds(new Set(missingPhotos.map((s) => s.id)));

      const missingLabels = [
        ...missingPhotos.map((p) => resolveVisibility(p.visibility).userLabel || p.label),
        ...missingText.map((t) => resolveVisibility(t.visibility).userLabel || t.label),
      ].join(', ');

      setValidationError(`⚠️ Required customization field(s) missing! Please complete: ${missingLabels}`);
      return;
    }

    setMissingZoneIds(new Set());
    setMissingSlotIds(new Set());
    setValidationError(null);
    setIsExportingCanvas(true);
    try {
      const exportW = selectedSize === 'A3' ? 3600 : 2400;
      const exportH = selectedSize === 'A3' ? 5400 : 3600;
      const compiled = await generateHighResPrintFile(template, photoValues, textValues, exportW, exportH);
      setIsExportingCanvas(false);
      onProceedToCheckout(photoValues, textValues, selectedSize, compiled || template.cleanBaseImageUrl || template.baseImageUrl);
    } catch (err) {
      console.warn('Canvas export fallback:', err);
      setIsExportingCanvas(false);
      onProceedToCheckout(photoValues, textValues, selectedSize, template.cleanBaseImageUrl || template.baseImageUrl);
    }
  };

  // Amazon / Flipkart-style cursor-tracking hover zoom state for reading fine frame details
  const [zoomState, setZoomState] = useState<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 50,
    y: 50,
  });

  const handlePreviewMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomState({ active: true, x, y });
  };

  const handlePreviewMouseLeave = () => {
    setZoomState((prev) => ({ ...prev, active: false }));
  };

  // Detect if customer has started customization (entered text or uploaded photo)
  const hasStartedCustomization = useMemo(() => {
    const safeText = textValues || {};
    const safePhoto = photoValues || {};
    const hasTextValues = Object.values(safeText).some((v) => v && String(v).trim().length > 0);
    const hasPhotoValues = Object.values(safePhoto).some((v) => v && String(v).length > 0);
    return Boolean(hasTextValues || hasPhotoValues);
  }, [textValues, photoValues]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start font-jost select-none">
      
      {/* Left Column: Sticky Live Frame Visualizer (5 Cols) — Right-Click & Drag Copyright Protected */}
      <div
        className="lg:col-span-5 lg:sticky lg:top-24 flex flex-col items-center space-y-4 select-none"
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
      >
        
        {/* Gallery View: Full-width edge-to-edge image display with ZERO side gaps (matching giftingstudio.in) */}
        {activeAngleImage && activeAngleImage !== baseImg && activeAngleImage !== availableAngleImages[0] ? (
          <div className="relative w-full aspect-square sm:aspect-[4/5] rounded-3xl overflow-hidden bg-white border border-gray-200 shadow-md flex items-center justify-center">
            <img
              src={activeAngleImage}
              alt={`${template.title} Gallery Photo`}
              draggable={false}
              className="w-full h-full object-cover transition-all duration-300 pointer-events-none select-none"
            />
            {/* Subtle Floating Photo Badge */}
            <div className="absolute top-4 left-4 z-10">
              <span className="px-3 py-1 bg-black/60 backdrop-blur-md text-white font-extrabold text-[11px] rounded-full shadow-md uppercase tracking-wider">
                Gallery View
              </span>
            </div>
          </div>
        ) : (
          /* Main Product Image inside Frame with Frame Border & Room Background visible behind it */
          <div 
            className="relative w-full aspect-square sm:aspect-[4/5] rounded-3xl overflow-hidden p-4 sm:p-6 flex items-center justify-center shadow-md border border-gray-200"
            style={{
              backgroundImage: "url('https://lovecraftbyse.com/wp-content/uploads/2025/06/single-bg.webp')",
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            {/* Top-Left Promotional Badges (LovecraftbySE Style) */}
            <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
              <span className="px-3 py-1 bg-[#F82BA9] text-white font-extrabold text-[11px] rounded-md shadow-md uppercase tracking-wider">
                33% Off
              </span>
              <span className="px-3 py-1 bg-sky-500 text-white font-extrabold text-[11px] rounded-md shadow-md uppercase tracking-wider">
                COD Available
              </span>
            </div>

            {/* Interactive Main Frame Template Canvas (with Amazon/Flipkart-style Hover Zoom!) */}
            <div
              onMouseMove={handlePreviewMouseMove}
              onMouseLeave={handlePreviewMouseLeave}
              className={`relative rounded-xs border-[12px] sm:border-[16px] border-black shadow-[0_25px_60px_rgba(0,0,0,0.6)] bg-white overflow-hidden font-serif select-none transition-all cursor-zoom-in ${
                liveCanvasAspect > 1.08 ? 'w-full max-w-[460px]' : 'h-full max-h-full w-auto max-w-full'
              }`}
              style={{
                aspectRatio: `${liveCanvasAspect}`,
              }}
            >
              <canvas
                id="live-frame-canvas"
                ref={liveCanvasRef}
                onContextMenu={(e) => e.preventDefault()}
                className="w-full h-full block object-cover transition-transform duration-150 ease-out select-none"
                style={{
                  transform: zoomState.active ? 'scale(2.15)' : 'scale(1)',
                  transformOrigin: `${zoomState.x}% ${zoomState.y}%`,
                }}
              />
              {!zoomState.active && (
                <div className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-xs text-white text-[10px] font-semibold absolute bottom-2.5 right-2.5 pointer-events-none">
                  <span>Hover to zoom</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Sleek Multi-Photo Thumbnail Row (Matching giftingstudio.in style) */}
        {availableAngleImages.length > 1 && (
          <div className="w-full pt-1">
            <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
              {availableAngleImages.map((imgUrl: string, idx: number) => {
                const isMainThumbnail = idx === 0 || imgUrl === baseImg;
                const isActive = isMainThumbnail
                  ? (!activeAngleImage || activeAngleImage === baseImg)
                  : activeAngleImage === imgUrl;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveAngleImage(isMainThumbnail ? baseImg : imgUrl)}
                    className={`relative w-16 sm:w-20 aspect-square rounded-2xl overflow-hidden border-2 transition-all cursor-pointer shrink-0 ${
                      isActive
                        ? 'border-[#F82BA9] ring-2 ring-[#F82BA9]/30 shadow-md scale-105'
                        : 'border-gray-200 hover:border-pink-300 opacity-80 hover:opacity-100 hover:scale-102'
                    }`}
                  >
                    <img src={imgUrl} alt={`View ${idx + 1}`} draggable={false} className="w-full h-full object-cover pointer-events-none select-none" />
                    {isMainThumbnail && (
                      <span className="absolute bottom-0 inset-x-0 bg-black/75 text-white text-[8px] sm:text-[9px] font-extrabold py-0.5 uppercase tracking-wider text-center">
                        Frame
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

      </div>

      {/* Right Column: LovecraftbySE Product Header & Form Controls (7 Cols) */}
      <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-xs space-y-5">
        
        {/* Product Title Header */}
        <div className="space-y-2">
          <h1 className="font-playfair text-2xl sm:text-3xl font-extrabold text-[#160E4B] leading-tight">
            {template.title}
          </h1>

          {/* Dynamic Price & Ratings Bar (Synced with Admin Product Pricing) */}
          {(() => {
            const sizesList = Array.isArray(template.product?.sizes) ? template.product.sizes : [];
            const a4Opt = sizesList.find((s: any) => String(s.id || s.name).toUpperCase().includes('A4')) || sizesList[0];
            const a3Opt = sizesList.find((s: any) => String(s.id || s.name).toUpperCase().includes('A3')) || sizesList[1];
            const isA3 = String(selectedSize).toUpperCase().includes('A3');
            const activePrice = isA3
              ? (a3Opt?.price ?? Math.round((template.basePrice || 699) * 1.4))
              : (a4Opt?.price ?? template.basePrice ?? 699);
            const activeOrig = isA3
              ? (a3Opt?.originalPrice ?? Math.round((template.originalPrice || 999) * 1.4))
              : (a4Opt?.originalPrice ?? template.originalPrice ?? 999);
            const activeDisc = activeOrig > activePrice ? Math.round(((activeOrig - activePrice) / activeOrig) * 100) : 0;
            return (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-baseline gap-2">
                  <span className="font-extrabold text-xl sm:text-2xl text-[#F82BA9] tabular-nums">
                    Rs.{Number(activePrice).toLocaleString('en-IN')}.00
                  </span>
                  {activeOrig > activePrice && (
                    <span className="text-xs sm:text-sm text-gray-400 line-through tabular-nums">
                      Rs.{Number(activeOrig).toLocaleString('en-IN')}.00
                    </span>
                  )}
                  {activeDisc > 0 && (
                    <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 tabular-nums">
                      {activeDisc}% OFF
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 bg-[#FEEDF7]/70 text-[#F82BA9] px-3 py-1 rounded-full text-xs font-extrabold border border-[#F3B4DA]">
                  <Star className="w-3.5 h-3.5 fill-[#F82BA9] text-[#F82BA9]" />
                  <span>4.3 • 3 Reviews</span>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Urgency & Trending Badges Row */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <div className="px-3.5 py-1.5 bg-[#160E4B] text-white rounded-xl flex items-center gap-1.5 shadow-xs">
            <Tag className="w-3.5 h-3.5 text-pink-400" />
            <span>Hurry up ! Prices may increase soon</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 bg-[#F82BA9] text-white rounded-xl flex items-center gap-1">
              <Flame className="w-3.5 h-3.5" /> Trending
            </span>

            <span className="px-3 py-1.5 bg-[#FEEDF7] text-pink-900 rounded-xl border border-[#F3B4DA] flex items-center gap-1.5 text-[11px]">
              <Clock className="w-3.5 h-3.5 text-[#F82BA9]" />
              <span>
                {(() => {
                  const currentHourSeed = Math.floor(Date.now() / (1000 * 60 * 60));
                  const idHash = (template.productId || 'prod-1').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
                  const dynamicOrderCount = 25 + ((idHash * 37 + currentHourSeed * 13) % 38);
                  return dynamicOrderCount;
                })()} orders Placed in last 24 hours.
              </span>
            </span>
          </div>
        </div>

        {/* Size Selection Cards: A4 by default, A3 optional */}
        <div className="space-y-2 pt-1">
          <label className="block text-xs font-extrabold text-gray-800">
            Size (Select frame size)
          </label>
          {/* Dynamic A4 / A3 Size Cards */}
          {(() => {
            const sizesList = Array.isArray(template.product?.sizes) ? template.product.sizes : [];
            const a4Opt = sizesList.find((s: any) => String(s.id || s.name).toUpperCase().includes('A4')) || sizesList[0];
            const a3Opt = sizesList.find((s: any) => String(s.id || s.name).toUpperCase().includes('A3')) || sizesList[1];
            const a4Price = a4Opt?.price ?? template.basePrice ?? 699;
            const a4Orig = a4Opt?.originalPrice ?? template.originalPrice ?? 999;
            const a3Price = a3Opt?.price ?? Math.round((template.basePrice || 699) * 1.4);
            const a3Orig = a3Opt?.originalPrice ?? Math.round((template.originalPrice || 999) * 1.4);
            return (
              <div className="grid grid-cols-2 gap-3">
                {/* A4 Size (Default) */}
                <div
                  onClick={() => setSelectedSize('A4')}
                  className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                    !String(selectedSize).toUpperCase().includes('A3')
                      ? 'border-[#F82BA9] bg-[#F82BA9]/5 ring-2 ring-[#F82BA9]'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-extrabold text-sm text-[#160E4B]">A4 (8x12 Inch)</h4>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 bg-[#FEEDF7] text-[#F82BA9] rounded-md">Default</span>
                  </div>
                  <div className="flex items-baseline gap-1.5 mt-1 tabular-nums">
                    <span className="font-extrabold text-sm text-[#F82BA9]">Rs.{Number(a4Price).toLocaleString('en-IN')}.00</span>
                    {a4Orig > a4Price && (
                      <span className="text-xs text-gray-400 line-through">Rs.{Number(a4Orig).toLocaleString('en-IN')}.00</span>
                    )}
                  </div>
                </div>

                {/* A3 Size */}
                <div
                  onClick={() => setSelectedSize('A3')}
                  className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                    String(selectedSize).toUpperCase().includes('A3')
                      ? 'border-[#F82BA9] bg-[#F82BA9]/5 ring-2 ring-[#F82BA9]'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-extrabold text-sm text-[#160E4B]">A3 (12x18 Inch)</h4>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded-md">Large</span>
                  </div>
                  <div className="flex items-baseline gap-1.5 mt-1 tabular-nums">
                    <span className="font-extrabold text-sm text-gray-900">Rs.{Number(a3Price).toLocaleString('en-IN')}.00</span>
                    {a3Orig > a3Price && (
                      <span className="text-xs text-gray-400 line-through">Rs.{Number(a3Orig).toLocaleString('en-IN')}.00</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Scrollable Customization Box (Photo Uploads & Text Inputs in exact admin order) */}
        {orderedCustomizerElements.length > 0 && (
          <div className="p-4 sm:p-5 bg-purple-50/40 rounded-2xl border border-purple-100 max-h-[440px] overflow-y-auto space-y-4 scrollbar-thin">
            
            {/* Validation Error Alert Banner */}
            {validationError && (
              <div className="p-3.5 bg-rose-50 border border-rose-300 rounded-2xl text-rose-800 text-xs font-bold flex items-center justify-between shadow-xs">
                <span>{validationError}</span>
                <button onClick={() => setValidationError(null)} className="text-rose-600 hover:text-rose-900 font-extrabold text-sm ml-2 cursor-pointer">✕</button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {orderedCustomizerElements.map((item) => {
                if (item.kind === 'slot') {
                  const slot = item.data;
                  const vis = resolveVisibility(slot.visibility);
                  const displayLabel = vis.userLabel || slot.label;
                  const isEditable = vis.userEditable;
                  const isRequired = slot.required || vis.required;
                  const isMissing = missingSlotIds.has(slot.id);
                  const uploadedUrl = photoValues[slot.id];
                  const thumbUrl = uploadedUrl || slot.defaultPhotoUrl || '';

                  return (
                    <div
                      key={slot.id}
                      className={`p-2.5 bg-white rounded-xl border ${
                        isMissing
                          ? 'border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/20'
                          : uploadedUrl
                          ? 'border-emerald-300 bg-emerald-50/20'
                          : 'border-purple-100'
                      } flex items-center justify-between gap-2.5 shadow-2xs transition-all sm:col-span-1`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {thumbUrl ? (
                          <div className={`relative w-11 h-11 rounded-lg overflow-hidden shrink-0 border ${uploadedUrl ? 'border-emerald-400 ring-1 ring-emerald-200' : 'border-purple-200'} bg-slate-100`}>
                            <img
                              src={thumbUrl}
                              alt={displayLabel}
                              className="w-full h-full object-cover"
                            />
                            {uploadedUrl && (
                              <span
                                title="Your uploaded photo"
                                className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs text-[8px] font-bold"
                              >
                                ✓
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="w-11 h-11 rounded-lg shrink-0 border border-dashed border-purple-200 bg-purple-50/60 flex items-center justify-center text-purple-300">
                            <ImageIcon className="w-4 h-4" />
                          </div>
                        )}

                        <div className="space-y-0.5 min-w-0">
                          <span className="text-xs font-bold text-gray-900 block truncate">
                            {displayLabel}
                            {isRequired && <span className="text-rose-500 font-extrabold ml-0.5">*</span>}
                          </span>
                          {uploadedUrl ? (
                            <span className="text-[10px] font-bold text-emerald-600 block">
                              Uploaded
                            </span>
                          ) : slot.defaultPhotoUrl ? (
                            <span className="text-[10px] font-medium text-slate-400 block">
                              Sample photo
                            </span>
                          ) : (
                            <span className="text-[10px] font-medium text-slate-400 block">
                              No photo yet
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isEditable ? (
                          <button
                            type="button"
                            onClick={() => handleOpenCropModal(slot.id)}
                            className="px-3 py-1.5 bg-[#F82BA9] hover:bg-[#D61B90] text-white text-[11px] font-extrabold rounded-xl shadow-xs transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <ImageIcon className="w-3.5 h-3.5" /> {thumbUrl ? 'Change' : 'Upload'}
                          </button>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-1 rounded-lg">
                            Fixed
                          </span>
                        )}
                      </div>
                    </div>
                  );
                }

                // item.kind === 'zone'
                const zone = item.data;
                const vis = resolveVisibility(zone.visibility);
                const displayLabel = vis.userLabel || zone.label;
                const isEditable = vis.userEditable;
                const isRequired = zone.required || vis.required;
                const isMissing = missingZoneIds.has(zone.id);

                const labelLower = (zone.label || '').toLowerCase();
                const idLower = (zone.id || '').toLowerCase();
                
                const isArabicDate = labelLower.includes('arabic') || labelLower.includes('islamic') || idLower.includes('arabic') || idLower.includes('islamic');
                const isDateField = !isArabicDate && (zone.isCalendar || zone.type === 'calendar' || zone.type === 'date' || labelLower.includes('date') || labelLower.includes('dob') || idLower.includes('date'));
                const isTimeField = zone.type === 'time' || labelLower.includes('time') || idLower.includes('time');
                const isMessageField = zone.type === 'message' || zone.isAIMessage === true;
                const isSelectField = zone.type === 'select' || (Array.isArray(zone.selectOptions) && zone.selectOptions.length > 0);

                const handleTextChange = (val: string) => {
                  if (!isEditable) return;
                  setTextValue(zone.id, val);
                  if (missingZoneIds.has(zone.id)) {
                    setMissingZoneIds((prev) => {
                      const next = new Set(prev);
                      next.delete(zone.id);
                      return next;
                    });
                  }
                };

                if (isSelectField) {
                  return (
                    <div key={zone.id} className="space-y-1 sm:col-span-1">
                      <label className="text-xs font-bold text-gray-800 block">
                        {displayLabel} {isRequired && <span className="text-rose-500 font-extrabold">*</span>} :
                      </label>
                      <select
                        disabled={!isEditable}
                        value={textValues[zone.id] !== undefined ? textValues[zone.id] : (zone.defaultValue || zone.selectOptions?.[0] || '')}
                        onChange={(e) => handleTextChange(e.target.value)}
                        className={`w-full px-3 py-2 text-xs bg-white border ${
                          isMissing ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-gray-300'
                        } rounded-xl focus:outline-hidden focus:border-[#F82BA9] font-medium disabled:bg-slate-100 cursor-pointer`}
                      >
                        {(zone.selectOptions || []).map((opt: string) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                }

                if (isDateField) {
                  return (
                    <div key={zone.id} className={`sm:col-span-2 ${!isEditable ? 'pointer-events-none opacity-80' : ''} ${isMissing ? 'p-1 rounded-xl bg-rose-50 border border-rose-400' : ''}`}>
                      <DatePickerControl
                        label={`${displayLabel}${isRequired ? ' *' : ''}`}
                        value={textValues[zone.id] !== undefined ? textValues[zone.id] : (zone.defaultValue || '')}
                        onChange={handleTextChange}
                      />
                    </div>
                  );
                }

                if (isTimeField) {
                  return (
                    <div key={zone.id} className={`sm:col-span-2 ${!isEditable ? 'pointer-events-none opacity-80' : ''} ${isMissing ? 'p-1 rounded-xl bg-rose-50 border border-rose-400' : ''}`}>
                      <TimePickerControl
                        label={`${displayLabel}${isRequired ? ' *' : ''}`}
                        value={textValues[zone.id] !== undefined ? textValues[zone.id] : (zone.defaultValue || '')}
                        onChange={handleTextChange}
                      />
                    </div>
                  );
                }

                if (isMessageField) {
                  const hasBeenGenerated = generatedZones[zone.id];
                  return (
                    <div key={zone.id} className="space-y-1.5 sm:col-span-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-gray-800">
                          {displayLabel} {isRequired && <span className="text-rose-500 font-extrabold">*</span>} :
                        </label>
                        {isEditable && (
                          <button
                            type="button"
                            onClick={() => {
                              const newMsg = getRandomBirthdayMessage(textValues[zone.id] || zone.defaultValue);
                              handleTextChange(newMsg);
                              setGeneratedZones((prev) => ({ ...prev, [zone.id]: true }));
                            }}
                            className="text-[11px] font-extrabold text-[#F82BA9] hover:text-pink-700 bg-[#FEEDF7] hover:bg-[#FEEDF7] px-3 py-1 rounded-xl border border-[#F3B4DA] transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                            title="Click to generate or regenerate custom message"
                          >
                            {hasBeenGenerated ? '🔄 Regenerate' : '✨ Generate'}
                          </button>
                        )}
                      </div>
                      <textarea
                        rows={2}
                        disabled={!isEditable}
                        value={textValues[zone.id] || ''}
                        onChange={(e) => handleTextChange(e.target.value)}
                        className={`w-full px-3 py-2 text-xs bg-white border ${
                          isMissing ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-gray-300'
                        } rounded-xl focus:outline-hidden focus:border-[#F82BA9] font-medium disabled:bg-slate-100`}
                        placeholder={isEditable ? (zone.defaultValue ? `e.g. ${zone.defaultValue}` : `Type ${displayLabel}...`) : zone.defaultValue}
                      />
                    </div>
                  );
                }

                const samplePlaceholder = zone.defaultValue ? `e.g. ${zone.defaultValue}` : `Enter ${displayLabel}...`;

                return (
                  <div key={zone.id} className="space-y-1 sm:col-span-1">
                    <label className="text-xs font-bold text-gray-800 block">
                      {displayLabel} {isRequired && <span className="text-rose-500 font-extrabold">*</span>} :
                    </label>
                    <input
                      type="text"
                      disabled={!isEditable}
                      value={textValues[zone.id] || ''}
                      onChange={(e) => handleTextChange(e.target.value)}
                      className={`w-full px-3 py-2 text-xs bg-white border ${
                        isMissing ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-gray-300'
                      } rounded-xl focus:outline-hidden focus:border-[#F82BA9] font-medium disabled:bg-slate-100`}
                      placeholder={isEditable ? samplePlaceholder : zone.defaultValue}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* E-Commerce Trust Badges (LovecraftbySE Style) */}
        <div className="grid grid-cols-2 gap-3 py-2 text-[11px] text-gray-700 font-bold border-y border-gray-100">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Free Delivery Pan India</span>
          </div>
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-blue-600 shrink-0" />
            <span>Cash on Delivery Available</span>
          </div>
          <div className="flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-purple-600 shrink-0" />
            <span>Express 3-5 Days Courier</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#F82BA9] shrink-0" />
            <span>300 GSM Archival Quality</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3 pt-1">
          {template.product?.isSampleData && (
            <div className="p-3.5 bg-amber-50 border border-amber-300 text-amber-900 text-xs font-extrabold rounded-2xl flex items-center gap-2">
              <span>⚠️</span>
              <span>This is a <strong>Demo / Sample Product</strong> for preview purposes only and cannot be purchased.</span>
            </div>
          )}

          <button
            type="button"
            disabled={isExportingCanvas || Boolean(template.product?.isSampleData)}
            onClick={handleProceedWithExport}
            className={`w-full py-4 text-white font-extrabold text-sm rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2 ${
              template.product?.isSampleData
                ? 'bg-gray-400 cursor-not-allowed opacity-70'
                : 'bg-[#2F2478] hover:bg-[#2A1058] cursor-pointer'
            }`}
          >
            {isExportingCanvas ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Saving Customized Frame Image...
              </>
            ) : template.product?.isSampleData ? (
              <>
                Demo Product — Purchase Disabled
              </>
            ) : (
              <>
                Proceed to Checkout <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          {/* 👁️ Preview High-Res Customized Frame Button (Moved under Proceed to Checkout) */}
          <button
            type="button"
            onClick={handleOpenPreviewModal}
            className="w-full py-3.5 bg-[#F82BA9]/10 hover:bg-[#F82BA9]/20 text-[#F82BA9] font-extrabold text-xs rounded-2xl border border-[#F82BA9]/30 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
          >
            <Eye className="w-4 h-4" /> 👁️ Preview High-Res Customized Frame
          </button>

          {/* Live Customers Viewing Counter Ticker (LovecraftbySE Urgency Ticker) */}
          <div className="flex items-center justify-center gap-2 py-2.5 px-4 bg-orange-50/80 border border-orange-200 rounded-2xl text-xs font-extrabold text-orange-900 shadow-2xs">
            <span className="text-base animate-pulse">👁️</span>
            <span>
              <strong className="text-orange-600 font-black text-sm">{liveViewers}</strong> customers are viewing this product
            </span>
          </div>

          {/* Delivery Pincode Checker & Cash on Delivery Available Section */}
          <DeliveryPincodeChecker className="pt-2" />
        </div>

      </div>

      {/* Crop Modal Popup locked to slot aspect ratio & shape */}
      <PhotoCropModal
        isOpen={cropModalOpen}
        imageSrc={tempUploadedImage}
        aspectRatio={activeSlotForCrop?.width && activeSlotForCrop?.height ? activeSlotForCrop.width / activeSlotForCrop.height : 1}
        shape={activeSlotForCrop?.shape || 'rectangle'}
        shapeId={activeSlotForCrop?.shapeId}
        borderWidth={activeSlotForCrop?.borderWidth}
        borderColor={activeSlotForCrop?.borderColor}
        borderRadius={activeSlotForCrop?.borderRadius}
        onCropAndSubmit={handleCropAndSubmit}
        onCancel={() => {
          setCropModalOpen(false);
          setTempUploadedImage(null);
          setActiveSlotForCrop(null);
        }}
      />

      {/* High-Res Customized Frame Preview Modal Popup (Copyright & Print Protected) */}
      {isPreviewModalOpen && (
        <div
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
          className="a1-protected-preview fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs font-jost animate-fadeIn select-none"
        >
          <div className="relative bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl flex flex-col items-center space-y-4">
            
            <div className="flex items-center justify-between w-full border-b border-gray-200 pb-3">
              <h3 className="font-bold text-base text-[#160E4B] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#F82BA9]" /> High-Res Customized Frame Preview
              </h3>
              <button
                type="button"
                onClick={() => setIsPreviewModalOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-900 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {copyWarning && (
              <div className="w-full px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold text-center">
                Saving, printing, and capturing this preview is disabled for copyright protection.
              </div>
            )}

            {/* High-Res Canvas Container */}
            <div 
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              className="a1-protected-preview relative w-full max-w-[360px] rounded-xs border-8 border-black shadow-2xl bg-white overflow-hidden select-none font-serif flex items-center justify-center"
              style={{
                aspectRatio: `${liveCanvasAspect}`,
                containerType: 'inline-size',
              }}
            >
              {isLoadingPreview ? (
                <div className="flex flex-col items-center justify-center p-8 space-y-3">
                  <Loader2 className="w-8 h-8 text-[#F82BA9] animate-spin" />
                  <p className="text-xs font-bold text-gray-700">Compiling 300 DPI High-Res Preview...</p>
                </div>
              ) : (
                <img
                  src={compiledPreviewUrl || baseImg}
                  alt={template.title}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  onDragStart={(e) => e.preventDefault()}
                  className={`w-full h-full object-cover pointer-events-none select-none transition-all duration-150 ${
                    previewShielded ? 'blur-2xl scale-105' : ''
                  }`}
                />
              )}

              {/* Repeating diagonal watermark overlay so screenshots cannot be reused as clean prints */}
              {!isLoadingPreview && (
                <div className="absolute inset-0 pointer-events-none z-20 flex flex-col justify-around overflow-hidden opacity-25 select-none">
                  {Array.from({ length: 5 }).map((_, rowIdx) => (
                    <div
                      key={rowIdx}
                      className="flex items-center justify-around whitespace-nowrap -rotate-24 text-[#F82BA9] font-extrabold text-xs sm:text-sm tracking-[0.2em] uppercase"
                    >
                      <span>{watermarkSettings.text || 'A1 PRINT PREVIEW'}</span>
                      <span>A1 PRINT PREVIEW</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Focus-loss privacy shield (deters Snipping Tool capture when tab loses focus) */}
              {previewShielded && (
                <div className="absolute inset-0 z-30 bg-[#160E4B]/80 backdrop-blur-md flex items-center justify-center p-4 text-center">
                  <p className="text-white text-xs font-bold">
                    Preview hidden while window is inactive
                  </p>
                </div>
              )}
            </div>

            <p className="text-[11px] text-gray-500 text-center">
              Protected preview — place your order to receive the clean 300 DPI print file.
            </p>

          </div>
        </div>
      )}

      {/* Hidden Native File Input Element (Guarantees 100% Cross-Browser & Mobile Compatibility!) */}
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

    </div>
  );
};
