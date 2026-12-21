import React, { useState, useEffect } from 'react';
import { Product } from '../../types';
import { PhotoSlotConfig, TextZoneConfig, UniversalFrameTemplate } from '../../types/template';
import { useCartStore } from '../../store/useCartStore';
import { Upload, Sparkles, X, Check, Image as ImageIcon, Loader2, Trash2, Plus, Package, Link2 } from 'lucide-react';
import { compressImageBase64 } from '../../utils/imageCompressor';
import { firebaseCloudDb } from '../../config/firebase';

interface AdminProductListingModalProps {
  isOpen: boolean;
  editingProduct?: Product | null;
  onClose: () => void;
  onSaveProduct: (newProduct: Product) => void;
}

export const AdminProductListingModal: React.FC<AdminProductListingModalProps> = ({
  isOpen,
  editingProduct,
  onClose,
  onSaveProduct,
}) => {
  const { categories } = useCartStore();

  const [title, setTitle] = useState<string>('');
  const [productId, setProductId] = useState<string>('');
  const [category, setCategory] = useState<string>('baby-birth-frame');
  const [price, setPrice] = useState<number>(699);
  const [originalPrice, setOriginalPrice] = useState<number>(999);
  const [stockQuantity, setStockQuantity] = useState<number>(50);
  const [uploadedPosterUrl, setUploadedPosterUrl] = useState<string | null>(null);
  const [angleImages, setAngleImages] = useState<string[]>([]);
  const [isCompressing, setIsCompressing] = useState<boolean>(false);

  const [linkedFrameTemplateId, setLinkedFrameTemplateId] = useState<string>('');
  const [availableTemplates, setAvailableTemplates] = useState<UniversalFrameTemplate[]>([]);

  const [detectedPhotoSlots, setDetectedPhotoSlots] = useState<PhotoSlotConfig[]>([]);
  const [detectedTextZones, setDetectedTextZones] = useState<TextZoneConfig[]>([]);
  const [allowedPaymentModes, setAllowedPaymentModes] = useState<('Prepaid' | 'COD' | 'GoQuick50')[]>(['Prepaid', 'COD', 'GoQuick50']);

  useEffect(() => {
    const loadTemplates = async () => {
      try {
        const tmpls = await firebaseCloudDb.getCollection<UniversalFrameTemplate>('universal_templates');
        if (Array.isArray(tmpls)) {
          setAvailableTemplates(tmpls.filter((t) => (t.status || 'published') === 'published'));
        }
      } catch (err) {
        console.warn('Failed to load templates:', err);
      }
    };
    if (isOpen) {
      loadTemplates();
    }
  }, [isOpen]);

  useEffect(() => {
    if (editingProduct) {
      setTitle(editingProduct.title || '');
      setProductId(editingProduct.productId || `PRD-${Math.floor(1000 + Math.random() * 9000)}`);
      const matchCat = categories.find((c) => c.slug === editingProduct.category || c.id === editingProduct.category)
        || categories.find((c) => c.name.toLowerCase() === (editingProduct.categoryLabel || '').toLowerCase());
      setCategory(matchCat ? matchCat.slug : (editingProduct.category || categories[0]?.slug || 'baby-birth-frame'));
      setPrice(editingProduct.sizes?.[0]?.price || 699);
      setOriginalPrice(editingProduct.sizes?.[0]?.originalPrice || 999);
      setStockQuantity(editingProduct.stockQuantity !== undefined ? editingProduct.stockQuantity : 50);
      setUploadedPosterUrl(editingProduct.thumbnail || null);
      setAngleImages(editingProduct.images && editingProduct.images.length > 0 ? editingProduct.images : (editingProduct.thumbnail ? [editingProduct.thumbnail] : []));
      setDetectedPhotoSlots(editingProduct.photoSlots || []);
      setDetectedTextZones(editingProduct.textZones || []);
      setAllowedPaymentModes(editingProduct.allowedPaymentModes || ['Prepaid', 'COD', 'GoQuick50']);
      setLinkedFrameTemplateId(editingProduct.linkedFrameTemplateId || '');
    } else {
      setTitle('');
      setProductId(`PRD-${Math.floor(1000 + Math.random() * 9000)}`);
      setCategory(categories[0]?.slug || 'baby-birth-frame');
      setPrice(699);
      setOriginalPrice(999);
      setStockQuantity(50);
      setUploadedPosterUrl(null);
      setAngleImages([]);
      setDetectedPhotoSlots([]);
      setDetectedTextZones([]);
      setAllowedPaymentModes(['Prepaid', 'COD', 'GoQuick50']);
      setLinkedFrameTemplateId('');
    }
  }, [editingProduct, isOpen, categories]);

  if (!isOpen) return null;

  // Single Main Upload or Add Extra Angle Image
  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsCompressing(true);
      const reader = new FileReader();
      reader.onload = async (evt) => {
        const rawImgUrl = evt.target?.result as string;
        const compressedUrl = await compressImageBase64(rawImgUrl, 600, 0.75);
        
        if (!uploadedPosterUrl) {
          setUploadedPosterUrl(compressedUrl);
        }
        
        setAngleImages((prev) => [...prev, compressedUrl]);
        setIsCompressing(false);

        if (detectedPhotoSlots.length === 0) {
          setDetectedPhotoSlots([
            {
              id: 'photo-1',
              label: 'Photo Slot 1',
              shape: 'rectangle',
              x: 21,
              y: 30,
              width: 32,
              height: 38,
              defaultPhotoUrl: '',
            },
            {
              id: 'photo-2',
              label: 'Photo Slot 2',
              shape: 'rectangle',
              x: 79,
              y: 30,
              width: 32,
              height: 38,
              defaultPhotoUrl: '',
            },
          ]);

          setDetectedTextZones([
            {
              id: 'text-1',
              label: 'Main Name / Title',
              defaultText: title || 'Rashmiranjan & Nikita',
              fontFamily: 'Playfair Display',
              fontSize: 24,
              color: '#3C187B',
              x: 50,
              y: 12,
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveAngleImage = (index: number) => {
    const updated = angleImages.filter((_, i) => i !== index);
    setAngleImages(updated);
    if (updated.length > 0) {
      setUploadedPosterUrl(updated[0]);
    } else {
      setUploadedPosterUrl(null);
    }
  };

  const handleSelectTemplate = (templateId: string) => {
    setLinkedFrameTemplateId(templateId);
    if (!templateId) return;
    const selected = availableTemplates.find((t) => t.id === templateId);
    if (!selected) return;

    if (selected.cleanBaseImageUrl || selected.baseImageUrl) {
      setUploadedPosterUrl(selected.cleanBaseImageUrl || selected.baseImageUrl);
      setAngleImages([selected.cleanBaseImageUrl || selected.baseImageUrl]);
    }
    if (selected.photoSlots) {
      setDetectedPhotoSlots(selected.photoSlots);
    }
    if (selected.textZones) {
      setDetectedTextZones(selected.textZones);
    }
    if (!title && selected.title) {
      setTitle(selected.title);
    }
  };

  const handleSave = () => {
    if (!title.trim()) {
      alert('Please enter a product title!');
      return;
    }

    const defaultImg = uploadedPosterUrl || angleImages[0] || 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=800&q=80';
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const selectedCategoryObj = categories.find((c) => c.slug === category || c.id === category);
    const categoryLabel = selectedCategoryObj ? selectedCategoryObj.name : 'Custom Photo Frame';
    const finalCategory = selectedCategoryObj ? selectedCategoryObj.slug : category;

    const finalImages = angleImages.length > 0 ? angleImages : [defaultImg];

    const newProd: Product = {
      id: editingProduct?.id || `prod-${Date.now()}`,
      productId: productId.trim() || `PRD-${Math.floor(1000 + Math.random() * 9000)}`,
      slug,
      title: title.trim(),
      subtitle: `${categoryLabel} Gift Frame`,
      category: finalCategory,
      categoryLabel,
      rating: editingProduct?.rating || 4.9,
      reviewsCount: editingProduct?.reviewsCount || 128,
      thumbnail: defaultImg,
      baseImageUrl: defaultImg,
      images: finalImages,
      stockQuantity,
      description: editingProduct?.description || `High resolution custom printed memory frame for ${title}. Includes glossy lamination and premium frame border.`,
      features: editingProduct?.features || [
        'Premium HD Photo Printing',
        'Glossy Scratch-proof Lamination',
        'High-density Synthetic Frame Wood',
        'Pre-fitted Wall Mount Hooks',
      ],
      linkedFrameTemplateId: linkedFrameTemplateId || undefined,
      photoSlots: detectedPhotoSlots.length > 0 ? detectedPhotoSlots : (availableTemplates.find((t) => t.id === linkedFrameTemplateId)?.photoSlots || []),
      textZones: detectedTextZones.length > 0 ? detectedTextZones : (availableTemplates.find((t) => t.id === linkedFrameTemplateId)?.textZones || []),
      ...(availableTemplates.find((t) => t.id === linkedFrameTemplateId) ? { templateConfig: availableTemplates.find((t) => t.id === linkedFrameTemplateId) } : {}),
      image: defaultImg,
      sizes: [
        {
          id: 'size-a4',
          name: 'A4 Size (8 x 12 in)',
          dimensions: '8 x 12 inches',
          price,
          originalPrice,
          discountPercentage: Math.round(((originalPrice - price) / originalPrice) * 100),
        },
        {
          id: 'size-a3',
          name: 'A3 Size (12 x 18 in)',
          dimensions: '12 x 18 inches',
          price: Math.round(price * 1.4),
          originalPrice: Math.round(originalPrice * 1.4),
          discountPercentage: Math.round(((originalPrice - price) / originalPrice) * 100),
        },
      ],
      frames: [
        {
          id: 'frame-black',
          name: 'Solid Synthetic Black Wood',
          borderStyle: 'solid',
          frameColor: '#000000',
          borderColorClass: 'border-black',
        },
      ],
      allowedPaymentModes,
      isDeleted: false,
      updatedAt: new Date().toISOString(),
    };

    onSaveProduct(newProd);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-jost animate-in fade-in duration-200">
      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-4xl p-6 shadow-2xl relative my-8 text-zinc-100 max-h-[90vh] overflow-y-auto">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-6">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-purple-900/30 text-purple-400 rounded-xl border border-purple-500/20">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100">
                {editingProduct ? 'Edit Frame Product' : 'Add New Frame Product'}
              </h2>
              <p className="text-xs text-zinc-400">Configure photo print listing details and multi-angle previews</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-zinc-100 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Form Inputs (6 Cols) */}
          <div className="lg:col-span-6 space-y-4 text-xs">
            
            {/* Smart Frame Template Linking */}
            {availableTemplates.length > 0 && (
              <div className="p-3 bg-purple-950/30 border border-purple-500/30 rounded-xl space-y-1.5">
                <label className="text-xs font-bold text-[#3C187B] dark:text-purple-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-pink-400" />
                  <span>Link Universal Template (Optional) :</span>
                </label>
                <select
                  value={linkedFrameTemplateId}
                  onChange={(e) => handleSelectTemplate(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-900 border border-purple-500/40 rounded-lg text-[#160E4B] dark:text-purple-200 text-xs font-bold focus:outline-none cursor-pointer"
                >
                  <option value="">-- No Template Linked --</option>
                  {availableTemplates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.photoSlots?.length || 0} Slots, {t.textZones?.length || 0} Texts)
                    </option>
                  ))}
                </select>
              </div>
            )}
            
            <div className="grid grid-cols-12 gap-3">
              <div className="col-span-4 space-y-1.5">
                <label className="text-xs font-semibold text-[#3C187B] dark:text-purple-300 block">Product ID / SKU :</label>
                <input
                  type="text"
                  placeholder="e.g. PRD-1004"
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-900 border border-purple-500/40 rounded-lg text-[#160E4B] dark:text-purple-200 text-xs font-mono font-bold focus:outline-none focus:border-purple-400 transition-colors"
                />
              </div>

              <div className="col-span-8 space-y-1.5">
                <label className="text-xs font-medium text-zinc-300 block">Product Title :</label>
                <input
                  type="text"
                  placeholder="e.g. Personalized Dad Heartbeat Photo Frame"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-100 text-xs focus:outline-none focus:border-zinc-500 font-medium transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300 block">Category :</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-100 text-xs focus:outline-none focus:border-zinc-500 transition-colors"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.icon || '🏷️'} {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[#54595F] dark:text-gray-300">Offer Price (₹) :</label>
                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="w-full px-3 py-2.5 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-slate-700/80 rounded-xl text-white font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[#54595F] dark:text-gray-300">Original Price (₹) :</label>
                <input
                  type="number"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(Number(e.target.value))}
                  className="w-full px-3 py-2.5 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-slate-700/80 rounded-xl text-white font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-emerald-400">Stock Quantity :</label>
                <input
                  type="number"
                  min="0"
                  value={stockQuantity}
                  onChange={(e) => setStockQuantity(Number(e.target.value))}
                  className="w-full px-3 py-2.5 bg-[#FFF5FA] dark:bg-[#1D173A] border border-emerald-500/40 rounded-xl text-emerald-400 font-mono"
                />
              </div>
            </div>

            {/* Admin Frame Payment Method CMS Settings */}
            <div className="p-4 bg-zinc-900 rounded-xl border border-zinc-800 space-y-2">
              <label className="text-xs font-bold text-zinc-200 block">
                💳 Allowed Payment Methods for this Frame Product :
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-medium">
                <label className="flex items-center gap-2 p-2.5 bg-zinc-950 border border-zinc-800 rounded-lg cursor-pointer hover:border-zinc-700 transition-colors">
                  <input
                    type="checkbox"
                    checked={allowedPaymentModes.includes('Prepaid')}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setAllowedPaymentModes([...allowedPaymentModes, 'Prepaid']);
                      } else {
                        setAllowedPaymentModes(allowedPaymentModes.filter((m) => m !== 'Prepaid'));
                      }
                    }}
                    className="accent-pink-500 w-4 h-4 cursor-pointer"
                  />
                  <span className="text-zinc-200 font-bold">Online Prepaid</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 bg-zinc-950 border border-zinc-800 rounded-lg cursor-pointer hover:border-zinc-700 transition-colors">
                  <input
                    type="checkbox"
                    checked={allowedPaymentModes.includes('COD')}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setAllowedPaymentModes([...allowedPaymentModes, 'COD']);
                      } else {
                        setAllowedPaymentModes(allowedPaymentModes.filter((m) => m !== 'COD'));
                      }
                    }}
                    className="accent-pink-500 w-4 h-4 cursor-pointer"
                  />
                  <span className="text-zinc-200 font-bold">Cash on Delivery (COD)</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 bg-zinc-950 border border-zinc-800 rounded-lg cursor-pointer hover:border-zinc-700 transition-colors">
                  <input
                    type="checkbox"
                    checked={allowedPaymentModes.includes('GoQuick50')}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setAllowedPaymentModes([...allowedPaymentModes, 'GoQuick50']);
                      } else {
                        setAllowedPaymentModes(allowedPaymentModes.filter((m) => m !== 'GoQuick50'));
                      }
                    }}
                    className="accent-pink-500 w-4 h-4 cursor-pointer"
                  />
                  <span className="text-purple-400 font-bold">GoQuick ⚡ ₹50 Advance</span>
                </label>
              </div>
            </div>

            {/* Multi-Image Upload & Angle Thumbnails Section */}
            <div className="space-y-2 pt-2 border-t border-[#F3D5E8] dark:border-slate-700/80">
              <div className="flex items-center justify-between">
                <label className="text-[#54595F] dark:text-gray-300 block">Product Angle Photos ({angleImages.length}) :</label>
                <span className="text-[11px] text-pink-400">Upload 4-6 different angles</span>
              </div>

              {/* Upload Button */}
              <label className="w-full py-3 bg-[#2563EB] hover:bg-blue-700 text-[#160E4B] dark:text-white font-bold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer">
                {isCompressing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Compressing Image...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" /> Add Photo Angle Image
                  </>
                )}
                <input type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />
              </label>

              {/* Angle Thumbnails Manager List */}
              {angleImages.length > 0 && (
                <div className="grid grid-cols-4 gap-2 pt-2">
                  {angleImages.map((imgUrl, index) => (
                    <div key={index} className="relative group w-full h-16 rounded-xl overflow-hidden border border-[#F3D5E8] dark:border-slate-700/80 bg-black">
                      <img src={imgUrl} alt={`Angle ${index + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => handleRemoveAngleImage(index)}
                        className="absolute top-1 right-1 p-1 bg-rose-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        title="Remove image"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-black/70 text-[9px] text-white rounded-md font-mono">
                        #{index + 1}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* Right Column: Live Poster & Detection Preview (6 Cols) */}
          <div className="lg:col-span-6 space-y-4">
            <h3 className="text-xs font-extrabold text-[#54595F] dark:text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-[#3B82F6]" /> Active Frame Preview
            </h3>

            <div className="w-full h-64 sm:h-72 rounded-2xl border-2 border-dashed border-[#F3D5E8] dark:border-slate-700/80 bg-[#FFF5FA] dark:bg-[#1D173A] flex items-center justify-center overflow-hidden relative shadow-inner">
              {uploadedPosterUrl ? (
                <img src={uploadedPosterUrl} alt="Preview" className="w-full h-full object-contain" />
              ) : (
                <div className="text-center p-6 text-gray-500 space-y-2">
                  <ImageIcon className="w-12 h-12 mx-auto text-gray-600" />
                  <p className="text-xs font-bold">No photo uploaded yet</p>
                  <p className="text-[11px]">Upload artwork to generate multi-angle preview</p>
                </div>
              )}
            </div>

            {/* Smart Detection Info */}
            <div className="p-4 bg-[#FFF5FA] dark:bg-[#1D173A] rounded-2xl border border-[#F3D5E8] dark:border-slate-700/80 space-y-2 text-xs">
              <h4 className="font-extrabold text-[#160E4B] dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-400" /> Frame Customization Setup
              </h4>
              <p className="text-[11px] text-gray-400 leading-relaxed">
                Photo slots and text zones are auto-configured. You can customize visual placements inside <strong className="text-purple-400">Visual Workspace</strong> anytime.
              </p>
            </div>
          </div>

        </div>

        {/* Modal Actions Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-[#F3D5E8] dark:border-slate-700/80 pt-4">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-[#FFF5FA] dark:bg-[#1D173A] hover:bg-[#262E4A] text-[#54595F] dark:text-gray-300 font-bold text-xs rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-6 py-2.5 bg-[#3B82F6] hover:bg-blue-600 text-white font-extrabold text-xs rounded-xl shadow-lg transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-4 h-4" /> Save Frame Product
          </button>
        </div>

      </div>
    </div>
  );
};
