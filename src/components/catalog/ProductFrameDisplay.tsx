import React, { useEffect, useMemo, useState } from 'react';
import { Product } from '../../types';
import { PhotoSlotConfig, TextZoneConfig, UniversalFrameTemplate } from '../../types/template';
import { getFrameShapeStyles } from '../../utils/shapeStyles';
import { InteractiveCalendarZone } from '../customizer/InteractiveCalendarZone';
import { renderFrameComposite } from '../../lib/renderFrameComposite';
import { firebaseCloudDb } from '../../config/firebase';

interface ProductFrameDisplayProps {
  product: Product;
  customTextValues?: Record<string, string>;
  customPhotoValues?: Record<string, string>;
  className?: string;
  fontScale?: number;
  fitContainer?: boolean;
}

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=800&q=80';

// Module-level caches so cards render instantly when navigating Home <-> Shop
const compositeCache = new Map<string, string>();
const linkedTemplateCache = new Map<string, UniversalFrameTemplate | null>();
const pendingTemplateFetches = new Map<string, Promise<UniversalFrameTemplate | null>>();

export function invalidateProductFrameCache(productId?: string, linkedTemplateId?: string) {
  if (linkedTemplateId) {
    linkedTemplateCache.delete(linkedTemplateId);
    pendingTemplateFetches.delete(linkedTemplateId);
  }
  if (productId) {
    for (const key of Array.from(compositeCache.keys())) {
      if (key.startsWith(`${productId}__`)) {
        compositeCache.delete(key);
      }
    }
  } else {
    compositeCache.clear();
    linkedTemplateCache.clear();
  }
}

function getValidImg(url?: string | null): string | null {
  if (!url) return null;
  if (url.includes('[COMPRESSED_FIRESTORE_PREVIEW]')) return null;
  return url.length > 50 || url.startsWith('http') || url.startsWith('/') ? url : null;
}

function buildEffectiveTemplate(
  product: Product,
  fetchedTemplate: UniversalFrameTemplate | null
): UniversalFrameTemplate | null {
  const embedded =
    (product as any).frameTemplate ||
    (product as any).universalTemplateConfig ||
    (product as any).templateConfig ||
    null;

  const source = fetchedTemplate || embedded;

  const photoSlots: PhotoSlotConfig[] =
    (fetchedTemplate?.photoSlots && fetchedTemplate.photoSlots.length > 0
      ? fetchedTemplate.photoSlots
      : null) ||
    (product.photoSlots && product.photoSlots.length > 0 ? product.photoSlots : null) ||
    (embedded?.photoSlots && embedded.photoSlots.length > 0 ? embedded.photoSlots : null) ||
    [];

  const textZones: TextZoneConfig[] =
    (fetchedTemplate?.textZones && fetchedTemplate.textZones.length > 0
      ? fetchedTemplate.textZones
      : null) ||
    (product.textZones && product.textZones.length > 0 ? product.textZones : null) ||
    (embedded?.textZones && embedded.textZones.length > 0 ? embedded.textZones : null) ||
    [];

  const artworkLayers =
    (fetchedTemplate?.artworkLayers && fetchedTemplate.artworkLayers.length > 0
      ? fetchedTemplate.artworkLayers
      : null) ||
    (product.artworkLayers && product.artworkLayers.length > 0 ? product.artworkLayers : null) ||
    (embedded?.artworkLayers && embedded.artworkLayers.length > 0 ? embedded.artworkLayers : null) ||
    undefined;

  const cleanBase =
    getValidImg(fetchedTemplate?.cleanBaseImageUrl) ||
    getValidImg((product as any).cleanBaseImageUrl) ||
    getValidImg(embedded?.cleanBaseImageUrl) ||
    '';

  const baseImageUrl =
    cleanBase ||
    getValidImg(fetchedTemplate?.baseImageUrl) ||
    getValidImg(product.baseImageUrl) ||
    getValidImg(embedded?.baseImageUrl) ||
    getValidImg(product.images?.[0]) ||
    getValidImg(product.thumbnail) ||
    '';

  if (!baseImageUrl && (!artworkLayers || artworkLayers.length === 0)) {
    return null;
  }

  return {
    id: source?.id || product.linkedFrameTemplateId || `tmpl-${product.id}`,
    productId: product.id,
    title: source?.title || product.title || 'Custom Frame',
    category: source?.category || product.category || 'all',
    basePrice: source?.basePrice || product.sizes?.[0]?.price || 699,
    originalPrice: source?.originalPrice || product.sizes?.[0]?.originalPrice || 999,
    baseImageUrl,
    cleanBaseImageUrl: cleanBase || undefined,
    artworkLayers,
    photoSlots,
    textZones,
    documentDimensions:
      fetchedTemplate?.documentDimensions ||
      (product as any)?.documentDimensions ||
      embedded?.documentDimensions,
    updatedAt: fetchedTemplate?.updatedAt || product.updatedAt || embedded?.updatedAt,
  };
}

