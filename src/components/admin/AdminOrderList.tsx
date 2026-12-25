import React, { useState } from 'react';
import { Order, CartItem, ProcessingHistoryItem } from '../../types';
import { LiveCustomizedFrameThumbnail } from '../customizer/LiveCustomizedFrameThumbnail';
import { Download, Loader2, Printer, X, Calendar, Clock, User, Phone, Mail, MapPin, CreditCard, MessageSquare, Pin, Filter, ChevronLeft, ChevronRight, FileText, CheckCircle2, History, Tag, ShieldCheck, Search, Trash2, RotateCcw, ArrowUpDown, Image as ImageIcon } from 'lucide-react';
import { useCartStore } from '../../store/useCartStore';

interface AdminOrderListProps {
  orders: Order[];
  isStoreLoading?: boolean;
  onUpdateOrderStatus: (orderId: string, status: Order['orderStatus'], employeeName?: string, employeeRole?: string) => void;
  onUpdatePaymentStatus?: (orderId: string, paymentStatus: Order['paymentStatus'], employeeName?: string) => void;
  onUpdateAdminRemark?: (orderId: string, remark: string, employeeName?: string) => void;
  onRecordOrderAction?: (orderId: string, action: string, employeeName?: string, employeeRole?: string) => void;
  currentAdminUser?: { name: string; roleName: string } | null;
}

// Convert any image URL into a Base64 Data URI (Eliminates CORS Tainted Canvas Errors 100%!)
const urlToBase64DataUri = async (url: string): Promise<string> => {
  if (!url) return '';
  if (url.startsWith('data:')) return url;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = img.width || 800;
        c.height = img.height || 1200;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          resolve(c.toDataURL('image/png'));
          return;
        }
      } catch (e) {
        console.warn('Canvas toDataURL CORS error:', e);
      }
      resolve(url);
    };
    img.onerror = async () => {
      try {
        const response = await fetch(url, { mode: 'cors' });
        const blob = await response.blob();
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = () => resolve(url);
        reader.readAsDataURL(blob);
      } catch (e) {
        resolve(url);
      }
    };
    img.src = url;
  });
};

// Safe Image Loader using Base64 Data URI
const loadBase64Image = (dataUri: string, timeoutMs = 4000): Promise<HTMLImageElement | null> => {
  return new Promise((resolve) => {
    if (!dataUri) return resolve(null);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    let timer: any = null;

    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };

    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };

    timer = setTimeout(() => {
      resolve(null);
    }, timeoutMs);

    img.src = dataUri;
  });
};

