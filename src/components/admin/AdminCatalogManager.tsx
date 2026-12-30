import React, { useState } from 'react';
import { Product } from '../../types';
import { useCartStore } from '../../store/useCartStore';
import { Tag, Plus, Edit2, Trash2, Flame, Sliders, FolderPlus, History, RotateCcw, Package, ChevronLeft, ChevronRight, RefreshCw, Wand2, Copy, X, ZoomIn } from 'lucide-react';
import { firebaseCloudDb } from '../../config/firebase';
import { AdminProductListingModal } from './AdminProductListingModal';
import { AdminCategoryManager } from './AdminCategoryManager';
import { AdminRecycleBinModal } from './AdminRecycleBinModal';
import { AdminStockAuditModal } from './AdminStockAuditModal';
import { NoProductsFound } from '../common/NoProductsFound';
import { ProductFrameDisplay } from '../catalog/ProductFrameDisplay';

interface AdminCatalogManagerProps {
  onOpenTemplateEditor?: (product: Product) => void;
  onOpenVisualEditor?: (product: Product) => void;
  onEditTemplate?: (product: Product) => void;
  onEditProductFullPage?: (product: Product | null) => void;
  onOpenTemplateStudio?: (product?: Product) => void;
  products?: Product[];
}

export const AdminCatalogManager: React.FC<AdminCatalogManagerProps> = ({
  onOpenTemplateEditor,
  onOpenVisualEditor,
  onEditTemplate,
  onEditProductFullPage,
  onOpenTemplateStudio,
}) => {
  const {
    products,
    allProducts,
    categories,
    isStoreLoading,
    addCategory,
    updateCategory,
    deleteCategory,
    addProduct,
    updateProduct,
    softDeleteProduct,
    restoreProduct,
    restoreAllProducts,
    permanentDeleteProduct,
    updateStockQuantity,
    clearStaleLocalSyncData,
    fetchProducts,
  } = useCartStore();

  const [viewMode, setViewMode] = useState<'active' | 'recycleBin'>('active');
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isRecycleBinOpen, setIsRecycleBinOpen] = useState(false);
  const [selectedStockProduct, setSelectedStockProduct] = useState<Product | null>(null);
  const [zoomedProduct, setZoomedProduct] = useState<Product | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [copiedAdLinkId, setCopiedAdLinkId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  // Short, stable 6-digit numeric product ID for quick identification & search
  const getShortProductId = (p: Product): string => {
    const digits = String(p.productId || p.id || '').replace(/\D/g, '');
    if (digits.length >= 6) return digits.slice(-6);
    return String(p.id || '000000').slice(-6).toUpperCase();
  };

  const handleDuplicateProduct = async (product: Product) => {
    if (!product || duplicatingId) return;
    setDuplicatingId(product.id);
    try {
      const stamp = Date.now();
      const newProductId = `prod-${stamp}`;
      const newTemplateId = product.linkedFrameTemplateId ? `tmpl-${newProductId}` : undefined;
      const nowIso = new Date().toISOString();

      // Deep clone all fields so editing the duplicate never alters the original
      const cloned: Product = JSON.parse(JSON.stringify(product));
      const baseTitle = (product.title || 'Custom Frame').trim();
      cloned.id = newProductId;
      cloned.productId = newProductId;
      cloned.title = `${baseTitle} Copy`;
      cloned.slug = `${(product.slug || 'frame').replace(/[^a-z0-9-]+/gi, '-')}-copy-${stamp}`;
      cloned.isDeleted = false;
      cloned.createdAt = nowIso;
      cloned.updatedAt = nowIso;

      if (newTemplateId) {
        cloned.linkedFrameTemplateId = newTemplateId;
        if ((cloned as any).frameTemplate) {
          (cloned as any).frameTemplate.id = newTemplateId;
          (cloned as any).frameTemplate.productId = newProductId;
          (cloned as any).frameTemplate.title = cloned.title;
          (cloned as any).frameTemplate.updatedAt = nowIso;
        }
        // Clone linked template in Firestore collections if present
        try {
          const origTmpl = await firebaseCloudDb.getDocument<any>(
            'universal_templates',
            product.linkedFrameTemplateId!
          );
          const sourceTmpl = origTmpl || (cloned as any).frameTemplate;
          if (sourceTmpl) {
            const tmplCopy = {
              ...JSON.parse(JSON.stringify(sourceTmpl)),
              id: newTemplateId,
              productId: newProductId,
              title: cloned.title,
              updatedAt: nowIso,
            };
            await firebaseCloudDb.setDocument('universal_templates', newTemplateId, tmplCopy);
            await firebaseCloudDb.setDocument('frame_templates', newTemplateId, tmplCopy);
          }
        } catch (tmplErr) {
          console.warn('Could not clone linked template doc, continuing with inline copy:', tmplErr);
        }
      }

      await addProduct(cloned);
    } catch (err) {
      console.error('Duplicate frame failed:', err);
      alert('Failed to duplicate frame. Please try again.');
    } finally {
      setDuplicatingId(null);
    }
  };

  // Defensive array guards to eliminate any runtime TypeError
  const safeProducts = Array.isArray(allProducts || products) ? (allProducts || products).filter(Boolean) : [];
  const safeCategories = Array.isArray(categories) ? categories.filter(Boolean) : [];

  // Active Live Products vs Soft-Deleted Recycle Bin Products
  const activeProductsList = safeProducts.filter((p) => p && !p.isDeleted);
  const deletedProductsList = safeProducts.filter((p) => p && Boolean(p.isDeleted));

  const currentProductSet = viewMode === 'active' ? activeProductsList : deletedProductsList;

  const displayedProducts = currentProductSet.filter((p) => {
    if (!p) return false;

    // Category filter dropdown
    if (categoryFilter !== 'all') {
      const catSlug = (p.category || '').toLowerCase();
      const catLabel = (p.categoryLabel || '').toLowerCase();
      const filterLower = categoryFilter.toLowerCase();
      const matchedCat = safeCategories.find(
        (c) => c.slug.toLowerCase() === filterLower || c.id.toLowerCase() === filterLower
      );
      const matchSlug = catSlug === filterLower || (matchedCat && catSlug === matchedCat.slug.toLowerCase());
      const matchLabel = catLabel === filterLower || (matchedCat && catLabel === matchedCat.name.toLowerCase());
      if (!matchSlug && !matchLabel) return false;
    }

    if (!searchQuery.trim()) return true;

    const q = searchQuery.toLowerCase().replace(/^#/, '').trim();
    const shortId = getShortProductId(p).toLowerCase();
    const titleMatch = (p.title || '').toLowerCase().includes(q);
    const shortIdMatch = shortId.includes(q);
    const idMatch = (p.id || '').toLowerCase().includes(q);
    const prodIdMatch = (p.productId || '').toLowerCase().includes(q);
    const catMatch = (p.categoryLabel || p.category || '').toLowerCase().includes(q);

    return titleMatch || shortIdMatch || idMatch || prodIdMatch || catMatch;
  }).sort((a, b) => {
    const timeA = a.updatedAt ? new Date(a.updatedAt).getTime() : (a.createdAt ? new Date(a.createdAt).getTime() : (a.id ? parseInt(a.id.replace(/\D/g, '')) || 0 : 0));
    const timeB = b.updatedAt ? new Date(b.updatedAt).getTime() : (b.createdAt ? new Date(b.createdAt).getTime() : (b.id ? parseInt(b.id.replace(/\D/g, '')) || 0 : 0));
    return timeB - timeA;
  });

  const activeProducts = activeProductsList;
  const deletedProducts = deletedProductsList;

  // Dynamic Pagination State (10 / 20 / 50 / 100 items per page)
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const totalPages = Math.max(1, Math.ceil(displayedProducts.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedProducts = displayedProducts.slice((safeCurrentPage - 1) * pageSize, safeCurrentPage * pageSize);

  const handleOpenAddModal = () => {
    if (onEditProductFullPage) {
      onEditProductFullPage(null);
    } else {
      setEditingProduct(null);
      setIsProductModalOpen(true);
    }
  };

  const handleOpenEditModal = (product: Product) => {
    if (onEditProductFullPage) {
      onEditProductFullPage(product);
    } else {
      setEditingProduct(product);
      setIsProductModalOpen(true);
    }
  };

  const handleSaveProduct = async (product: Product) => {
    const exists = products.some((p) => p.id === product.id);
    const result = exists
      ? await updateProduct(product.id, product)
      : await addProduct(product);
    return result;
  };

  const handleVisualWorkspaceClick = (product: Product) => {
    if (onEditTemplate) {
      onEditTemplate(product);
    } else if (onOpenTemplateEditor) {
      onOpenTemplateEditor(product);
    } else if (onOpenVisualEditor) {
      onOpenVisualEditor(product);
    }
  };

  const toggleBestseller = (id: string, currentVal?: boolean) => {
    updateProduct(id, { bestseller: !currentVal });
  };

  const toggleOnSale = (id: string, currentVal?: boolean) => {
    updateProduct(id, { onSale: !currentVal });
  };

  return (
    <div className="space-y-6 font-sans select-none">
      
      {/* Frame Catalog Single-Row Interactive Toolbar Container */}
      <div className="p-4 bg-white dark:bg-[#15112B] rounded-2xl border border-[#F3D5E8] dark:border-slate-700/80 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Active vs Recycle Bin Pill Toggle */}
          <div className="flex items-center bg-[#FFF5FA] dark:bg-[#1D173A] p-1 rounded-xl border border-[#F3D5E8] dark:border-slate-700/80">
            <button
              type="button"
              onClick={() => {
                setViewMode('active');
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                viewMode === 'active'
                  ? 'bg-[#3B82F6] text-white shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Active Frames ({activeProducts.length})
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
              <Trash2 className="w-3.5 h-3.5" /> Frames Recycle Bin ({deletedProducts.length})
            </button>
          </div>

          {/* Middle & Right: Search Box, Category Filter, Categories Manager, Add Product */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input (supports 6-digit ID, title, category) */}
            <div className="relative min-w-[190px]">
              <input
                type="text"
                placeholder="Search 6-digit ID or Title..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-8 pr-3 py-2 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-slate-700/80 rounded-xl text-xs text-[#160E4B] dark:text-white placeholder-gray-400 focus:outline-none focus:border-[#3B82F6] font-medium w-48 sm:w-56 shadow-xs"
              />
              <span className="absolute left-2.5 top-2.5 text-gray-400 text-xs">🔍</span>
            </div>

            {/* Category Filter Dropdown */}
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter frames by category"
              className="px-3 py-2 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-slate-700/80 rounded-xl text-xs text-[#160E4B] dark:text-white font-semibold focus:outline-none focus:border-[#3B82F6] cursor-pointer shadow-xs"
            >
              <option value="all">All Categories</option>
              {safeCategories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>

            {/* Category Manager Button */}
            <button
              type="button"
              onClick={() => setIsCategoryModalOpen(true)}
              className="px-3.5 py-2 bg-[#FFF5FA] dark:bg-[#1D173A] hover:bg-[#FEEDF7] dark:hover:bg-slate-700 text-[#160E4B] dark:text-gray-200 font-semibold text-xs rounded-xl border border-[#F3D5E8] dark:border-slate-700/80 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap"
            >
              <FolderPlus className="w-3.5 h-3.5 text-purple-400" /> Categories ({safeCategories.length})
            </button>

            {/* Add Product Button */}
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="px-3.5 py-2 bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold text-xs rounded-xl border border-[#3B82F6] transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Add Frame Product
            </button>

            {/* Restore All button (only visible when viewing Recycle Bin) */}
            {viewMode === 'recycleBin' && deletedProducts.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (confirm(`Restore all ${deletedProducts.length} frame products from Recycle Bin back to Active Frames?`)) {
                    restoreAllProducts();
                    setViewMode('active');
                  }
                }}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                title="Restore all soft-deleted frames back to active catalog"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restore All ({deletedProducts.length})
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Frame Catalog Table */}
      {viewMode === 'active' && activeProducts.length === 0 ? (
        <NoProductsFound isAdmin onOpenAddProduct={handleOpenAddModal} />
      ) : viewMode === 'recycleBin' && deletedProducts.length === 0 ? (
        <div className="bg-white dark:bg-[#15112B] rounded-2xl border border-[#F3D5E8] dark:border-slate-700/80 p-12 text-center">
          <Trash2 className="w-12 h-12 text-gray-500 mx-auto mb-3" />
          <h3 className="text-base font-bold text-[#160E4B] dark:text-white">Frames Recycle Bin is Empty</h3>
          <p className="text-xs text-gray-400 mt-1">No soft-deleted frame products found in your catalog.</p>
        </div>
      ) : (
        <div className="dark:bg-zinc-900/40 bg-white rounded-xl border dark:border-zinc-800 border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="dark:bg-zinc-900 bg-slate-100 dark:text-zinc-400 text-slate-600 text-[11px] font-medium uppercase tracking-wider border-b dark:border-zinc-800 border-slate-200">
                <tr>
                  <th className="px-5 py-3.5 w-[88px]">Poster</th>
                  <th className="px-5 py-3.5">Product Title &amp; ID</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Inventory Stock</th>
                  <th className="px-5 py-3.5 text-left">Actions</th>
                </tr>
              </thead>
            <tbody className="divide-y dark:divide-zinc-800/60 divide-slate-200 font-medium">
              {paginatedProducts.map((product) => {
                if (!product) return null;
                const posterSrc =
                  (product.baseImageUrl && !product.baseImageUrl.includes('[COMPRESSED_FIRESTORE_PREVIEW]') && product.baseImageUrl.length > 50 ? product.baseImageUrl : null) ||
                  (product.thumbnail && !product.thumbnail.includes('[COMPRESSED_FIRESTORE_PREVIEW]') && product.thumbnail.length > 50 ? product.thumbnail : null) ||
                  (product.images && product.images[0] && product.images[0].length > 50 ? product.images[0] : null) ||
                  ((product as any).templateConfig?.cleanBaseImageUrl && (product as any).templateConfig.cleanBaseImageUrl.length > 50 ? (product as any).templateConfig.cleanBaseImageUrl : null) ||
                  ((product as any).templateConfig?.baseImageUrl && (product as any).templateConfig.baseImageUrl.length > 50 ? (product as any).templateConfig.baseImageUrl : null) ||
                  'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=800&q=80';
                const priceVal = (product as any).price || (product.sizes && product.sizes[0] ? product.sizes[0].price : 699);
                const origVal = product.sizes && product.sizes[0] ? product.sizes[0].originalPrice : null;
                const catName = product.categoryLabel || product.category || 'Custom Frame';
                const stockQty = product.stockQuantity !== undefined ? product.stockQuantity : 50;
                const displayProductId = `#${getShortProductId(product)}`;

                return (
                  <tr key={product.id} className="dark:hover:bg-zinc-900/60 hover:bg-slate-50 transition-colors dark:text-zinc-200 text-slate-800">
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => setZoomedProduct(product)}
                        title="Click to zoom preview"
                        className="group relative w-12 h-16 rounded-lg overflow-hidden border dark:border-zinc-700 border-pink-200 bg-slate-100 shrink-0 cursor-zoom-in block hover:ring-2 hover:ring-[#F82BA9] transition-all"
                      >
                        <ProductFrameDisplay
                          product={product}
                          className="!border-0 !shadow-none !rounded-md w-full h-full pointer-events-none"
                        />
                        <span className="absolute inset-0 bg-black/0 group-hover:bg-black/35 flex items-center justify-center transition-colors">
                          <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                        </span>
                      </button>
                    </td>

                    <td className="px-5 py-4">
                      <div className="space-y-1">
                        <h4 className="font-semibold dark:text-zinc-100 text-slate-900 text-xs">{product.title}</h4>
                        <div className="flex items-center gap-2">
                          <span
                            title={`Full ID: ${product.id}`}
                            className="px-2 py-0.5 bg-purple-500/10 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 font-mono font-bold text-[10.5px] rounded-md border border-purple-500/30 tracking-wider"
                          >
                            {displayProductId}
                          </span>
                        </div>
                        {product.images && product.images.length > 1 && (
                          <span className="text-[10px] dark:text-zinc-400 text-slate-500 block font-normal">📸 {product.images.length} Angle Photos</span>
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="px-2.5 py-1 rounded-md dark:bg-zinc-950 bg-slate-100 dark:text-zinc-300 text-slate-700 font-medium text-[11px] border dark:border-zinc-800 border-slate-200 inline-block">
                        {catName}
                      </span>
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="font-extrabold text-emerald-500 dark:text-emerald-400 text-sm">
                        ₹{priceVal}.00
                      </div>
                      {origVal && (
                        <div className="text-[10px] text-gray-400 line-through font-mono">
                          ₹{origVal}.00
                        </div>
                      )}
                    </td>

                    {/* Stock Inventory & Log Column */}
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-extrabold ${
                          stockQty > 10 ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-500 dark:text-rose-400 border border-rose-500/20'
                        }`}>
                          {stockQty} Units
                        </span>

                        <button
                          onClick={() => setSelectedStockProduct(product)}
                          className="p-1.5 bg-[#FFF5FA] dark:bg-[#1D173A] hover:bg-[#FEEDF7] dark:hover:bg-slate-700 text-[#F82BA9] dark:text-purple-400 rounded-lg border border-[#F3D5E8] dark:border-slate-700/80 transition-colors cursor-pointer"
                          title="View Stock Audit Log & Restock"
                        >
                          <History className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-left whitespace-nowrap">
                      <div className="flex items-center justify-start gap-2.5 flex-nowrap">
                        {viewMode === 'recycleBin' ? (
                          <>
                            <button
                              onClick={() => restoreProduct(product.id)}
                              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                            >
                              <RotateCcw className="w-3.5 h-3.5" /> Restore
                            </button>

                            <button
                              onClick={() => {
                                if (confirm(`Permanently delete "${product.title}" from Cloud Firestore database? This action cannot be undone.`)) {
                                  permanentDeleteProduct(product.id);
                                }
                              }}
                              className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Permanent Delete
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => {
                                const url = `${window.location.origin}/?product=${product.id}`;
                                navigator.clipboard.writeText(url);
                                setCopiedAdLinkId(product.id);
                                setTimeout(() => setCopiedAdLinkId(null), 3000);
                              }}
                              className={`px-3 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 shadow-xs ${
                                copiedAdLinkId === product.id
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                              }`}
                              title="Copy shareable link for Instagram & Facebook Ads"
                            >
                              {copiedAdLinkId === product.id ? 'Copied ✓' : 'Copy 🔗'}
                            </button>

                            <button
                              onClick={() => handleDuplicateProduct(product)}
                              disabled={duplicatingId === product.id}
                              className="px-3 py-2 bg-[#0EA5E9] hover:bg-[#0284C7] disabled:opacity-60 text-white font-extrabold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                              title="Duplicate this frame (creates an exact copy with 'Copy' in its name)"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span>{duplicatingId === product.id ? 'Copying...' : 'Duplicate'}</span>
                            </button>

                            <button
                              onClick={() => handleVisualWorkspaceClick(product)}
                              className="px-3.5 py-2 bg-[#9333EA] hover:bg-purple-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                            >
                              <Sliders className="w-3.5 h-3.5" /> Visual Workspace
                            </button>

                            <button
                              onClick={() => handleOpenEditModal(product)}
                              className="px-3.5 py-2 bg-[#FFF5FA] dark:bg-[#1D173A] hover:bg-[#FEEDF7] dark:hover:bg-slate-700 text-[#160E4B] dark:text-white font-bold text-xs rounded-xl border border-[#F3D5E8] dark:border-slate-700/80 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <Edit2 className="w-3.5 h-3.5 text-[#F82BA9] dark:text-[#3B82F6]" /> Edit Details
                            </button>

                            <button
                              onClick={() => softDeleteProduct(product.id)}
                              className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-500/10 rounded-xl transition-colors cursor-pointer"
                              title="Move to Recycle Bin"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Dynamic Pagination & Items Per Page Controls (10 / 20 / 50 / 100) */}
      {displayedProducts.length > 0 && (
        <div className="p-4 bg-white dark:bg-[#15112B] rounded-2xl border border-[#F3D5E8] dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-4 font-bold text-xs text-[#54595F] dark:text-gray-300">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 dark:text-slate-400">Show:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              aria-label="Items per page"
              className="px-2.5 py-1.5 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-slate-700/80 rounded-lg text-[#160E4B] dark:text-white font-bold cursor-pointer focus:outline-none focus:border-[#3B82F6]"
            >
              {[10, 20, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size} per page
                </option>
              ))}
            </select>
            <span className="text-slate-400 font-medium pl-1">
              ({displayedProducts.length} total)
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              disabled={safeCurrentPage === 1}
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              className="px-3.5 py-2 bg-[#FFF5FA] dark:bg-[#1D173A] hover:bg-[#FEEDF7] dark:hover:bg-slate-700 text-[#160E4B] dark:text-slate-200 rounded-xl border border-[#F3D5E8] dark:border-slate-700/80 transition-all flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>

            <span className="text-gray-400">
              Page <strong className="text-[#160E4B] dark:text-white">{safeCurrentPage}</strong> of <strong className="text-[#160E4B] dark:text-white">{totalPages}</strong>
            </span>

            <button
              disabled={safeCurrentPage === totalPages}
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              className="px-3.5 py-2 bg-[#FFF5FA] dark:bg-[#1D173A] hover:bg-[#FEEDF7] dark:hover:bg-slate-700 text-[#160E4B] dark:text-slate-200 rounded-xl border border-[#F3D5E8] dark:border-slate-700/80 transition-all flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit Frame Product Modal */}
      <AdminProductListingModal
        isOpen={isProductModalOpen}
        editingProduct={editingProduct}
        onClose={() => setIsProductModalOpen(false)}
        onSaveProduct={handleSaveProduct}
      />

      {/* Category Manager Desk Modal */}
      <AdminCategoryManager
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        categories={categories}
        products={products}
        onAddCategory={addCategory}
        onUpdateCategory={updateCategory}
        onDeleteCategory={deleteCategory}
      />

      {/* Recycle Bin Modal */}
      <AdminRecycleBinModal
        isOpen={isRecycleBinOpen}
        onClose={() => setIsRecycleBinOpen(false)}
        deletedProducts={deletedProducts}
        onRestoreProduct={restoreProduct}
        onPermanentDeleteProduct={permanentDeleteProduct}
      />

      {/* Stock Audit & Restock Report Modal (uses live product from store for real-time updates) */}
      <AdminStockAuditModal
        isOpen={!!selectedStockProduct}
        onClose={() => setSelectedStockProduct(null)}
        product={
          selectedStockProduct
            ? safeProducts.find((p) => p.id === selectedStockProduct.id) || selectedStockProduct
            : null
        }
        onUpdateStock={updateStockQuantity}
      />

      {/* Click-to-Zoom Frame Lightbox Modal */}
      {zoomedProduct && (
        <div
          onClick={() => setZoomedProduct(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs font-jost animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white dark:bg-[#161033] rounded-3xl p-5 sm:p-6 max-w-lg w-full shadow-2xl border border-[#F3D5E8] dark:border-[#2C2358] space-y-4"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#F3D5E8] dark:border-[#2C2358] pb-3">
              <div className="min-w-0">
                <h3 className="font-playfair font-bold text-lg text-[#160E4B] dark:text-white truncate">
                  {zoomedProduct.title}
                </h3>
                <p className="text-xs text-[#54595F] dark:text-slate-400">
                  #{getShortProductId(zoomedProduct)} • {zoomedProduct.categoryLabel || zoomedProduct.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setZoomedProduct(null)}
                aria-label="Close zoom preview"
                className="p-2 rounded-full bg-[#FFF5FA] dark:bg-[#241B52] hover:bg-rose-100 dark:hover:bg-rose-500/20 text-[#160E4B] dark:text-white hover:text-rose-600 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="w-full max-h-[68vh] flex items-center justify-center bg-[#FFF5FA] dark:bg-[#140F30] rounded-2xl p-4 overflow-hidden">
              <div className="w-full max-w-[340px] flex items-center justify-center">
                <ProductFrameDisplay product={zoomedProduct} fitContainer />
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