function makeCompositeCacheKey(
  product: Product,
  template: UniversalFrameTemplate,
  customPhotoValues: Record<string, string>,
  customTextValues: Record<string, string>
): string {
  const photosKey = Object.keys(customPhotoValues)
    .sort()
    .map((k) => `${k}:${customPhotoValues[k]?.slice(-24) || ''}`)
    .join('|');
  const textsKey = Object.keys(customTextValues)
    .sort()
    .map((k) => `${k}:${customTextValues[k] || ''}`)
    .join('|');
  const slotsSig = (template.photoSlots || [])
    .map((s) => `${s.id}:${s.x}:${s.y}:${s.width}:${s.height}:${s.shapeId || ''}:${s.defaultPhotoUrl?.slice(-18) || ''}`)
    .join(';');
  const zonesSig = (template.textZones || [])
    .map((z) => `${z.id}:${z.x}:${z.y}:${z.fontSize || ''}:${z.fontWeight || ''}:${z.fontStyle || ''}:${z.textDecoration || ''}:${z.color || ''}:${z.defaultValue || ''}`)
    .join(';');
  const artSig = (template.artworkLayers || [])
    .map((a) => `${a.id}:${a.zIndex ?? 0}:${a.x ?? ''}:${a.y ?? ''}:${a.scale ?? ''}:${a.imageUrl?.slice(-18) || ''}`)
    .join(';');

  return `${product.id}__${template.updatedAt || ''}__${template.baseImageUrl?.slice(-24) || ''}__${slotsSig}__${zonesSig}__${artSig}__${photosKey}__${textsKey}`;
}