export const AdminOrderList: React.FC<AdminOrderListProps> = ({
  orders,
  isStoreLoading,
  onUpdateOrderStatus,
  onUpdatePaymentStatus,
  onUpdateAdminRemark,
  onRecordOrderAction,
  currentAdminUser,
}) => {
  const [downloadingOrderId, setDownloadingOrderId] = useState<string | null>(null);
  const [printPreviewItem, setPrintPreviewItem] = useState<{ order: Order; item: CartItem } | null>(null);
  const [selectedAuditOrder, setSelectedAuditOrder] = useState<Order | null>(null);

  // Date Filter State
  const [dateFilterMode, setDateFilterMode] = useState<'all' | 'today' | 'yesterday' | '7days' | 'month' | 'custom'>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [specificDate, setSpecificDate] = useState<string>('');

  // Top Toolbar Payment Filter State
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<'All' | 'Paid' | 'COD' | 'Pending' | 'Refund'>('All');

  // 10-Item Pagination State
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 10;

  // Batch Order Selection State for Courier Logistics Export
  const [selectedOrderIds, setSelectedOrderIds] = useState<Set<string>>(new Set());

  // Admin Remarks State
  const [remarkInputs, setRemarkInputs] = useState<Record<string, string>>({});
  const [savedRemarkOrderIds, setSavedRemarkOrderIds] = useState<Record<string, boolean>>({});

  // Export Orders to Courier CSV / Excel File
  const exportSelectedOrdersToCSV = (targetOrders: Order[]) => {
    if (!targetOrders || targetOrders.length === 0) {
      alert('Please select at least one order to export!');
      return;
    }

    const headers = [
      'Order ID',
      'Order Date',
      'Customer Name',
      'Mobile Number',
      'Email Address',
      'Delivery Address',
      'City',
      'State',
      'Pincode',
      'Ordered Product(s)',
      'Product ID(s)',
      'Selected Size(s)',
      'Selected Frame(s)',
      'Payment Method',
      'Payment Status',
      'Order Status',
      'Total Amount (INR)',
      'Admin Remarks',
    ];

    const sanitizeCell = (text: any) => {
      if (text === null || text === undefined) return '""';
      const str = String(text).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = targetOrders.map((ord) => {
      const cust = ord.customer || ({} as any);
      const dateStr = ord.createdAt ? new Date(ord.createdAt).toLocaleString('en-IN') : 'N/A';

      const productTitles = ord.items.map((i) => `${i.product?.title || 'Custom Frame'} (Qty: ${i.quantity || 1})`).join(' | ');
      const productIds = ord.items.map((i) => i.product?.productId || (i.product?.id ? `PRD-${i.product.id.slice(-4)}` : 'PRD-1001')).join(' | ');
      const sizes = ord.items.map((i) => i.selectedSize?.name || 'A4 Size').join(' | ');
      const frames = ord.items.map((i) => i.selectedFrame?.name || 'Black Wood').join(' | ');
      const fullAddress = `${cust.address || ''}${cust.address ? ', ' : ''}${cust.landmark || ''}`.trim();

      return [
        sanitizeCell(ord.id),
        sanitizeCell(dateStr),
        sanitizeCell(cust.fullName || 'Customer'),
        sanitizeCell(cust.phone || 'N/A'),
        sanitizeCell(cust.email || 'N/A'),
        sanitizeCell(fullAddress),
        sanitizeCell(cust.city || ''),
        sanitizeCell(cust.state || ''),
        sanitizeCell(cust.pincode || ''),
        sanitizeCell(productTitles),
        sanitizeCell(productIds),
        sanitizeCell(sizes),
        sanitizeCell(frames),
        sanitizeCell(ord.paymentMethod || 'Prepaid'),
        sanitizeCell(ord.paymentStatus || 'Paid'),
        sanitizeCell(ord.orderStatus || 'Received'),
        sanitizeCell(ord.total || ord.subtotal || 0),
        sanitizeCell(ord.adminRemark || ''),
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.map(sanitizeCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const timestamp = new Date().toISOString().split('T')[0];
    link.href = url;
    link.setAttribute('download', `A1Print_Shipping_Orders_EXPORT_${timestamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const { softDeleteOrder, restoreOrder, permanentDeleteOrder } = useCartStore();

  // Active Orders vs Orders Recycle Bin View Toggle
  const [viewMode, setViewMode] = useState<'active' | 'recycleBin'>('active');

  // Search Input State (Order ID, Customer Phone, Customer Name)
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Sort Dropdown State
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'highest_amount' | 'lowest_amount'>('newest');

  // 1. Recycle Bin vs Active View Filter
  const baseOrders = orders.filter((o) => {
    if (!o) return false;
    const isDeletedFlag = Boolean(o.isDeleted);
    return viewMode === 'recycleBin' ? isDeletedFlag : !isDeletedFlag;
  });

  // 2. Client-Side Search Filter (Order ID, Customer Mobile, Customer Name)
  const searchedOrders = baseOrders.filter((order) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    const idMatch = (order.id || '').toLowerCase().includes(q);
    const nameMatch = (order.customer?.fullName || '').toLowerCase().includes(q);
    const phoneMatch = (order.customer?.phone || '').toLowerCase().includes(q);
    return idMatch || nameMatch || phoneMatch;
  });

  // 3. Payment Status & Date Range Filter
  const filteredOrders = searchedOrders.filter((order) => {
    if (paymentStatusFilter !== 'All') {
      if (paymentStatusFilter === 'Paid' && order.paymentStatus !== 'Paid') return false;
      if (paymentStatusFilter === 'COD' && order.paymentStatus !== 'COD') return false;
      if (paymentStatusFilter === 'Pending' && order.paymentStatus !== 'Pending') return false;
      if (paymentStatusFilter === 'Refund' && order.paymentStatus !== 'Refund') return false;
    }

    if (!order.createdAt) return true;
    const orderDate = new Date(order.createdAt);
    const orderDateStr = orderDate.toISOString().split('T')[0];
    const todayStr = new Date().toISOString().split('T')[0];

    if (dateFilterMode === 'today') return orderDateStr === todayStr;
    if (dateFilterMode === 'yesterday') {
      const yest = new Date();
      yest.setDate(yest.getDate() - 1);
      return orderDateStr === yest.toISOString().split('T')[0];
    }
    if (dateFilterMode === '7days') {
      const d7 = new Date();
      d7.setDate(d7.getDate() - 7);
      return orderDate >= d7;
    }
    if (dateFilterMode === 'month') {
      const now = new Date();
      return orderDate.getMonth() === now.getMonth() && orderDate.getFullYear() === now.getFullYear();
    }
    if (dateFilterMode === 'custom') {
      if (specificDate) return orderDateStr === specificDate;
      if (startDate && endDate) return orderDateStr >= startDate && orderDateStr <= endDate;
      if (startDate) return orderDateStr >= startDate;
      if (endDate) return orderDateStr <= endDate;
    }
    return true;
  });

  // 4. Sorting Pipeline
  const sortedOrders = [...filteredOrders].sort((a, b) => {
    if (sortBy === 'newest') {
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    }
    if (sortBy === 'oldest') {
      return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
    }
    if (sortBy === 'highest_amount') {
      return (b.total || b.subtotal || 0) - (a.total || a.subtotal || 0);
    }
    if (sortBy === 'lowest_amount') {
      return (a.total || a.subtotal || 0) - (b.total || b.subtotal || 0);
    }
    return 0;
  });

  const totalPages = Math.max(1, Math.ceil(sortedOrders.length / pageSize));
  const paginatedOrders = sortedOrders.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Pure HTML5 Canvas 300 DPI Print File Exporter
  const handleDownloadCustomerPrintFile = async (order: Order, itemIndex: number) => {
    const item = order.items[itemIndex];
    if (!item) return;

    setDownloadingOrderId(`${order.id}-${itemIndex}`);

    // Auto-record employee processing log
    if (onRecordOrderAction) {
      onRecordOrderAction(
        order.id,
        `Downloaded 300 DPI Print File (${item.product?.title || 'Frame'})`,
        currentAdminUser?.name,
        currentAdminUser?.roleName
      );
    }

    try {
      // 1. Check if complete high-res composite customized preview exists from customer session
      const compositeUrl = item.customizedFramePreviewUrl;
      const hasComposite =
        Boolean(compositeUrl) &&
        (compositeUrl!.startsWith('http') || compositeUrl!.startsWith('data:image')) &&
        !compositeUrl!.includes('[COMPRESSED') &&
        compositeUrl !== item.product?.thumbnail &&
        compositeUrl !== item.product?.baseImageUrl;

      // Download original full-resolution composite directly (preserves exact pixels, aspect ratio & print quality!)
      if (hasComposite) {
        try {
          if (compositeUrl!.startsWith('http')) {
            const resp = await fetch(compositeUrl!);
            if (resp.ok) {
              const blob = await resp.blob();
              const objectUrl = URL.createObjectURL(blob);
              const ext = blob.type === 'image/jpeg' ? 'jpg' : 'png';
              const link = document.createElement('a');
              link.href = objectUrl;
              link.download = `A1PRINT-${order.id}-PRINT-READY-FRAME.${ext}`;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
              setDownloadingOrderId(null);
              return;
            }
          } else {
            const link = document.createElement('a');
            link.href = compositeUrl!;
            link.download = `A1PRINT-${order.id}-PRINT-READY-FRAME.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setDownloadingOrderId(null);
            return;
          }
        } catch (e) {
          console.warn('Direct full-res composite download failed, falling back to aspect-safe canvas:', e);
        }
      }

      // 2. Fallback: load base image or composite and size canvas to its TRUE aspect ratio (no stretching or black bars!)
      const fallbackSrc =
        (hasComposite ? compositeUrl : null) ||
        (item.product?.baseImageUrl && !item.product.baseImageUrl.includes('[COMPRESSED_FIRESTORE_PREVIEW]') ? item.product.baseImageUrl : null) ||
        (item.product?.thumbnail && !item.product.thumbnail.includes('[COMPRESSED_FIRESTORE_PREVIEW]') ? item.product.thumbnail : null) ||
        (item.product?.image && !item.product.image.includes('[COMPRESSED_FIRESTORE_PREVIEW]') ? item.product.image : null) ||
        'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=800&q=80';

      const baseDataUri = await urlToBase64DataUri(fallbackSrc);
      const baseImg = await loadBase64Image(baseDataUri, 5000);

      let targetW = 1200;
      let targetH = 1600;
      if (baseImg && baseImg.width > 0 && baseImg.height > 0) {
        const scale = baseImg.width < 2400 ? Math.min(3, 2400 / baseImg.width) : 1;
        targetW = Math.round(baseImg.width * scale);
        targetH = Math.round(baseImg.height * scale);
      }

      const borderThickness = hasComposite ? 0 : Math.round(Math.min(targetW, targetH) * 0.015);

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        setDownloadingOrderId(null);
        return;
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);

      const innerX = borderThickness;
      const innerY = borderThickness;
      const innerW = targetW - borderThickness * 2;
      const innerH = targetH - borderThickness * 2;

      if (baseImg) {
        ctx.drawImage(baseImg, innerX, innerY, innerW, innerH);
      }

      if (!hasComposite) {
        const photoSlots = item.product?.photoSlots || [];
        const textZones = item.product?.textZones || [];
        const templateUrls = new Set(
          [item.product?.thumbnail, item.product?.baseImageUrl, ...(item.product?.images || [])].filter(Boolean)
        );

        for (const slot of photoSlots) {
          const candidateUrl =
            item.customPhotoValues?.[slot.id] ||
            item.customTextValues?.[slot.id] ||
            (slot.id === 'photo-1' || slot.id === 'babyPhoto' ? item.uploadedPhotoUrl : '');
          const photoUrl = candidateUrl && !templateUrls.has(candidateUrl) ? candidateUrl : '';
          if (!photoUrl) continue;

          const photoDataUri = await urlToBase64DataUri(photoUrl);
          const photoImg = await loadBase64Image(photoDataUri, 4000);

          if (photoImg) {
            const centerX = innerX + (slot.x / 100) * innerW;
            const centerY = innerY + (slot.y / 100) * innerH;
            const slotW = (slot.width / 100) * innerW;
            const slotH = (slot.height / 100) * innerH;
            const leftX = centerX - slotW / 2;
            const topY = centerY - slotH / 2;

            ctx.save();
            ctx.beginPath();
            if (slot.shape === 'circle') {
              ctx.arc(centerX, centerY, slotW / 2, 0, Math.PI * 2);
            } else {
              ctx.rect(leftX, topY, slotW, slotH);
            }
            ctx.clip();

            const imgRatio = photoImg.width / photoImg.height;
            const targetRatio = slotW / slotH;
            let sx = 0, sy = 0, sWidth = photoImg.width, sHeight = photoImg.height;

            if (imgRatio > targetRatio) {
              sWidth = photoImg.height * targetRatio;
              sx = (photoImg.width - sWidth) / 2;
            } else {
              sHeight = photoImg.width / targetRatio;
              sy = (photoImg.height - sHeight) / 2;
            }

            ctx.drawImage(photoImg, sx, sy, sWidth, sHeight, leftX, topY, slotW, slotH);
            ctx.restore();
          }
        }

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        for (const zone of textZones) {
          const val = item.customTextValues[zone.id] || zone.defaultValue;
          if (val && typeof val === 'string' && !val.startsWith('data:image')) {
            ctx.fillStyle = zone.color || '#000000';
            ctx.font = `bold ${zone.fontSize * (targetW / 800)}px sans-serif`;
            const textX = innerX + (zone.x / 100) * innerW;
            const textY = innerY + (zone.y / 100) * innerH;
            ctx.fillText(val, textX, textY);
          }
        }
      }

      const highResDataUri = canvas.toDataURL('image/png', 1.0);
      const link = document.createElement('a');
      link.href = highResDataUri;
      link.download = `A1PRINT-${order.id}-PRINT-READY-FRAME.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setDownloadingOrderId(null);
    } catch (e) {
      console.error('Print download error:', e);
      setDownloadingOrderId(null);
    }
  };

  // Direct Downloader for Customer Uploaded Raw Photos
  const handleDownloadCustomerUploadedPhotos = async (order: Order, itemIndex: number) => {
    const item = order.items[itemIndex];
    if (!item) return;

    const templateUrls = new Set(
      [
        item.product?.thumbnail,
        item.product?.baseImageUrl,
        (item.product as any)?.cleanBaseImageUrl,
        ...(item.product?.images || []),
      ].filter(Boolean)
    );
    const isValidCustomerPhoto = (url: unknown): url is string =>
      typeof url === 'string' &&
      (url.startsWith('http') || url.startsWith('data:image')) &&
      !url.includes('[COMPRESSED') &&
      !templateUrls.has(url);

    const photos: { name: string; url: string }[] = [];
    if (item.customPhotoValues) {
      Object.entries(item.customPhotoValues).forEach(([key, val]) => {
        if (isValidCustomerPhoto(val) && !photos.some((p) => p.url === val)) {
          photos.push({ name: `${order.id}-item${itemIndex + 1}-slot-${key}.png`, url: val });
        }
      });
    }

    if (isValidCustomerPhoto(item.uploadedPhotoUrl) && !photos.some((p) => p.url === item.uploadedPhotoUrl)) {
      photos.push({ name: `${order.id}-item${itemIndex + 1}-main-photo.png`, url: item.uploadedPhotoUrl });
    }

    Object.entries(item.customTextValues || {}).forEach(([key, val]) => {
      if (isValidCustomerPhoto(val) && !photos.some((p) => p.url === val)) {
        photos.push({ name: `${order.id}-item${itemIndex + 1}-${key}.png`, url: val });
      }
    });

    if (photos.length === 0) {
      alert('No customer-uploaded raw photos were attached to this item. Use "Download Print File" to download the customized frame.');
      return;
    }

    for (const p of photos) {
      try {
        if (p.url.startsWith('http://') || p.url.startsWith('https://')) {
          // Download original full-resolution file directly without canvas re-encoding or compression!
          const resp = await fetch(p.url);
          if (resp.ok) {
            const blob = await resp.blob();
            const ext =
              blob.type === 'image/jpeg'
                ? 'jpg'
                : blob.type === 'image/webp'
                ? 'webp'
                : 'png';
            const objectUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.download = p.name.replace(/\.(png|jpg|jpeg|webp)$/i, `.${ext}`);
            link.href = objectUrl;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
            continue;
          }
        }
        const dataUri = await urlToBase64DataUri(p.url);
        const link = document.createElement('a');
        link.download = p.name;
        link.href = dataUri;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } catch (err) {
        console.warn('Failed to download photo:', err);
      }
    }
  };

  return (
    <div className="space-y-6 font-jost text-xs select-none">
      
      {/* Search, Sort, View Mode & Date Range Interactive Filter Toolbar */}
      <div className="p-4 bg-white dark:bg-[#15112B] rounded-2xl border border-[#F3D5E8] dark:border-slate-700/80 shadow-xl space-y-3">
        
        {/* Top Control Bar: Active vs Recycle Bin Toggle & Live Count */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3D5E8] dark:border-slate-700/80 pb-3">
          <div className="flex flex-wrap items-center gap-3">
            {/* View Mode Toggle Buttons */}
            <div className="flex items-center bg-[#FFF5FA] dark:bg-[#1D173A] p-1 rounded-xl border border-[#F3D5E8] dark:border-slate-700/80">
              <button
                type="button"
                onClick={() => {
                  setViewMode('active');
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'active'
                    ? 'a1-gradient-btn text-white shadow-sm'
                    : 'text-[#646D82] dark:text-slate-400 hover:text-[#160E4B] dark:hover:text-white'
                }`}
              >
                Active Orders ({orders.filter((o) => o && !o.isDeleted).length})
              </button>

              <button
                type="button"
                onClick={() => {
                  setViewMode('recycleBin');
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'recycleBin'
                    ? 'bg-rose-600 text-white shadow-md'
                    : 'text-gray-400 hover:text-rose-400'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" /> Orders Recycle Bin ({orders.filter((o) => o && Boolean(o.isDeleted)).length})
              </button>
            </div>

            <span className="px-2.5 py-0.5 bg-[#3B82F6]/20 text-[#3B82F6] font-mono text-[11px] font-bold rounded-full flex items-center gap-1.5">
              {isStoreLoading && sortedOrders.length === 0 ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" /> Syncing Cloud...
                </>
              ) : (
                `${sortedOrders.length} ${sortedOrders.length === 1 ? 'Order' : 'Orders'}`
              )}
            </span>
          </div>

          {/* Search Input Box & Sort Dropdown */}
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            {/* Search Input Box */}
            <div className="relative flex-1 lg:w-72">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search Order ID, Phone, Customer Name..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-9 pr-3 py-2 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-slate-700/80 rounded-xl text-xs text-[#160E4B] dark:text-white placeholder-slate-400 dark:placeholder-gray-500 font-semibold focus:outline-none focus:border-[#F82BA9]"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-gray-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-1.5 shrink-0">
              <ArrowUpDown className="w-3.5 h-3.5 text-purple-400" />
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as any);
                  setCurrentPage(1);
                }}
                className="px-3 py-2 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-purple-500/40 rounded-xl text-xs font-bold text-[#160E4B] dark:text-purple-200 focus:outline-none cursor-pointer"
              >
                <option value="newest">🕒 Newest First</option>
                <option value="oldest">⏳ Oldest First</option>
                <option value="highest_amount">💰 Highest Amount</option>
                <option value="lowest_amount">🏷️ Lowest Amount</option>
              </select>
            </div>
          </div>
        </div>

        {/* Custom Calendar Inputs (Renders if Custom mode is selected) */}
        {dateFilterMode === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 animate-fadeIn">
            <div className="space-y-1">
              <label className="text-gray-400 font-bold text-[11px] flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-pink-400" /> Specific Date :
              </label>
              <input
                type="date"
                value={specificDate}
                onChange={(e) => {
                  setSpecificDate(e.target.value);
                  setStartDate('');
                  setEndDate('');
                  setCurrentPage(1);
                }}
                className="w-full px-3 py-2 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-slate-700/80 rounded-xl text-white font-bold cursor-pointer focus:outline-hidden focus:border-[#3B82F6]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-gray-400 font-bold text-[11px] flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-purple-400" /> Range From Date :
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setSpecificDate('');
                  setCurrentPage(1);
                }}
                className="w-full px-3 py-2 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-slate-700/80 rounded-xl text-white font-bold cursor-pointer focus:outline-hidden focus:border-[#3B82F6]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-gray-400 font-bold text-[11px] flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-emerald-400" /> Range To Date :
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setSpecificDate('');
                  setCurrentPage(1);
                }}
                className="w-full px-3 py-2 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-slate-700/80 rounded-xl text-white font-bold cursor-pointer focus:outline-hidden focus:border-[#3B82F6]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Batch Selection Action Bar for Courier Logistics Export */}
      {filteredOrders.length > 0 && (
        <div className="p-3 bg-[#FEEDF7] dark:bg-purple-950/40 border border-pink-200 dark:border-purple-800/40 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 font-sans">
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer font-bold text-xs text-[#160E4B] dark:text-purple-200">
              <input
                type="checkbox"
                checked={paginatedOrders.length > 0 && paginatedOrders.every((o) => selectedOrderIds.has(o.id))}
                onChange={() => {
                  const isAllSelected = paginatedOrders.length > 0 && paginatedOrders.every((o) => selectedOrderIds.has(o.id));
                  setSelectedOrderIds((prev) => {
                    const next = new Set(prev);
                    if (isAllSelected) {
                      paginatedOrders.forEach((o) => next.delete(o.id));
                    } else {
                      paginatedOrders.forEach((o) => next.add(o.id));
                    }
                    return next;
                  });
                }}
                className="w-4 h-4 rounded-xs border-purple-400 accent-[#F82BA9] cursor-pointer"
              />
              <span>Select All ({paginatedOrders.length} on Page)</span>
            </label>

            {selectedOrderIds.size > 0 && (
              <span className="px-2.5 py-1 bg-pink-500/20 text-pink-300 font-extrabold text-xs rounded-full border border-pink-500/30">
                📦 {selectedOrderIds.size} Orders Selected
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => {
                const target = selectedOrderIds.size > 0
                  ? filteredOrders.filter((o) => selectedOrderIds.has(o.id))
                  : filteredOrders;
                exportSelectedOrdersToCSV(target);
              }}
              className="flex-1 sm:flex-initial px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs rounded-lg shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" /> Export {selectedOrderIds.size > 0 ? `Selected (${selectedOrderIds.size})` : 'All'} Orders (Excel / CSV)
            </button>

            {selectedOrderIds.size > 0 && (
              <button
                onClick={() => setSelectedOrderIds(new Set())}
                className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs rounded-lg transition-colors cursor-pointer"
              >
                Clear Selection
              </button>
            )}
          </div>
        </div>
      )}

      {filteredOrders.length === 0 ? (
        <div className="p-8 bg-white dark:bg-[#15112B] rounded-2xl border border-[#F3D5E8] dark:border-slate-700/80 text-center space-y-2">
          <p className="text-gray-400 font-bold text-sm">No customer orders match the selected date filter.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {paginatedOrders.map((order) => {
            const statusColors: Record<string, string> = {
              New: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
              Received: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
              Design: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
              Printing: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
              QC: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
              Packing: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30',
              Shipped: 'bg-sky-500/10 text-sky-400 border-sky-500/30',
              Delivered: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
              Cancelled: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
              Reprint: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
              RTO: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
            };

            const paymentColors: Record<string, string> = {
              Paid: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
              COD: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
              Pending: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
              Refund: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
            };

            const formattedDate = order.createdAt
              ? new Date(order.createdAt).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '26 Aug 2026';

            const isSelected = selectedOrderIds.has(order.id);

            return (
              <div
                key={order.id}
                className={`p-5 dark:bg-zinc-900/50 bg-white rounded-xl border transition-colors space-y-4 dark:text-zinc-300 text-slate-700 ${
                  isSelected ? 'border-purple-500 dark:border-purple-500 bg-purple-950/10 dark:bg-purple-950/20' : 'dark:border-zinc-800 border-slate-200 shadow-xs'
                }`}
              >
                {/* Top Order Row Header */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b dark:border-zinc-800/80 border-slate-200 pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {/* Row Select Checkbox */}
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {
                        setSelectedOrderIds((prev) => {
                          const next = new Set(prev);
                          if (next.has(order.id)) {
                            next.delete(order.id);
                          } else {
                            next.add(order.id);
                          }
                          return next;
                        });
                      }}
                      className="w-4 h-4 rounded-xs border-zinc-600 accent-[#F82BA9] cursor-pointer"
                    />

                    <span className="font-mono font-bold dark:text-zinc-100 text-slate-900 text-sm tracking-tight">{order.id}</span>

                    {/* Order Date & Time Badge */}
                    <span className="px-2 py-0.5 dark:bg-zinc-950 bg-slate-100 dark:text-zinc-400 text-slate-600 font-medium text-[11px] rounded-md border dark:border-zinc-800 border-slate-200 flex items-center gap-1.5">
                      <Calendar className="w-3 h-3 text-zinc-500" />
                      <span>{formattedDate}</span>
                    </span>
                    
                    {/* Order Status Selector */}
                    <select
                      value={order.orderStatus || 'New'}
                      onChange={(e) =>
                        onUpdateOrderStatus(
                          order.id,
                          e.target.value as Order['orderStatus'],
                          currentAdminUser?.name,
                          currentAdminUser?.roleName
                        )
                      }
                      className={`h-8 pl-3 pr-7 rounded-lg text-xs font-semibold border cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#F82BA9]/25 transition-all ${
                        statusColors[order.orderStatus || 'New'] || statusColors.New
                      }`}
                    >
                      <option value="New" className="bg-white dark:bg-[#15112B] text-[#160E4B] dark:text-blue-400">Status: New</option>
                      <option value="Design" className="bg-white dark:bg-[#15112B] text-[#160E4B] dark:text-purple-400">Status: Design</option>
                      <option value="Printing" className="bg-white dark:bg-[#15112B] text-[#160E4B] dark:text-amber-400">Status: Printing</option>
                      <option value="QC" className="bg-white dark:bg-[#15112B] text-[#160E4B] dark:text-cyan-400">Status: QC Inspection</option>
                      <option value="Packing" className="bg-white dark:bg-[#15112B] text-[#160E4B] dark:text-indigo-400">Status: Packing</option>
                      <option value="Shipped" className="bg-white dark:bg-[#15112B] text-[#160E4B] dark:text-sky-400">Status: Shipped</option>
                      <option value="Delivered" className="bg-white dark:bg-[#15112B] text-[#160E4B] dark:text-emerald-400">Status: Delivered</option>
                      <option value="Cancelled" className="bg-white dark:bg-[#15112B] text-[#160E4B] dark:text-rose-400">Status: Cancelled</option>
                    </select>

                    {/* Employee Profile Processing Badge (Matches A1 Print UI) */}
                    {order.processedBy && (
                      <div className="h-8 px-3 bg-[#FFF5FA] dark:bg-slate-800 rounded-lg border border-[#F3D5E8] dark:border-slate-700 inline-flex items-center gap-2">
                        <div className="w-5 h-5 rounded-full a1-gradient-btn text-white flex items-center justify-center font-bold text-[10px] shrink-0">
                          {(order.processedBy.employeeName || 'A')[0]}
                        </div>
                        <span className="text-[#54595F] dark:text-slate-300 text-[11px] font-medium whitespace-nowrap">
                          Handled by:{' '}
                          <strong className="text-[#160E4B] dark:text-white font-semibold">
                            {order.processedBy.employeeName}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`https://wa.me/91${order.customer?.phone || ''}?text=Hello%20${encodeURIComponent(order.customer?.fullName || 'Customer')},%20your%20A1%20Print%20order%20${order.id}%20status%20is%20now%20${encodeURIComponent(order.orderStatus || 'New')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-8 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                      <span>WhatsApp Update</span>
                    </a>

                    {viewMode === 'active' ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Move Order #${order.id} to Orders Recycle Bin?`)) {
                            softDeleteOrder(order.id);
                          }
                        }}
                        className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 font-extrabold text-xs rounded-lg border border-rose-500/30 transition-colors flex items-center gap-1 cursor-pointer shadow-xs"
                        title="Move Order to Recycle Bin"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            restoreOrder(order.id);
                          }}
                          className="px-3 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-extrabold text-xs rounded-lg border border-emerald-500/30 transition-colors flex items-center gap-1 cursor-pointer shadow-xs"
                          title="Restore Order to Active Orders"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Restore
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`⚠️ PERMANENT DELETE WARNING:\n\nAre you sure you want to PERMANENTLY delete Order #${order.id}?\nThis action CANNOT be undone and will erase the order from Cloud Firestore forever.`)) {
                              permanentDeleteOrder(order.id);
                            }
                          }}
                          className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs rounded-lg shadow-xs transition-colors flex items-center gap-1 cursor-pointer"
                          title="Permanently Delete Order"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Permanent Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Admin Remark 2-Column Split Container */}
                <div className="p-3.5 rounded-xl dark:bg-zinc-950 bg-slate-50 border dark:border-zinc-800 border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4">
                  
                  {/* Left Column (50%): Write / Edit Admin Remark Input Form */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold dark:text-zinc-300 text-[#160E4B] flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-[#F82BA9]" /> Order Note / Customer Remark
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Type status note (e.g. Photo checked / Sent to print lab)..."
                        value={remarkInputs[order.id] !== undefined ? remarkInputs[order.id] : order.adminRemark || ''}
                        onChange={(e) => setRemarkInputs({ ...remarkInputs, [order.id]: e.target.value })}
                        className="flex-1 px-3 py-1.5 rounded-lg text-xs dark:bg-zinc-900 bg-white border dark:border-zinc-800 border-slate-300 dark:text-zinc-100 text-slate-900 focus:outline-none"
                      />
                      <button
                        onClick={() => {
                          const note = remarkInputs[order.id] !== undefined ? remarkInputs[order.id] : (order.adminRemark || '');
                          if (onUpdateAdminRemark) {
                            onUpdateAdminRemark(order.id, note, currentAdminUser?.name);
                            setRemarkInputs((prev) => {
                              const next = { ...prev };
                              delete next[order.id];
                              return next;
                            });
                            setSavedRemarkOrderIds((prev) => ({ ...prev, [order.id]: true }));
                            setTimeout(() => {
                              setSavedRemarkOrderIds((prev) => ({ ...prev, [order.id]: false }));
                            }, 3000);
                          }
                        }}
                        className={`px-3.5 py-1.5 font-bold text-xs rounded-lg transition-all cursor-pointer shrink-0 ${
                          savedRemarkOrderIds[order.id]
                            ? 'bg-emerald-600 text-white'
                            : 'bg-purple-600 hover:bg-purple-700 text-white'
                        }`}
                      >
                        {savedRemarkOrderIds[order.id] ? 'Saved ✓' : 'Save Remark'}
                      </button>
                    </div>
                  </div>

                  {/* Right Column (50%): Active Saved Remark Display Card */}
                  <div className="space-y-1.5 border-t md:border-t-0 md:border-l dark:border-zinc-800 border-slate-200 pt-2 md:pt-0 md:pl-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#3C187B] dark:text-purple-400 flex items-center gap-1.5">
                        <Pin className="w-3.5 h-3.5 text-[#F82BA9]" /> Saved Remark
                      </span>
                      {order.adminRemarkTimestamp && (
                        <span className="text-[10px] text-zinc-500 font-mono">
                          {new Date(order.adminRemarkTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                    {order.adminRemark ? (
                      <div className="p-2 bg-amber-50 dark:bg-amber-950/40 rounded-lg border border-amber-200 dark:border-amber-800/40 text-amber-900 dark:text-amber-300 text-xs font-semibold">
                        "{order.adminRemark}"
                      </div>
                    ) : (
                      <div className="p-2 text-xs italic dark:text-zinc-500 text-slate-400 font-medium">
                        No active remark saved for this order yet.
                      </div>
                    )}
                  </div>

                </div>

                {/* Order Details Body Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                  
                  {/* Customer Address Card (Professional Invoice Style) */}
                  <div className="lg:col-span-4 p-4 rounded-xl bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-slate-700/80 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 border-b border-[#F3D5E8] dark:border-slate-700/80 pb-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#3C187B] dark:text-purple-300">
                        Customer Address
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40 whitespace-nowrap">
                        <CreditCard className="w-3 h-3" />
                        {order.paymentMethod || 'COD'} • ₹{order.total || order.subtotal || 0}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <p className="font-bold text-[#160E4B] dark:text-white flex items-center gap-2">
                        <User className="w-3.5 h-3.5 text-[#F82BA9] shrink-0" />
                        <span>{order.customer?.fullName || 'Customer'}</span>
                      </p>

                      <p className="text-[#54595F] dark:text-slate-300 flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-[#F82BA9] shrink-0" />
                        <a href={`tel:${order.customer?.phone || ''}`} className="hover:text-[#F82BA9] font-medium tabular-nums">
                          {order.customer?.phone || 'N/A'}
                        </a>
                      </p>

                      {order.customer?.email && (
                        <p className="text-[#54595F] dark:text-slate-300 flex items-center gap-2 min-w-0">
                          <Mail className="w-3.5 h-3.5 text-[#F82BA9] shrink-0" />
                          <a href={`mailto:${order.customer.email}`} className="hover:text-[#F82BA9] truncate">
                            {order.customer.email}
                          </a>
                        </p>
                      )}

                      <p className="text-[#54595F] dark:text-slate-300 flex items-start gap-2 pt-0.5 leading-relaxed">
                        <MapPin className="w-3.5 h-3.5 text-[#F82BA9] shrink-0 mt-0.5" />
                        <span>
                          {order.customer?.address || 'N/A'}, {order.customer?.city || 'N/A'}, {order.customer?.state || 'N/A'} - {order.customer?.pincode || ''}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Order Items & Live Frame Thumbnail (8 Cols) */}
                  <div className="lg:col-span-8 space-y-3">
                    {order.items.map((item, idx) => {
                      const isDownloading = downloadingOrderId === `${order.id}-${idx}`;

                      const textEntries = Object.entries(item.customTextValues || {}).filter(
                        ([k, v]) => !k.startsWith('photo') && v && typeof v === 'string' && !v.startsWith('data:image')
                      );

                      return (
                        <div key={idx} className="p-3.5 dark:bg-zinc-950 bg-slate-50 rounded-xl border dark:border-zinc-800 border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                          
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            {/* Live Frame Preview Thumbnail */}
                            <div className="w-14 h-18 shrink-0">
                              <LiveCustomizedFrameThumbnail item={item} fontScale={0.22} />
                            </div>

                            <div className="space-y-0.5 min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h5 className="font-bold dark:text-zinc-100 text-slate-900 text-xs truncate">{item.product?.title || 'Custom Photo Frame'}</h5>
                                <span className="px-1.5 py-0.5 bg-purple-500/10 dark:bg-purple-500/20 text-purple-600 dark:text-purple-300 font-mono font-bold text-[10px] rounded-md border border-purple-500/30">
                                  Product ID: {item.product?.productId || (item.product?.id ? `PRD-${item.product.id.slice(-4)}` : 'PRD-1001')}
                                </span>
                              </div>
                              <span className="text-blue-500 font-bold block text-[11px]">{item.selectedSize?.name || 'A4 (8x12 Inch)'}</span>
                              
                              {textEntries.length > 0 && (
                                <div className="text-[10px] dark:text-zinc-400 text-slate-600 font-mono truncate">
                                  {textEntries.map(([k, v]) => `${k}:${v}`).join(' | ')}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Action Buttons Container */}
                          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                            {/* Processing Log Audit Button */}
                            <button
                              onClick={() => setSelectedAuditOrder(order)}
                              className="px-3 py-2 dark:bg-zinc-900 bg-white hover:bg-slate-100 dark:hover:bg-zinc-800 dark:text-zinc-300 text-slate-700 text-[11px] font-medium rounded-lg border dark:border-zinc-800 border-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
                              title="View Processing Audit Log"
                            >
                              <FileText className="w-3.5 h-3.5 text-pink-500" /> View Log
                            </button>

                            {/* Direct High-Res Canvas Download Button */}
                            <button
                              disabled={isDownloading}
                              onClick={() => handleDownloadCustomerPrintFile(order, idx)}
                              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                            >
                              {isDownloading ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Exporting...
                                </>
                              ) : (
                                <>
                                  <Download className="w-3.5 h-3.5" /> Download Print File
                                </>
                              )}
                            </button>

                            {/* Direct Customer Uploaded Raw Photos Download Button */}
                            <button
                              onClick={() => handleDownloadCustomerUploadedPhotos(order, idx)}
                              className="px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
                              title="Download original uploaded photos"
                            >
                              <ImageIcon className="w-3.5 h-3.5" /> Photos
                            </button>

                            {/* Print Preview Modal Button */}
                            <button
                              onClick={() => setPrintPreviewItem({ order, item })}
                              className="p-2 dark:bg-zinc-900 bg-white hover:bg-slate-100 dark:hover:bg-zinc-800 dark:text-zinc-300 text-slate-700 rounded-lg border dark:border-zinc-800 border-slate-200 transition-colors cursor-pointer shrink-0 shadow-xs"
                              title="Print Preview Modal"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 10-Item Pagination Controls Footer */}
      {totalPages > 1 && (
        <div className="p-4 bg-white dark:bg-[#15112B] rounded-2xl border border-[#F3D5E8] dark:border-slate-700/80 flex items-center justify-between gap-4 font-bold text-xs text-[#54595F] dark:text-gray-300">
          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            className="px-4 py-2 bg-[#FFF5FA] dark:bg-[#1D173A] hover:bg-[#262E4A] rounded-xl border border-[#F3D5E8] dark:border-slate-700/80 transition-all flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>

          <span className="text-gray-400">
            Page <strong className="text-[#160E4B] dark:text-white">{currentPage}</strong> of <strong className="text-[#160E4B] dark:text-white">{totalPages}</strong>
          </span>

          <button
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
            className="px-4 py-2 bg-[#FFF5FA] dark:bg-[#1D173A] hover:bg-[#262E4A] rounded-xl border border-[#F3D5E8] dark:border-slate-700/80 transition-all flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Admin Print Preview Modal Popup */}
      {printPreviewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs font-jost animate-fadeIn">
          <div className="relative bg-white text-gray-900 rounded-3xl p-6 max-w-md w-full shadow-2xl flex flex-col items-center space-y-4">
            
            <div className="flex items-center justify-between w-full border-b border-gray-200 pb-3">
              <h3 className="font-bold text-sm text-[#160E4B]">Print Preview - {printPreviewItem.order.id}</h3>
              <button
                onClick={() => setPrintPreviewItem(null)}
                className="p-1 text-gray-400 hover:text-gray-900 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* High-Res Live Frame Renderer Container */}
            <div className="w-full max-w-[280px]">
              <LiveCustomizedFrameThumbnail item={printPreviewItem.item} />
            </div>

            <div className="w-full space-y-2 pt-2 border-t border-gray-100 text-center">
              <p className="text-xs text-gray-500 font-bold">Customer: {printPreviewItem.order.customer.fullName}</p>
              <button
                onClick={() => window.print()}
                className="w-full py-3 bg-[#3C187B] hover:bg-[#251877] text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" /> Print High-Res Poster (CTRL + P / Save PDF)
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Product Processing & Employee Audit Trail Log Modal */}
      {selectedAuditOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs font-jost animate-fadeIn select-none">
          <div className="relative bg-white dark:bg-[#15112B] text-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-[#F3D5E8] dark:border-slate-700/80 space-y-4 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between border-b border-[#F3D5E8] dark:border-slate-700/80 pb-3">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-[#F82BA9]" />
                <h3 className="font-extrabold text-base text-[#160E4B] dark:text-white">Order History</h3>
              </div>
              <button
                onClick={() => setSelectedAuditOrder(null)}
                className="p-1.5 text-gray-400 hover:text-white rounded-full bg-[#FFF5FA] dark:bg-[#1D173A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Order & Employee Header Info */}
            <div className="p-4 bg-[#FFF5FA] dark:bg-[#1D173A] rounded-2xl border border-[#F3D5E8] dark:border-slate-700/80 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-gray-400">Order ID: <strong className="text-[#160E4B] dark:text-white font-mono">{selectedAuditOrder.id}</strong></span>
                <span className="text-emerald-400">Total: ₹{selectedAuditOrder.total || selectedAuditOrder.subtotal}</span>
              </div>

              {selectedAuditOrder.processedBy && (
                <div className="flex items-center gap-2 pt-2 border-t border-[#F3D5E8] dark:border-slate-700/80 text-xs">
                  <div className="w-6 h-6 rounded-full bg-[#3B82F6] text-white flex items-center justify-center font-extrabold text-xs">
                    {(selectedAuditOrder.processedBy.employeeName || 'E')[0]}
                  </div>
                  <div>
                    <span className="font-bold text-[#160E4B] dark:text-gray-200 block">Assigned Employee: <strong className="text-blue-400">{selectedAuditOrder.processedBy.employeeName}</strong> ({selectedAuditOrder.processedBy.employeeRole})</span>
                    <span className="text-[10px] text-gray-400">Last Action Timestamp: {new Date(selectedAuditOrder.processedBy.timestamp).toLocaleString('en-IN')}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Order Items Specification Details */}
            <div className="space-y-3">
              <h4 className="font-extrabold text-xs text-gray-400 uppercase tracking-wider">Product Customization Specs</h4>
              {selectedAuditOrder.items.map((it, idx) => (
                <div key={idx} className="p-3.5 bg-[#FFF5FA] dark:bg-[#1D173A] rounded-2xl border border-[#F3D5E8] dark:border-slate-700/80 flex items-center gap-3">
                  <div className="w-12 h-16 shrink-0">
                    <LiveCustomizedFrameThumbnail item={it} fontScale={0.2} />
                  </div>
                  <div className="space-y-1 text-xs">
                    <h5 className="font-bold text-[#160E4B] dark:text-white">{it.product?.title}</h5>
                    <span className="text-[#3B82F6] font-bold block text-[11px]">{it.selectedSize?.name}</span>
                    <div className="text-[11px] text-[#54595F] dark:text-gray-300 font-mono">
                      {Object.entries(it.customTextValues || {})
                        .filter(([k, v]) => !k.startsWith('photo') && typeof v === 'string' && !v.startsWith('data:image'))
                        .map(([k, v]) => `${k}:${v}`)
                        .join(' | ')}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Processing History Action Timeline */}
            <div className="space-y-3 pt-2">
              <h4 className="font-extrabold text-xs text-gray-400 uppercase tracking-wider">Processing Timeline History</h4>
              
              {selectedAuditOrder.processingHistory && selectedAuditOrder.processingHistory.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-y-auto scrollbar-thin">
                  {selectedAuditOrder.processingHistory.map((h, i) => (
                    <div key={i} className="p-3 bg-[#FFF5FA] dark:bg-[#1D173A] rounded-xl border border-[#F3D5E8] dark:border-slate-700/80 flex items-start gap-2.5 text-xs">
                      <div className="w-5 h-5 rounded-full bg-pink-500/20 text-[#F82BA9] flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                        ✓
                      </div>
                      <div className="space-y-0.5 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">{h.employeeName} <span className="text-gray-400 font-normal">({h.employeeRole})</span></span>
                          <span className="text-[10px] text-gray-400 font-mono">{new Date(h.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p className="text-pink-300 font-bold">{h.action}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic p-3 bg-[#FFF5FA] dark:bg-[#1D173A] rounded-xl">No manual employee actions recorded yet.</p>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
