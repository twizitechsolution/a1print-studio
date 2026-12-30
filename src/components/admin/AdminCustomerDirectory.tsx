import React, { useState, useMemo } from 'react';
import { Order } from '../../types';
import { CustomerUser } from '../../store/useAuthStore';
import { firebaseCloudDb } from '../../config/firebase';
import {
  Users,
  ShoppingBag,
  IndianRupee,
  Calendar,
  Phone,
  Mail,
  MapPin,
  Search,
  Eye,
  Trash2,
  X,
  MessageCircle,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Clock,
  Package,
} from 'lucide-react';

interface AdminCustomerDirectoryProps {
  customers: CustomerUser[];
  orders: Order[];
  onRefresh: () => void;
  onCustomersChange: (next: CustomerUser[]) => void;
}

export interface EnrichedCustomer {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  createdAt: string;
  savedAddresses: CustomerUser['savedAddresses'];
  orderCount: number;
  totalSpent: number;
  avgOrderValue: number;
  lastOrderDate: string | null;
  city: string;
  state: string;
  pincode: string;
  orders: Order[];
  sourceDocIds: string[];
}

function getShortCustomerId(id: string): string {
  const digits = String(id || '').replace(/\D/g, '');
  if (digits.length >= 6) return `#C${digits.slice(-6)}`;
  return `#C${String(id || '000000').slice(-6).toUpperCase()}`;
}