export const ProductFrameDisplay: React.FC<ProductFrameDisplayProps> = ({
  product,
  customTextValues = {},
  customPhotoValues = {},
  className = '',
  fontScale = 0.42,
  fitContainer = false,
}) => {
  const linkedId = product?.linkedFrameTemplateId;
  const hasInlineLayers = Boolean(
    product &&
      ((product.photoSlots && product.photoSlots.length > 0) ||
        (product.textZones && product.textZones.length > 0) ||
        (product.artworkLayers && product.artworkLayers.length > 0))
  );

  const [fetchedTemplate, setFetchedTemplate] = useState<UniversalFrameTemplate | null>(() => {
    if (!linkedId) return null;
    return linkedTemplateCache.get(linkedId) ?? null;
  });

  // Fetch linked template from Firestore if not already cached so Visual Editor updates always reflect
  useEffect(() => {
    if (!linkedId) {
      setFetchedTemplate(null);
      return;
    }

    if (linkedTemplateCache.has(linkedId)) {
      const cached = linkedTemplateCache.get(linkedId) ?? null;
      setFetchedTemplate(cached);
      return;
    }

    let isMounted = true;
    let fetchPromise = pendingTemplateFetches.get(linkedId);
    if (!fetchPromise) {
      fetchPromise = firebaseCloudDb
        .getDocument<UniversalFrameTemplate>('universal_templates', linkedId)
        .then((tmpl) => {
          const resolved = tmpl || null;
          linkedTemplateCache.set(linkedId, resolved);
          pendingTemplateFetches.delete(linkedId);
          return resolved;
        })
        .catch(() => {
          linkedTemplateCache.set(linkedId, null);
          pendingTemplateFetches.delete(linkedId);
          return null;
        });
      pendingTemplateFetches.set(linkedId, fetchPromise);
    }

    fetchPromise.then((tmpl) => {
      if (isMounted) setFetchedTemplate(tmpl);
    });

    return () => {
      isMounted = false;
    };
  }, [linkedId, hasInlineLayers, product?.updatedAt]);

  const effectiveTemplate = useMemo(
    () => (product ? buildEffectiveTemplate(product, fetchedTemplate) : null),
    [product, fetchedTemplate]
  );

  // Check if product already has a real baked composite preview thumbnail saved from Visual Editor
  const hasBakedThumbnail = useMemo(() => {
    if (!product) return false;
    const thumb = getValidImg(product.thumbnail);
    const base = getValidImg(product.baseImageUrl);
    const clean = getValidImg((product as any).cleanBaseImageUrl);
    if (!thumb) return false;
    if (thumb.includes('composite_preview')) return true;
    return Boolean((base && thumb !== base) || (clean && thumb !== clean));
  }, [product]);

  const shouldComposite = useMemo(() => {
    if (!effectiveTemplate) return false;
    const hasCustomInputs =
      Object.keys(customPhotoValues).length > 0 || Object.keys(customTextValues).length > 0;
    if (hasBakedThumbnail && !hasCustomInputs) return false;
    const hasSlots = effectiveTemplate.photoSlots && effectiveTemplate.photoSlots.length > 0;
    const hasZones = effectiveTemplate.textZones && effectiveTemplate.textZones.length > 0;
    const hasMultiArt = effectiveTemplate.artworkLayers && effectiveTemplate.artworkLayers.length > 1;
    return Boolean(hasSlots || hasZones || hasMultiArt);
  }, [effectiveTemplate, hasBakedThumbnail, customPhotoValues, customTextValues]);

  const cacheKey = useMemo(() => {
    if (!product || !effectiveTemplate || !shouldComposite) return '';
    return makeCompositeCacheKey(product, effectiveTemplate, customPhotoValues, customTextValues);
  }, [product, effectiveTemplate, shouldComposite, customPhotoValues, customTextValues]);

  const [compositeUrl, setCompositeUrl] = useState<string | null>(() => {
    if (!cacheKey) return null;
    return compositeCache.get(cacheKey) || null;
  });
  const [renderedAspect, setRenderedAspect] = useState<number | null>(null);

  useEffect(() => {
    if (!effectiveTemplate || !shouldComposite || !cacheKey) {
      setCompositeUrl(null);
      setRenderedAspect(null);
      return;
    }

    const cached = compositeCache.get(cacheKey);
    if (cached) {
      setCompositeUrl(cached);
      const probe = new Image();
      probe.onload = () => {
        if (probe.naturalWidth && probe.naturalHeight) {
          setRenderedAspect(probe.naturalWidth / probe.naturalHeight);
        }
      };
      probe.src = cached;
      return;
    }

    let isMounted = true;
    renderFrameComposite(effectiveTemplate, customPhotoValues, customTextValues, 600)
      .then((canvas) => {
        if (!isMounted) return;
        if (canvas.width > 0 && canvas.height > 0) {
          setRenderedAspect(canvas.width / canvas.height);
        }
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        compositeCache.set(cacheKey, dataUrl);
        setCompositeUrl(dataUrl);
      })
      .catch((err) => {
        console.warn('ProductFrameDisplay composite preview failed, falling back to DOM overlay:', err);
      });

    return () => {
      isMounted = false;
    };
  }, [cacheKey, effectiveTemplate, shouldComposite]);

  if (!product) return null;

  const photoSlots: PhotoSlotConfig[] = effectiveTemplate?.photoSlots || product.photoSlots || [];
  const textZones: TextZoneConfig[] = effectiveTemplate?.textZones || product.textZones || [];

  const masterFrameImgSrc =
    getValidImg(effectiveTemplate?.cleanBaseImageUrl) ||
    getValidImg(effectiveTemplate?.baseImageUrl) ||
    getValidImg(product.baseImageUrl) ||
    getValidImg(product.images?.[0]) ||
    getValidImg(product.thumbnail) ||
    FALLBACK_IMAGE;

  const isDarkPoster =
    product.id.includes('brother-sister') || product.id.includes('dad') || product.id.includes('dark');
  const isLandscape = (product as any)?.orientation === 'landscape';

  // Dynamic aspect ratio: prefer actual rendered composite canvas ratio so frame border hugs image with ZERO white gaps
  const docDims =
    effectiveTemplate?.documentDimensions ||
    (product as any)?.documentDimensions ||
    (product as any)?.templateConfig?.documentDimensions;
  const customAspectRatio = renderedAspect
    ? `${renderedAspect}`
    : docDims && docDims.width && docDims.height
    ? `${docDims.width}/${docDims.height}`
    : undefined;

  const isWide = renderedAspect ? renderedAspect > 1.05 : isLandscape;

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className={`relative rounded-xs border-[5px] sm:border-[6px] border-black shadow-lg overflow-hidden font-serif select-none transition-all ${
        fitContainer
          ? isWide
            ? 'w-full h-auto max-h-full'
            : 'h-full w-auto max-w-full'
          : 'w-full'
      } ${!customAspectRatio ? (isLandscape ? 'aspect-[4/3]' : 'aspect-[4/5]') : ''} ${
        isDarkPoster ? 'bg-black text-white' : 'bg-white text-gray-900'
      } ${className}`}
      style={customAspectRatio ? { aspectRatio: customAspectRatio } : undefined}
    >
      {/* 1. Crisp baked composite preview (instant!) OR freshly rendered canvas composite */}
      {compositeUrl ? (
        <img
          src={compositeUrl}
          alt={product.title}
          draggable={false}
          className="w-full h-full object-cover block pointer-events-none select-none"
        />
      ) : hasBakedThumbnail ? (
        <img
          src={product.thumbnail}
          alt={product.title}
          draggable={false}
          className="w-full h-full object-cover block pointer-events-none select-none"
        />
      ) : shouldComposite ? (
        /* Clean soft loading skeleton while composite generates (prevents ugly raw broken-word text flash!) */
        <div className="w-full h-full relative bg-[#FFF5FA] flex items-center justify-center overflow-hidden">
          {masterFrameImgSrc && (
            <img
              src={masterFrameImgSrc}
              alt={product.title}
              draggable={false}
              className="w-full h-full object-cover opacity-35 blur-[1px] pointer-events-none select-none"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-br from-[#FEEDF7]/60 via-transparent to-[#F4EEFF]/60 animate-pulse" />
        </div>
      ) : (
        <>
          {/* Master Base Frame Poster Image Background (non-template static products) */}
          {masterFrameImgSrc && (
            <img
              src={masterFrameImgSrc}
              alt={product.title}
              draggable={false}
              className="w-full h-full object-cover absolute inset-0 pointer-events-none select-none"
              onError={(e) => {
                if (product.images && product.images[0] && e.currentTarget.src !== product.images[0]) {
                  e.currentTarget.src = product.images[0];
                } else {
                  e.currentTarget.src = FALLBACK_IMAGE;
                }
              }}
            />
          )}

          {/* 2. Photo Slots (always show custom photo or Visual Editor default sample photo) */}
          {photoSlots.map((slot) => {
            const photoSrc = customPhotoValues[slot.id] || slot.defaultPhotoUrl;
            if (!photoSrc) return null;
            const shapeStyles = getFrameShapeStyles(slot.shape);

            return (
              <div
                key={slot.id}
                className="absolute overflow-hidden p-0 border-0 bg-transparent"
                style={{
                  left: `${slot.x}%`,
                  top: `${slot.y}%`,
                  width: `${slot.width}%`,
                  height: `${slot.height}%`,
                  transform: `translate(-50%, -50%) rotate(${slot.rotation || 0}deg)`,
                  zIndex: slot.zIndex ?? 1,
                  ...shapeStyles,
                }}
              >
                <img
                  src={photoSrc}
                  alt={slot.label}
                  className="w-full h-full object-cover rounded-[inherit]"
                />
              </div>
            );
          })}

          {/* 3. Dynamic Text Zones (always show custom text or Visual Editor default text) */}
          {textZones.map((zone) => {
            const val = customTextValues[zone.id] || zone.defaultValue;
            if (!val || val.startsWith('data:image')) return null;

            const isCalendarZone = zone.type === 'calendar' || zone.isCalendar === true;

            if (isCalendarZone) {
              return (
                <div
                  key={zone.id}
                  className="absolute transform -translate-x-1/2 -translate-y-1/2"
                  style={{
                    left: `${zone.x}%`,
                    top: `${zone.y}%`,
                    zIndex: zone.zIndex ?? 2,
                  }}
                >
                  <InteractiveCalendarZone
                    dateString={val}
                    color={zone.color || (isDarkPoster ? '#FFFFFF' : '#160E4B')}
                    fontFamily={zone.fontFamily}
                    scale={fontScale}
                  />
                </div>
              );
            }

            return (
              <div
                key={zone.id}
                className="absolute transform -translate-x-1/2 -translate-y-1/2 whitespace-pre-wrap break-words leading-tight"
                style={{
                  left: `${zone.x}%`,
                  top: `${zone.y}%`,
                  width: zone.maxWidth ? `${zone.maxWidth}%` : '85%',
                  maxWidth: zone.maxWidth ? `${zone.maxWidth}%` : '85%',
                  color: zone.color || (isDarkPoster ? '#FFFFFF' : '#160E4B'),
                  fontFamily: zone.fontFamily || 'Jost',
                  fontSize: `${Math.max(3.5, (zone.fontSize || 12) * fontScale)}px`,
                  fontWeight: zone.fontWeight === 'normal' ? 'normal' : 'bold',
                  fontStyle: zone.fontStyle === 'italic' ? 'italic' : 'normal',
                  textDecoration: zone.textDecoration === 'underline' ? 'underline' : 'none',
                  textAlign: zone.align || 'center',
                  zIndex: zone.zIndex ?? 2,
                }}
              >
                {val}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
};
