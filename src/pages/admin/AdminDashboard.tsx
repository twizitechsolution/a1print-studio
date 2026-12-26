import { A1PrintLogo } from '../../components/brand/A1PrintLogo';
import React, { useState, useEffect } from 'react';
import { Order, Product } from '../../types';
import { AdminUser } from '../../types/admin';
import { useCartStore } from '../../store/useCartStore';
import { firebaseCloudDb } from '../../config/firebase';
import { CustomerUser } from '../../store/useAuthStore';
import { AdminLogin, SUPER_ADMIN_USER } from './AdminLogin';
import { AdminDarkStatsCards } from '../../components/admin/AdminDarkStatsCards';
import { AdminCharts } from '../../components/admin/AdminCharts';
import { AdminOrderList } from '../../components/admin/AdminOrderList';
import { AdminCatalogManager } from '../../components/admin/AdminCatalogManager';
import { AdminProductPageEditor } from '../../components/admin/AdminProductPageEditor';
import { AdminTemplateEditor } from './AdminTemplateEditor';
import { AdminStoreSettings } from '../../components/admin/AdminStoreSettings';
import { AdminReviewManager } from '../../components/admin/AdminReviewManager';
import { AdminCustomFieldsManager } from '../../components/admin/AdminCustomFieldsManager';
import { AdminCouponManager } from '../../components/admin/AdminCouponManager';
import { AdminShippingManager } from '../../components/admin/AdminShippingManager';
import { AdminPaymentManager } from '../../components/admin/AdminPaymentManager';
import { AdminDesignPreviewManager } from '../../components/admin/AdminDesignPreviewManager';
import { AdminAdvancedReports } from '../../components/admin/AdminAdvancedReports';
import { AdminNotificationDesk } from '../../components/admin/AdminNotificationDesk';
import { AdminCMSManager } from '../../components/admin/AdminCMSManager';
import { AdminUserRoleManager } from '../../components/admin/AdminUserRoleManager';
import { AdminThemeProvider, useAdminTheme } from '../../context/AdminThemeContext';
import { AdminThemeSwitch } from '../../components/admin/AdminThemeSwitch';
import { AdminSupportDesk } from '../../components/admin/AdminSupportDesk';
import { TemplateStudio } from '../../admin/template-studio/TemplateStudio';
import { VisualTemplateEditor } from '../../admin/template-editor/VisualTemplateEditor';
import { UniversalFrameTemplate } from '../../types/template';

import {
  LayoutDashboard,
  Package,
  Tag,
  Users,
  LogOut,
  Bell,
  MessageSquare,
  Menu,
  BarChart3,
  Settings,
  Layers,
  Gift,
  Truck,
  CreditCard,
  Palette,
  FileText,
  Shield,
  ShieldCheck,
  Database,
  ExternalLink,
  User as UserIcon,
  Sparkles,
  Wand2,
} from 'lucide-react';

interface AdminDashboardProps {
  orders: Order[];
}

const ADMIN_AUTH_KEY = 'a1print_admin_authenticated';

export type AdminTab =
  | 'dashboard'
  | 'catalog'
  | 'template_studio'
  | 'custom_fields'
  | 'orders'
  | 'customers'
  | 'coupons'
  | 'shipping'
  | 'payments'
  | 'support'
  | 'reports'
  | 'notifications'
  | 'cms'
  | 'reviews'
  | 'settings'
  | 'users';

