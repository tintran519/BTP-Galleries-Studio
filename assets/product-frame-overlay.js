(function () {
  const readUrls = (gallery) => {
    const el = gallery.querySelector('[data-product-frame-overlay-urls]');
    if (!el?.textContent) return null;
    try {
      return JSON.parse(el.textContent);
    } catch {
      return null;
    }
  };

  const frameValueFromVariant = (variant, optionPosition) => {
    if (!variant || optionPosition == null) return null;
    const idx = optionPosition - 1;
    const fromKeys = variant[`option${optionPosition}`];
    if (fromKeys != null && fromKeys !== '') return fromKeys;
    const fromArray = Array.isArray(variant.options) ? variant.options[idx] : null;
    return fromArray != null && fromArray !== '' ? fromArray : null;
  };

  const isNoFrameSelection = (value) => {
    if (value == null || value === '') return false;
    const s = String(value).trim().toLowerCase();
    return s === 'none' || s.includes('no frame') || s.includes('without frame');
  };

  /** Tweak mat opening vs print size when a Size option exists (labels like "Small (12x18)"). */
  const insetPercentFromSizeLabel = (label) => {
    if (!label) return 11;
    const s = String(label).toLowerCase();
    if (s.includes('small') || s.includes('12x') || s.includes('12×')) return 12.5;
    if (s.includes('medium') || s.includes('16x') || s.includes('16×')) return 11;
    if (s.includes('large') || s.includes('24x') || s.includes('24×')) return 9.5;
    if (s.includes('giant') || s.includes('collector') || s.includes('exhibition')) return 8.5;
    return 11;
  };

  const applySizeInset = (gallery, variant) => {
    const sizePos = parseInt(gallery.dataset.sizeOptionPosition, 10);
    if (Number.isNaN(sizePos) || !variant) {
      gallery.style.removeProperty('--frame-art-inset');
      return;
    }
    const sizeLabel = frameValueFromVariant(variant, sizePos);
    gallery.style.setProperty('--frame-art-inset', `${insetPercentFromSizeLabel(sizeLabel)}%`);
  };

  const syncGallery = (gallery, variant) => {
    const urls = readUrls(gallery);
    const optionPosition = parseInt(gallery.dataset.frameOptionPosition, 10);
    if (!urls || Number.isNaN(optionPosition)) return;

    const value = frameValueFromVariant(variant, optionPosition);
    const url = value != null ? urls[value] : null;
    const noFrame = isNoFrameSelection(value);

    const encapsulate = Boolean(url && value != null && !noFrame);
    gallery.classList.toggle('media-gallery--frame-inset', encapsulate);
    if (encapsulate) {
      applySizeInset(gallery, variant);
    } else {
      gallery.style.removeProperty('--frame-art-inset');
    }

    gallery.querySelectorAll('.product__frame-overlay-stack').forEach((stack) => {
      const img = stack.querySelector('.product__frame-overlay-img');
      const slide = stack.closest('.product__media-item');
      const isImageSlide = !!slide?.querySelector('.product-media-container.media-type-image');

      if (!img || !isImageSlide) {
        stack.classList.add('is-hidden');
        return;
      }

      if (!url || noFrame) {
        img.removeAttribute('src');
        stack.classList.add('is-hidden');
        return;
      }

      img.src = url;
      img.alt = '';
      stack.classList.remove('is-hidden');
    });
  };

  const readVariantFromDom = (sectionId) => {
    const variantSelects = document.getElementById(`variant-selects-${sectionId}`);
    const script = variantSelects?.querySelector('[data-selected-variant]');
    if (!script?.textContent) return null;
    try {
      return JSON.parse(script.textContent);
    } catch {
      return null;
    }
  };

  const syncAllInSection = (sectionId, variant) => {
    if (!sectionId || !variant) return;
    const gallery = document.getElementById(`MediaGallery-${sectionId}`);
    if (gallery?.dataset.frameOptionPosition) syncGallery(gallery, variant);
  };

  const syncAllGalleriesFromDom = () => {
    document.querySelectorAll('media-gallery[data-frame-option-position]').forEach((gallery) => {
      const id = gallery.id || '';
      const prefix = 'MediaGallery-';
      if (!id.startsWith(prefix)) return;
      const sectionId = id.slice(prefix.length);
      const variant = readVariantFromDom(sectionId);
      if (variant) syncGallery(gallery, variant);
    });
  };

  if (!window.__productFrameOverlay__) {
    window.__productFrameOverlay__ = true;

    document.addEventListener('DOMContentLoaded', syncAllGalleriesFromDom);

    subscribe(PUB_SUB_EVENTS.variantChange, ({ data: { sectionId, variant } }) => {
      syncAllInSection(sectionId, variant);
    });

    document.addEventListener('shopify:section:load', () => {
      requestAnimationFrame(syncAllGalleriesFromDom);
    });
  } else {
    syncAllGalleriesFromDom();
  }

  if (document.readyState !== 'loading') {
    requestAnimationFrame(syncAllGalleriesFromDom);
  }
})();