function formatDateIST(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateTimeIST(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const AdminCustomerDirectory: React.FC<AdminCustomerDirectoryProps> = ({
  customers,
  orders,
  onRefresh,
  onCustomersChange,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'buyers' | 'nobuy'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'orders' | 'spent' | 'name'>('newest');
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCustomer, setSelectedCustomer] = useState<EnrichedCustomer | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Build unified enriched customer list from registered customers + live orders
  const enrichedCustomers = useMemo<EnrichedCustomer[]>(() => {
    const map = new Map<string, EnrichedCustomer>();
    const activeOrders = (orders || []).filter((o) => o && !o.isDeleted);

    // 1. Seed from registered customer accounts
    (customers || []).forEach((c) => {
      if (!c) return;
      const phoneKey = String(c.phone || '').trim();
      const emailKey = String(c.email || '').trim().toLowerCase();
      const mapKey = phoneKey || emailKey || c.id;
      const addr = c.savedAddresses?.[0];

      const existing = map.get(mapKey);
      if (existing) {
        if (!existing.sourceDocIds.includes(c.id)) existing.sourceDocIds.push(c.id);
        if (!existing.createdAt || (c.createdAt && c.createdAt < existing.createdAt)) {
          existing.createdAt = c.createdAt || existing.createdAt;
        }
        return;
      }

      map.set(mapKey, {
        id: c.id,
        fullName: (typeof c.fullName === 'string' && c.fullName.trim()) || 'Customer',
        phone: phoneKey || '—',
        email: c.email || '—',
        createdAt: c.createdAt || '',
        savedAddresses: Array.isArray(c.savedAddresses) ? c.savedAddresses : [],
        orderCount: 0,
        totalSpent: 0,
        avgOrderValue: 0,
        lastOrderDate: null,
        city: addr?.city || '',
        state: addr?.state || '',
        pincode: addr?.pincode || '',
        orders: [],
        sourceDocIds: [c.id],
      });
    });

    // 2. Attach matching orders by phone or email
    activeOrders.forEach((ord) => {
      const cust = ord.customer;
      if (!cust) return;
      const oPhone = String(cust.phone || '').trim();
      const oEmail = String(cust.email || '').trim().toLowerCase();
      const key =
        (oPhone && map.has(oPhone) ? oPhone : null) ||
        Array.from(map.entries()).find(
          ([, v]) => oEmail && v.email.toLowerCase() === oEmail && !oEmail.endsWith('@a1printstudio.com')
        )?.[0] ||
        oPhone ||
        oEmail ||
        ord.id;

      let entry = map.get(key);
      if (!entry) {
        entry = {
          id: `guest-${ord.id}`,
          fullName: cust.fullName || 'Guest Customer',
          phone: oPhone || '—',
          email: cust.email || '—',
          createdAt: ord.createdAt || '',
          savedAddresses: cust.address
            ? [
                {
                  id: `addr-${ord.id}`,
                  type: 'Home',
                  fullName: cust.fullName || '',
                  phone: oPhone,
                  address: cust.address,
                  city: cust.city || '',
                  state: cust.state || '',
                  pincode: cust.pincode || '',
                },
              ]
            : [],
          orderCount: 0,
          totalSpent: 0,
          avgOrderValue: 0,
          lastOrderDate: null,
          city: cust.city || '',
          state: cust.state || '',
          pincode: cust.pincode || '',
          orders: [],
          sourceDocIds: [],
        };
        map.set(key, entry);
      }

      entry.orders.push(ord);
      entry.orderCount += 1;
      entry.totalSpent += Number(ord.total || ord.subtotal || 0);
      entry.avgOrderValue = Math.round(entry.totalSpent / entry.orderCount);

      if (!entry.lastOrderDate || (ord.createdAt && ord.createdAt > entry.lastOrderDate)) {
        entry.lastOrderDate = ord.createdAt;
      }
      if (!entry.city && cust.city) entry.city = cust.city;
      if (!entry.state && cust.state) entry.state = cust.state;
      if (!entry.pincode && cust.pincode) entry.pincode = cust.pincode;
    });

    return Array.from(map.values());
  }, [customers, orders]);

  // Global KPI stats
  const kpi = useMemo(() => {
    const totalCustomers = enrichedCustomers.length;
    const activeBuyers = enrichedCustomers.filter((c) => c.orderCount > 0).length;
    const totalOrders = enrichedCustomers.reduce((s, c) => s + c.orderCount, 0);
    const totalRevenue = enrichedCustomers.reduce((s, c) => s + c.totalSpent, 0);
    return { totalCustomers, activeBuyers, totalOrders, totalRevenue };
  }, [enrichedCustomers]);

  // Filtered & sorted list
  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^#/, '');
    return enrichedCustomers
      .filter((c) => {
        if (filterMode === 'buyers' && c.orderCount === 0) return false;
        if (filterMode === 'nobuy' && c.orderCount > 0) return false;
        if (!q) return true;
        return (
          c.fullName.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q) ||
          getShortCustomerId(c.id).toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'orders') return b.orderCount - a.orderCount;
        if (sortBy === 'spent') return b.totalSpent - a.totalSpent;
        if (sortBy === 'name') return a.fullName.localeCompare(b.fullName);
        return (new Date(b.createdAt).getTime() || 0) - (new Date(a.createdAt).getTime() || 0);
      });
  }, [enrichedCustomers, searchQuery, filterMode, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCustomers = filteredCustomers.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleDeleteCustomer = async (cust: EnrichedCustomer) => {
    const msg =
      cust.orderCount > 0
        ? `Delete "${cust.fullName}" AND their ${cust.orderCount} order(s) permanently from Cloud Firestore?`
        : `Delete "${cust.fullName}" permanently from Cloud Firestore?`;
    if (!confirm(msg)) return;

    setDeletingId(cust.id);
    try {
      // Delete customer_users docs
      for (const docId of cust.sourceDocIds) {
        try {
          await firebaseCloudDb.deleteDocument('customer_users', docId);
        } catch (err) {
          console.warn('Failed to delete customer doc:', docId, err);
        }
      }
      // Delete associated orders
      for (const ord of cust.orders) {
        try {
          await firebaseCloudDb.deleteDocument('orders', ord.id);
        } catch (err) {
          console.warn('Failed to delete order doc:', ord.id, err);
        }
      }

      // Sync localStorage directory
      const remaining = customers.filter((c) => !cust.sourceDocIds.includes(c.id));
      localStorage.setItem('a1print_registered_customers_v2', JSON.stringify(remaining));
      onCustomersChange(remaining);
      if (selectedCustomer?.id === cust.id) setSelectedCustomer(null);
      onRefresh();
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6 font-jost">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#161033] p-6 rounded-3xl border border-[#F3D5E8] dark:border-[#2C2358]">
        <div>
          <h2 className="font-playfair text-2xl sm:text-3xl font-extrabold text-[#160E4B] dark:text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-[#F82BA9]" /> Customers Directory
          </h2>
          <p className="text-xs text-[#54595F] dark:text-slate-400 pt-1">
            View complete customer profiles, joining dates, contact details, addresses, and full order history.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="px-4 py-2 bg-[#FFF5FA] dark:bg-[#241B52] hover:bg-[#FEEDF7] dark:hover:bg-[#342A68] text-[#160E4B] dark:text-white border border-[#F3D5E8] dark:border-[#342A68] rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#F82BA9]" /> Refresh Data
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white dark:bg-[#161033] rounded-2xl border border-[#F3D5E8] dark:border-[#2C2358] space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-[#54595F] dark:text-slate-400">
            <span>Total Customers</span>
            <Users className="w-4 h-4 text-[#F82BA9]" />
          </div>
          <div className="text-2xl font-extrabold text-[#160E4B] dark:text-white tabular-nums">
            {kpi.totalCustomers}
          </div>
          <p className="text-[11px] text-slate-400">Registered accounts</p>
        </div>

        <div className="p-5 bg-white dark:bg-[#161033] rounded-2xl border border-[#F3D5E8] dark:border-[#2C2358] space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-[#54595F] dark:text-slate-400">
            <span>Active Buyers</span>
            <UserCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {kpi.activeBuyers}
          </div>
          <p className="text-[11px] text-slate-400">With 1+ orders</p>
        </div>

        <div className="p-5 bg-white dark:bg-[#161033] rounded-2xl border border-[#F3D5E8] dark:border-[#2C2358] space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-[#54595F] dark:text-slate-400">
            <span>Total Orders</span>
            <ShoppingBag className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-extrabold text-[#160E4B] dark:text-white tabular-nums">
            {kpi.totalOrders}
          </div>
          <p className="text-[11px] text-slate-400">Lifetime orders</p>
        </div>

        <div className="p-5 bg-white dark:bg-[#161033] rounded-2xl border border-[#F3D5E8] dark:border-[#2C2358] space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-[#54595F] dark:text-slate-400">
            <span>Customer Revenue</span>
            <IndianRupee className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold text-[#160E4B] dark:text-white tabular-nums">
            ₹{kpi.totalRevenue.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-slate-400">Total spent</p>
        </div>
      </div>

      {/* Search, Filter & Sort Toolbar */}
      <div className="p-4 bg-white dark:bg-[#161033] rounded-2xl border border-[#F3D5E8] dark:border-[#2C2358] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search name, phone, email, ID..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-8 pr-3 py-2 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-[#342A68] rounded-xl text-xs text-[#160E4B] dark:text-white font-semibold w-56 sm:w-64 focus:outline-hidden focus:border-[#F82BA9]"
            />
          </div>

          <div className="inline-flex bg-[#FFF5FA] dark:bg-[#1D173A] p-1 rounded-xl border border-[#F3D5E8] dark:border-[#342A68]">
            {[
              { id: 'all' as const, label: 'All' },
              { id: 'buyers' as const, label: 'With Orders' },
              { id: 'nobuy' as const, label: 'No Orders' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setFilterMode(f.id);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                  filterMode === f.id
                    ? 'bg-[#F82BA9] text-white shadow-xs'
                    : 'text-[#54595F] dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#54595F] dark:text-slate-400 font-semibold">Sort:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-3 py-2 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-[#342A68] rounded-xl text-xs text-[#160E4B] dark:text-white font-bold cursor-pointer focus:outline-hidden"
          >
            <option value="newest">Newest Joined</option>
            <option value="orders">Most Orders</option>
            <option value="spent">Highest Spent</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white dark:bg-[#161033] rounded-2xl border border-[#F3D5E8] dark:border-[#2C2358] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[820px]">
            <thead className="bg-[#FFF5FA] dark:bg-[#140F30] text-[#54595F] dark:text-slate-400 text-[10.5px] uppercase tracking-wider font-bold border-b border-[#F3D5E8] dark:border-[#2C2358]">
              <tr>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Contact</th>
                <th className="px-5 py-3.5">Joined Date</th>
                <th className="px-5 py-3.5">Orders</th>
                <th className="px-5 py-3.5">Total Spent</th>
                <th className="px-5 py-3.5">Location</th>
                <th className="px-5 py-3.5 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3D5E8]/60 dark:divide-[#2C2358]">
              {paginatedCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-[#54595F] dark:text-slate-400">
                    No customers match your current filter.
                  </td>
                </tr>
              ) : (
                paginatedCustomers.map((cust) => {
                  const cleanPhone = cust.phone.replace(/\D/g, '');
                  const hasValidPhone = cleanPhone.length >= 10;

                  return (
                    <tr
                      key={cust.id}
                      className="hover:bg-[#FFF5FA]/80 dark:hover:bg-[#1D173A]/70 transition-colors"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#F82BA9] to-[#3C187B] text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                            {cust.fullName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <button
                              type="button"
                              onClick={() => setSelectedCustomer(cust)}
                              className="font-bold text-sm text-[#160E4B] dark:text-white hover:text-[#F82BA9] transition-colors text-left cursor-pointer"
                            >
                              {cust.fullName}
                            </button>
                            <div className="text-[10px] font-mono font-bold text-purple-600 dark:text-purple-300">
                              {getShortCustomerId(cust.id)}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 space-y-1">
                        <div className="flex items-center gap-1.5 font-mono font-bold text-[#160E4B] dark:text-white">
                          <Phone className="w-3 h-3 text-[#F82BA9]" />
                          <span>{cust.phone}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-[#54595F] dark:text-slate-400">
                          <Mail className="w-3 h-3 text-slate-400" />
                          <span>{cust.email}</span>
                        </div>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-[#160E4B] dark:text-slate-200 font-semibold">
                          <Calendar className="w-3.5 h-3.5 text-purple-500" />
                          <span>{formatDateIST(cust.createdAt)}</span>
                        </div>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border inline-flex items-center gap-1 ${
                            cust.orderCount > 0
                              ? 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30'
                              : 'bg-slate-100 dark:bg-[#1D173A] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-[#342A68]'
                          }`}
                        >
                          <ShoppingBag className="w-3 h-3" />
                          {cust.orderCount} order{cust.orderCount !== 1 ? 's' : ''}
                        </span>
                      </td>

                      <td className="px-5 py-4 font-extrabold font-mono text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        ₹{cust.totalSpent.toLocaleString('en-IN')}.00
                      </td>

                      <td className="px-5 py-4 text-[#54595F] dark:text-slate-300">
                        {cust.city || cust.state ? (
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#F82BA9] shrink-0" />
                            <span>
                              {[cust.city, cust.state].filter(Boolean).join(', ')}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400">Not added</span>
                        )}
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedCustomer(cust)}
                            className="px-3 py-1.5 bg-[#9333EA] hover:bg-purple-700 text-white rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" /> View Details
                          </button>

                          {hasValidPhone && (
                            <a
                              href={`https://wa.me/${cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Chat on WhatsApp"
                              className="p-2 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 rounded-xl transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>
                          )}

                          <button
                            type="button"
                            disabled={deletingId === cust.id}
                            onClick={() => handleDeleteCustomer(cust)}
                            title="Delete customer"
                            className="p-2 bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 rounded-xl cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination & Page Size */}
      {filteredCustomers.length > 0 && (
        <div className="p-4 bg-white dark:bg-[#161033] rounded-2xl border border-[#F3D5E8] dark:border-[#2C2358] flex flex-wrap items-center justify-between gap-4 text-xs font-bold">
          <div className="flex items-center gap-2">
            <span className="text-[#54595F] dark:text-slate-400">Show:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-2.5 py-1.5 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-[#342A68] rounded-lg text-[#160E4B] dark:text-white cursor-pointer"
            >
              {[10, 20, 50, 100].map((s) => (
                <option key={s} value={s}>
                  {s} per page
                </option>
              ))}
            </select>
            <span className="text-slate-400 font-medium">
              ({filteredCustomers.length} total)
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={safePage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-3.5 py-2 bg-[#FFF5FA] dark:bg-[#1D173A] rounded-xl border border-[#F3D5E8] dark:border-[#342A68] inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Prev
            </button>
            <span className="text-slate-400">
              Page <strong className="text-[#160E4B] dark:text-white">{safePage}</strong> of{' '}
              <strong className="text-[#160E4B] dark:text-white">{totalPages}</strong>
            </span>
            <button
              type="button"
              disabled={safePage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-3.5 py-2 bg-[#FFF5FA] dark:bg-[#1D173A] rounded-xl border border-[#F3D5E8] dark:border-[#342A68] inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Full Customer Profile & Order History Modal */}
      {selectedCustomer && (
        <div
          onClick={() => setSelectedCustomer(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs font-jost animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#161033] text-[#160E4B] dark:text-white rounded-3xl max-w-3xl w-full shadow-2xl border border-[#F3D5E8] dark:border-[#2C2358] max-h-[90vh] flex flex-col overflow-hidden"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-[#F3D5E8] dark:border-[#2C2358] bg-[#FFF5FA] dark:bg-[#140F30]">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#F82BA9] to-[#3C187B] text-white font-extrabold text-xl flex items-center justify-center shrink-0">
                  {selectedCustomer.fullName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-playfair text-xl font-extrabold truncate">
                      {selectedCustomer.fullName}
                    </h3>
                    <span className="px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 font-mono text-[10px] font-bold">
                      {getShortCustomerId(selectedCustomer.id)}
                    </span>
                  </div>
                  <p className="text-xs text-[#54595F] dark:text-slate-400 flex items-center gap-1.5 pt-0.5">
                    <Clock className="w-3.5 h-3.5 text-[#F82BA9]" />
                    Joined: <strong>{formatDateTimeIST(selectedCustomer.createdAt)}</strong>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="p-2 rounded-full hover:bg-pink-100 dark:hover:bg-[#241B52] text-slate-400 hover:text-[#160E4B] dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 overflow-y-auto flex-1 text-xs">
              {/* Contact & Quick Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="p-4 rounded-2xl bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-[#2C2358]">
                  <span className="text-[#54595F] dark:text-slate-400 font-bold block">Orders Placed</span>
                  <span className="text-2xl font-extrabold tabular-nums">{selectedCustomer.orderCount}</span>
                </div>
                <div className="p-4 rounded-2xl bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-[#2C2358]">
                  <span className="text-[#54595F] dark:text-slate-400 font-bold block">Total Spent (LTV)</span>
                  <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    ₹{selectedCustomer.totalSpent.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="p-4 rounded-2xl bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-[#2C2358]">
                  <span className="text-[#54595F] dark:text-slate-400 font-bold block">Avg Order Value</span>
                  <span className="text-2xl font-extrabold tabular-nums">
                    ₹{selectedCustomer.avgOrderValue.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Contact Info Card */}
              <div className="p-4 rounded-2xl bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-[#2C2358] grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#F82BA9]" />
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold uppercase">Mobile Number</span>
                    <span className="font-mono font-bold text-sm">{selectedCustomer.phone}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-purple-500" />
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold uppercase">Email Address</span>
                    <span className="font-semibold text-sm break-all">{selectedCustomer.email}</span>
                  </div>
                </div>
              </div>

              {/* Saved Addresses */}
              <div className="space-y-2.5">
                <h4 className="font-bold text-sm flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#F82BA9]" /> Saved Addresses ({selectedCustomer.savedAddresses.length})
                </h4>
                {selectedCustomer.savedAddresses.length === 0 ? (
                  <p className="p-4 rounded-xl bg-[#FFF5FA] dark:bg-[#1D173A] border border-dashed border-[#F3D5E8] dark:border-[#342A68] text-slate-400">
                    No shipping addresses saved by this customer yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedCustomer.savedAddresses.map((addr, idx) => (
                      <div
                        key={addr.id || idx}
                        className="p-3.5 rounded-xl bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-[#2C2358] space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold">{addr.fullName || selectedCustomer.fullName}</span>
                          <span className="px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 text-[10px] font-bold uppercase">
                            {addr.type || 'Home'}
                          </span>
                        </div>
                        <p className="text-[#54595F] dark:text-slate-300 leading-relaxed">
                          {addr.address}, {addr.city}, {addr.state} - {addr.pincode}
                        </p>
                        {addr.phone && <p className="font-mono text-[11px] text-slate-400">📱 {addr.phone}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Order History */}
              <div className="space-y-2.5">
                <h4 className="font-bold text-sm flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-purple-500" /> Order History ({selectedCustomer.orders.length})
                </h4>
                {selectedCustomer.orders.length === 0 ? (
                  <p className="p-4 rounded-xl bg-[#FFF5FA] dark:bg-[#1D173A] border border-dashed border-[#F3D5E8] dark:border-[#342A68] text-slate-400">
                    This customer has not placed any orders yet.
                  </p>
                ) : (
                  <div className="rounded-xl border border-[#F3D5E8] dark:border-[#2C2358] overflow-x-auto">
                    <table className="w-full text-left min-w-[480px]">
                      <thead className="bg-[#FFF5FA] dark:bg-[#1D173A] text-[10px] uppercase font-bold text-[#54595F] dark:text-slate-400 border-b border-[#F3D5E8] dark:border-[#2C2358]">
                        <tr>
                          <th className="p-3">Order ID</th>
                          <th className="p-3">Date</th>
                          <th className="p-3">Items</th>
                          <th className="p-3">Payment</th>
                          <th className="p-3">Status</th>
                          <th className="p-3 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3D5E8]/60 dark:divide-[#2C2358]">
                        {selectedCustomer.orders.map((ord) => (
                          <tr key={ord.id}>
                            <td className="p-3 font-mono font-bold">{ord.id}</td>
                            <td className="p-3 text-slate-400">{formatDateIST(ord.createdAt)}</td>
                            <td className="p-3">{ord.items?.length || 1} item(s)</td>
                            <td className="p-3">{ord.paymentMethod}</td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 text-[10px] font-bold">
                                {ord.orderStatus}
                              </span>
                            </td>
                            <td className="p-3 text-right font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                              ₹{Number(ord.total || ord.subtotal || 0).toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-[#F3D5E8] dark:border-[#2C2358] bg-[#FFF5FA] dark:bg-[#140F30] flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={deletingId === selectedCustomer.id}
                onClick={() => handleDeleteCustomer(selectedCustomer)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Customer &amp; Orders
              </button>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="px-5 py-2 bg-white dark:bg-[#241B52] border border-[#F3D5E8] dark:border-[#342A68] rounded-xl text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