const AdminDashboardInner: React.FC<AdminDashboardProps> = ({ orders: initialOrders }) => {
  const { resolvedTheme } = useAdminTheme();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem(ADMIN_AUTH_KEY) === 'true';
  });

  const [currentAdminUser, setCurrentAdminUser] = useState<AdminUser>(() => {
    const saved = localStorage.getItem('a1print_admin_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.allowedTabs)) {
          if (!parsed.allowedTabs.includes('template_studio')) {
            parsed.allowedTabs.push('template_studio');
          }
          return parsed;
        }
      } catch (e) {}
    }
    return SUPER_ADMIN_USER;
  });

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);

  const { isStoreLoading, products, orders, categories, addProduct, updateProduct, updateOrderStatus, updatePaymentStatus, updateOrderAdminRemark, recordOrderAction } = useCartStore();

  const [editingTemplateProduct, setEditingTemplateProduct] = useState<Product | null>(null);
  const [editingProductFullPage, setEditingProductFullPage] = useState<{ active: boolean; product: Product | null } | null>(null);
  const [studioInitialTemplate, setStudioInitialTemplate] = useState<UniversalFrameTemplate | undefined>(undefined);
  const [studioEditorMode, setStudioEditorMode] = useState<'visual' | 'legacy'>('visual');

  // Live Registered Customers List state from Firestore & Local Storage
  const [registeredCustomers, setRegisteredCustomers] = useState<CustomerUser[]>([]);

  useEffect(() => {
    const syncLiveAdminData = async () => {
      try {
        // 1. Fetch Registered Customers
        const cloudCustomers = await firebaseCloudDb.getCollection('customer_users');
        const localRaw = localStorage.getItem('a1print_registered_customers_v2');
        const localCustomers: CustomerUser[] = localRaw ? JSON.parse(localRaw) : [];

        const customerMap = new Map<string, CustomerUser>();
        localCustomers.forEach((c) => { if (c && c.phone) customerMap.set(c.phone, c); });
        (cloudCustomers || []).forEach((c) => { if (c && c.phone) customerMap.set(c.phone, c); });
        setRegisteredCustomers(Array.from(customerMap.values()));
      } catch (e) {}
    };

    syncLiveAdminData();
    const interval = setInterval(syncLiveAdminData, 5000); // 5-Second Live Polling!
    return () => clearInterval(interval);
  }, []);

  const handleLoginSuccess = (user: AdminUser) => {
    localStorage.setItem(ADMIN_AUTH_KEY, 'true');
    localStorage.setItem('a1print_admin_user', JSON.stringify(user));
    setCurrentAdminUser(user);
    setIsAuthenticated(true);
    if (user.allowedTabs && user.allowedTabs.length > 0) {
      setActiveTab(user.allowedTabs[0] as AdminTab);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(ADMIN_AUTH_KEY);
    localStorage.removeItem('a1print_admin_user');
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return <AdminLogin onLoginSuccess={handleLoginSuccess} />;
  }

  const openProductInStudio = (product?: Product) => {
    if (product && product.id) {
      setStudioInitialTemplate({
        id: product.linkedFrameTemplateId || `tmpl-${product.id}`,
        productId: product.id,
        title: product.title,
        category: product.category || 'all',
        basePrice: product.sizes?.[0]?.price || 699,
        originalPrice: product.sizes?.[0]?.originalPrice || 999,
        baseImageUrl: product.baseImageUrl || product.thumbnail || product.images?.[0] || '',
        cleanBaseImageUrl: (product as any).cleanBaseImageUrl || '',
        artworkLayers: product.artworkLayers || (product as any).frameTemplate?.artworkLayers || undefined,
        documentDimensions: product.documentDimensions || (product as any).frameTemplate?.documentDimensions || undefined,
        photoSlots: product.photoSlots || [],
        textZones: product.textZones || [],
        canvaDesignId: (product as any).canvaDesignId || undefined,
        canvaLastSyncedAt: (product as any).canvaLastSyncedAt || undefined,
        status: 'published',
        createdAt: product.createdAt || new Date().toISOString(),
      });
    } else {
      setStudioInitialTemplate(undefined);
    }
    setStudioEditorMode('visual');
    setActiveTab('template_studio');
  };

  if (editingTemplateProduct) {
    return (
      <AdminTemplateEditor
        product={editingTemplateProduct}
        onBack={() => setEditingTemplateProduct(null)}
      />
    );
  }

  const allowedTabsSet = new Set(
    currentAdminUser.role === 'Super Admin'
      ? [
          'dashboard',
          'catalog',
          'template_studio',
          'custom_fields',
          'orders',
          'customers',
          'coupons',
          'shipping',
          'payments',
          'support',
          'design_preview',
          'reports',
          'notifications',
          'cms',
          'reviews',
          'settings',
          'users',
        ]
      : currentAdminUser.allowedTabs
  );

  const activeOrders = (orders || []).filter((o) => o && !o.isDeleted);

  const navGroups = [
    {
      group: 'Analytics & Main',
      items: [
        { id: 'dashboard' as AdminTab, label: 'Dashboard Overview', icon: LayoutDashboard },
        { id: 'reports' as AdminTab, label: 'Financial & Sales Reports', icon: BarChart3 },
      ],
    },
    {
      group: 'Products & Customization',
      items: [
        { id: 'catalog' as AdminTab, label: 'Frame Catalog', icon: Layers },
        { id: 'custom_fields' as AdminTab, label: 'Customization Fields', icon: Settings },
      ],
    },
    {
      group: 'Sales & Operations',
      items: [
        { id: 'orders' as AdminTab, label: 'Orders & Print Queue', icon: Package, badge: activeOrders.length },
        { id: 'customers' as AdminTab, label: 'Customers Directory', icon: Users },
        { id: 'support' as AdminTab, label: 'Help Desk & Support', icon: MessageSquare },
        { id: 'shipping' as AdminTab, label: 'Shipping Rules', icon: Truck },
        { id: 'payments' as AdminTab, label: 'Payments & COD', icon: CreditCard },
      ],
    },
    {
      group: 'Marketing & Comms',
      items: [
        { id: 'coupons' as AdminTab, label: 'Coupons & Discounts', icon: Tag },
        { id: 'notifications' as AdminTab, label: 'WhatsApp Desk', icon: Bell },
        { id: 'reviews' as AdminTab, label: 'Customer Reviews', icon: MessageSquare },
        { id: 'cms' as AdminTab, label: 'Store CMS', icon: Sparkles },
      ],
    },
    {
      group: 'Settings & Security',
      items: [
        { id: 'users' as AdminTab, label: 'Admin Users & Access', icon: ShieldCheck },
      ],
    },
  ];

  // Merge customer directory from registered accounts AND placed orders
  const mergedCustomerDirectory = () => {
    const map = new Map<string, { fullName: string; phone: string; email: string; orderCount: number; totalSpent: number; city: string; state: string }>();

    // Add registered accounts first
    registeredCustomers.forEach((c) => {
      const phoneKey = c.phone || c.email || c.id;
      map.set(phoneKey, {
        fullName: c.fullName,
        phone: c.phone,
        email: c.email,
        orderCount: 0,
        totalSpent: 0,
        city: c.savedAddresses?.[0]?.city || 'N/A',
        state: c.savedAddresses?.[0]?.state || 'N/A',
      });
    });

    // Add orders placed
    orders.forEach((ord) => {
      if (!ord) return;
      const cust = ord.customer || {};
      const phoneKey = cust.phone || cust.email || cust.fullName || ord.id || 'Guest';
      const existing = map.get(phoneKey);
      const totalVal = Number(ord.total || ord.subtotal || 0);

      if (existing) {
        existing.orderCount += 1;
        existing.totalSpent += totalVal;
        if (cust.city) existing.city = cust.city;
        if (cust.state) existing.state = cust.state;
      } else {
        map.set(phoneKey, {
          fullName: cust.fullName || 'Valued Customer',
          phone: cust.phone || 'N/A',
          email: cust.email || '',
          orderCount: 1,
          totalSpent: totalVal,
          city: cust.city || 'N/A',
          state: cust.state || 'N/A',
        });
      }
    });

    return Array.from(map.values());
  };

  const customerList = mergedCustomerDirectory();

  return (
    <div className={`min-h-screen ${resolvedTheme === 'dark' ? 'bg-[#0F0B24] text-slate-100 dark' : 'bg-[#FFF8FC] text-[#160E4B] light'} font-jost flex flex-col transition-colors`}>
        
        {/* Top Admin Navigation Header */}
        <header className="sticky top-0 z-30 dark:bg-[#161033] bg-white border-b dark:border-[#2C2358] border-[#F3D5E8] px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 dark:text-slate-300 text-[#160E4B] dark:hover:text-white rounded-xl dark:hover:bg-slate-800 hover:bg-[#FFF5FA] border dark:border-slate-700 border-[#F3D5E8] transition-colors cursor-pointer"
            title="Toggle Sidebar Navigation"
          >
            <Menu className="w-4 h-4" />
          </button>

          <A1PrintLogo
            variant={resolvedTheme === 'dark' ? 'light' : 'dark'}
            size="sm"
            layout="full"
            subtitle="Admin Panel"
          />
        </div>

        <div className="flex items-center gap-2.5">
          {/* Two-state Light / Dark Toggle */}
          <AdminThemeSwitch />

          {/* Live Firebase Cloud DB Connection Status Pill */}
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full dark:bg-emerald-950/30 bg-emerald-50 border dark:border-emerald-800/40 border-emerald-200 dark:text-emerald-400 text-emerald-700 text-[11px] font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Live Sync</span>
          </div>

          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full dark:bg-slate-800 bg-[#FFF5FA] dark:hover:bg-slate-700 hover:bg-[#FEEDF7] dark:text-slate-200 text-[#160E4B] text-xs font-semibold transition-colors border dark:border-slate-700 border-[#F3D5E8]"
          >
            Storefront <ExternalLink className="w-3 h-3 text-[#F82BA9]" />
          </a>

          {/* Active Admin Profile Pill */}
          <div className="flex items-center gap-2 px-3 py-1.5 dark:bg-slate-800 bg-[#FFF5FA] rounded-full border dark:border-slate-700 border-[#F3D5E8] text-xs dark:text-slate-200 text-[#160E4B]">
            <div className="w-6 h-6 rounded-full a1-gradient-btn text-white flex items-center justify-center text-[10px] font-bold">
              {currentAdminUser.name.charAt(0)}
            </div>
            <div className="hidden sm:block text-left">
              <p className="leading-none text-xs font-semibold">{currentAdminUser.name}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="p-2 dark:text-slate-400 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-full border border-transparent hover:border-rose-200 dark:hover:border-rose-900/40 transition-colors cursor-pointer"
            title="Sign Out Admin"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Admin Workspace Shell */}
      <div className="flex-1 flex overflow-hidden relative">
        
        {/* Mobile Backdrop Overlay */}
        {isSidebarOpen && (
          <div
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-zinc-950/80 backdrop-blur-xs z-30 lg:hidden cursor-pointer"
          />
        )}

        {/* Left Sidebar Navigation */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-40 ${
            isSidebarOpen ? 'w-60 translate-x-0' : '-translate-x-full lg:translate-x-0 lg:w-16'
          } transition-all duration-200 dark:bg-[#161033] bg-white border-r dark:border-[#2C2358] border-[#F3D5E8] flex flex-col shrink-0 overflow-y-auto`}
        >
          <div className="p-3 space-y-5">
            {navGroups.map((group, idx) => {
              const visibleItems = group.items.filter((item) => allowedTabsSet.has(item.id));
              if (visibleItems.length === 0) return null;

              return (
                <div key={idx} className="space-y-1">
                  {isSidebarOpen && (
                    <span className="text-[10px] uppercase font-bold dark:text-slate-500 text-slate-400 tracking-[0.14em] px-2.5 py-1 block">
                      {group.group}
                    </span>
                  )}
                  <div className="space-y-0.5">
                    {visibleItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      const imageIconMap: Partial<Record<AdminTab, string>> = {
                        dashboard: '/admin-icons/dashboard.jpg',
                        orders: '/admin-icons/orders.jpg',
                        catalog: '/admin-icons/catalog.jpg',
                        customers: '/admin-icons/customers.jpg',
                      };
                      const imgIcon = imageIconMap[item.id];
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            setActiveTab(item.id);
                            if (window.innerWidth < 1024) {
                              setIsSidebarOpen(false);
                            }
                          }}
                          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-all cursor-pointer border-l-2 ${
                            isActive
                              ? 'border-[#F82BA9] dark:bg-slate-800/90 bg-[#FEEDF7] text-[#160E4B] dark:text-white font-bold shadow-2xs'
                              : 'border-transparent dark:text-slate-400 text-[#54595F] dark:hover:text-white hover:text-[#160E4B] dark:hover:bg-slate-800/40 hover:bg-[#FFF5FA] font-medium'
                          }`}
                        >
                          {imgIcon ? (
                            <span className="w-6 h-6 rounded-md bg-white border border-pink-100/80 p-0.5 flex items-center justify-center shrink-0 shadow-2xs overflow-hidden">
                              <img src={imgIcon} alt="" className="w-full h-full object-contain" />
                            </span>
                          ) : (
                            <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#F82BA9]' : 'dark:text-slate-400 text-slate-500'}`} />
                          )}
                          {isSidebarOpen && <span className="truncate">{item.label}</span>}
                          {isSidebarOpen && item.badge !== undefined && item.badge > 0 && (
                            <span className={`ml-auto px-2 py-0.5 font-mono-tech text-[10px] rounded-full tabular-nums font-bold ${
                              isActive
                                ? 'bg-[#F82BA9] text-white'
                                : 'dark:bg-slate-800 bg-[#FEEDF7] dark:text-slate-200 text-[#F82BA9]'
                            }`}>
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Right Dynamic Viewport Panel */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 dark:bg-[#0F0B24] bg-[#FFF8FC]">
          
          {/* Breadcrumb Header */}
          <div className="flex items-center justify-between border-b dark:border-zinc-800/80 border-slate-200 pb-3.5">
            <div>
              <div className="text-xs dark:text-zinc-400 text-slate-500 font-normal">
                Dashboard / <span className="dark:text-zinc-100 text-slate-900 font-semibold capitalize">{activeTab.replace('_', ' ')}</span>
              </div>
            </div>
          </div>

          {/* Module 1: Dashboard Overview */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <AdminDarkStatsCards
                orders={orders}
                customerCount={customerList.length}
                onSelectStatusFilter={(statusFilter) => {
                  if (statusFilter === 'reports' || statusFilter === 'customers') {
                    setActiveTab(statusFilter as any);
                  } else {
                    setActiveTab('orders');
                  }
                }}
              />
              <AdminCharts
                orders={orders}
                onNavigateOrders={(filterStatus) => {
                  setActiveTab('orders');
                }}
              />
            </div>
          )}

          {/* Module 2: Frame Catalog Manager & Standalone Full-Page Product Editor */}
          {editingProductFullPage ? (
            <AdminProductPageEditor
              product={editingProductFullPage.product}
              categories={categories}
              onSave={async (savedProd) => {
                const exists = products.some((p) => p.id === savedProd.id);
                const result = exists
                  ? await updateProduct(savedProd.id, savedProd)
                  : await addProduct(savedProd);
                if (result.success) {
                  setEditingProductFullPage(null);
                }
                return result;
              }}
              onBack={() => setEditingProductFullPage(null)}
            />
          ) : (
            <>
              {activeTab === 'catalog' && (
                <AdminCatalogManager
                  onEditTemplate={(product) => openProductInStudio(product)}
                  onOpenTemplateEditor={(product) => openProductInStudio(product)}
                  onOpenVisualEditor={(product) => openProductInStudio(product)}
                  onEditProductFullPage={(product) => setEditingProductFullPage({ active: true, product })}
                  onOpenTemplateStudio={(product) => openProductInStudio(product)}
                />
              )}
            </>
          )}

          {/* Module: Smart Layer Template Studio — Dedicated Full-Screen Editor (Canva / Photoshop Style) */}
          {activeTab === 'template_studio' && (
            <div className="fixed inset-0 z-50 w-screen h-screen bg-[#FFF8FC] dark:bg-[#0D0A1E] overflow-hidden">
              <VisualTemplateEditor
                initialTemplate={studioInitialTemplate}
                onExit={() => {
                  setStudioInitialTemplate(undefined);
                  setActiveTab('catalog');
                }}
                onSaveSuccess={(savedTemplate) => {
                  if (savedTemplate) {
                    setStudioInitialTemplate(savedTemplate);
                  }
                }}
              />
            </div>
          )}

          {/* Module 3: Customization Fields */}
          {activeTab === 'custom_fields' && <AdminCustomFieldsManager />}

          {/* Module 4: Orders & Print Queue */}
          {activeTab === 'orders' && (
            <AdminOrderList
              orders={orders}
              isStoreLoading={isStoreLoading}
              onUpdateOrderStatus={updateOrderStatus}
              onUpdatePaymentStatus={updatePaymentStatus}
              onUpdateAdminRemark={updateOrderAdminRemark}
              onRecordOrderAction={recordOrderAction}
              currentAdminUser={{
                name: currentAdminUser.name,
                roleName: (currentAdminUser as any).roleName || currentAdminUser.role || 'Super Admin',
              }}
            />
          )}

          {/* Module: Help Desk & Customer Support Tickets */}
          {activeTab === 'support' && <AdminSupportDesk />}

          {/* Module 5: Registered Customers Directory */}
          {activeTab === 'customers' && (
            <div className="dark:bg-zinc-900/40 bg-white rounded-xl border dark:border-zinc-800 border-slate-200 p-5 space-y-4 font-sans shadow-xs">
              <div className="flex items-center justify-between border-b dark:border-zinc-800 border-slate-200 pb-3">
                <h3 className="text-xl font-bold tracking-tight dark:text-zinc-100 text-slate-900">
                  Registered Customers Directory ({customerList.length})
                </h3>
                <span className="text-xs dark:text-zinc-400 text-slate-500 font-medium dark:bg-zinc-900 bg-slate-100 px-2.5 py-1 rounded-md border dark:border-zinc-800 border-slate-200">10 per page</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="dark:bg-zinc-900 bg-slate-100 dark:text-zinc-400 text-slate-600 text-[11px] font-medium uppercase border-b dark:border-zinc-800 border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Customer Name</th>
                      <th className="py-3 px-4">Phone Number / Email</th>
                      <th className="py-3 px-4">Orders Placed</th>
                      <th className="py-3 px-4">Total Spent</th>
                      <th className="py-3 px-4">Shipping Location</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y dark:divide-zinc-800/60 divide-slate-200 font-medium">
                    {customerList.slice(0, 10).map((cust, i) => (
                      <tr key={i} className="dark:hover:bg-zinc-900/60 hover:bg-slate-50 transition-colors dark:text-zinc-200 text-slate-800">
                        <td className="py-3 px-4 dark:text-zinc-100 text-slate-900 font-semibold flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full dark:bg-zinc-800 bg-slate-200 dark:text-zinc-200 text-slate-700 flex items-center justify-center text-xs font-bold">
                            {cust.fullName.charAt(0)}
                          </div>
                          <span>{cust.fullName}</span>
                        </td>
                        <td className="py-3 px-4 font-mono">
                          <div>{cust.phone}</div>
                          {cust.email && <div className="text-[10px] dark:text-zinc-400 text-slate-500 font-normal">{cust.email}</div>}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${cust.orderCount > 0 ? 'dark:bg-purple-950/40 bg-purple-50 dark:text-purple-300 text-purple-700 dark:border-purple-800/40 border-purple-200' : 'dark:bg-zinc-950 bg-slate-100 dark:text-zinc-500 text-slate-500 dark:border-zinc-800 border-slate-200'}`}>
                            {cust.orderCount} order{cust.orderCount !== 1 ? 's' : ''}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-emerald-500 font-bold font-mono">₹{cust.totalSpent}.00</td>
                        <td className="py-3 px-4">{cust.city}{cust.state !== 'N/A' ? `, ${cust.state}` : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Module 6: Coupons & Discounts */}
          {activeTab === 'coupons' && <AdminCouponManager />}

          {/* Module 7: Shipping Management */}
          {activeTab === 'shipping' && <AdminShippingManager />}

          {/* Module 8: Payment Methods & COD */}
          {activeTab === 'payments' && <AdminPaymentManager />}

          {/* Module 9: Design & Live Preview */}
          {activeTab === 'design_preview' && <AdminDesignPreviewManager />}

          {/* Module 10: Reports & Analytics */}
          {activeTab === 'reports' && <AdminAdvancedReports orders={orders} />}

          {/* Module 11: WhatsApp & Notifications */}
          {activeTab === 'notifications' && <AdminNotificationDesk />}

          {/* Unified Module 12: Store CMS (Brand, Logo, Pages, Contact, Social, Shipping/COD & Banners) */}
          {(activeTab === 'cms' || activeTab === 'settings') && <AdminStoreSettings />}

          {/* Module 12.5: Customer Reviews & Google Reviews */}
          {activeTab === 'reviews' && <AdminReviewManager />}

          {/* Module 14: User & Role Access Control */}
          {activeTab === 'users' && <AdminUserRoleManager />}

        </main>
      </div>
    </div>
  );
};

export const AdminDashboard: React.FC<AdminDashboardProps> = (props) => {
  return (
    <AdminThemeProvider>
      <AdminDashboardInner {...props} />
    </AdminThemeProvider>
  );
};
