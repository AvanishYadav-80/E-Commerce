import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, ImagePlus, Search, Sparkles, Tag, Upload, X } from 'lucide-react';
import { api } from '../utils/api.js';
import { computeClientOfferPricing, formatMoney } from '../utils/pricing.js';

const SUGGESTED_CATEGORIES = [
  'Fresh Produce',
  'Dairy & Breakfast',
  'Beverages',
  'Snacks & Munchies',
  'Personal Care',
  'Mobiles',
  'Electronics',
  'Audio',
  'Watches',
  'Fashion',
  'Footwear',
  'Home & Kitchen',
];

export default function SellerProductForm({ editingProduct, onSaved, onCancel }) {
  const [title, setTitle] = useState(editingProduct?.title || '');
  const [brand, setBrand] = useState(editingProduct?.brand || '');
  const [category, setCategory] = useState(editingProduct?.category || 'Electronics');
  const [description, setDescription] = useState(editingProduct?.description || '');
  const [mrp, setMrp] = useState(editingProduct?.mrp ?? '');
  const [offerType, setOfferType] = useState(editingProduct?.offer_type || 'none');
  const [offerValue, setOfferValue] = useState(editingProduct?.offer_value ?? '');
  const [offerLabel, setOfferLabel] = useState(editingProduct?.offer_label || '');
  const [stock, setStock] = useState(editingProduct?.stock ?? 10);
  const [deliveryMins, setDeliveryMins] = useState(editingProduct?.delivery_mins ?? 12);
  const [unitLabel, setUnitLabel] = useState(editingProduct?.unit_label || '1 unit');
  const [isActive, setIsActive] = useState(editingProduct ? editingProduct.is_active : true);
  const [isFeatured, setIsFeatured] = useState(editingProduct ? editingProduct.is_featured : false);

  const [existingImages, setExistingImages] = useState(editingProduct?.images || []);
  const [selectedLiveUrls, setSelectedLiveUrls] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [filePreviews, setFilePreviews] = useState([]);
  const [imageUrlsText, setImageUrlsText] = useState('');

  // Real-time image search & camera capture state
  const [imageSourceTab, setImageSourceTab] = useState('live'); // 'live' | 'upload' | 'camera'
  const [liveQuery, setLiveQuery] = useState(editingProduct?.title || 'headphones');
  const [liveResults, setLiveResults] = useState([]);
  const [searchingLive, setSearchingLive] = useState(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const urls = newFiles.map((file) => URL.createObjectURL(file));
    setFilePreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [newFiles]);

  useEffect(() => {
    runLiveSearch(liveQuery || 'electronics');
    return () => {
      stopCamera();
    };
  }, []);

  async function runLiveSearch(queryText) {
    setSearchingLive(true);
    try {
      const res = await api.searchLiveImages(queryText);
      setLiveResults(res.images || []);
    } catch {
      setLiveResults([]);
    } finally {
      setSearchingLive(false);
    }
  }

  function toggleLiveImage(url) {
    setSelectedLiveUrls((prev) =>
      prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url].slice(0, 6)
    );
  }

  async function startCamera() {
    setCameraError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera access is not supported in this browser.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch (err) {
      setCameraError(err.message || 'Could not access camera. Please allow permission or upload a file.');
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], `camera-${Date.now()}.jpg`, { type: 'image/jpeg' });
      setNewFiles((prev) => [...prev, file].slice(0, 6));
      stopCamera();
    }, 'image/jpeg', 0.9);
  }

  const livePricing = computeClientOfferPricing({
    mrp: Number(mrp) || 0,
    offer_type: offerType,
    offer_value: Number(offerValue) || 0,
  });

  function handleFilesSelected(fileList) {
    const picked = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (picked.length === 0) return;
    setNewFiles((prev) => [...prev, ...picked].slice(0, 6));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const pastedUrls = imageUrlsText
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const combinedExtraUrls = [...selectedLiveUrls, ...pastedUrls];

    const formData = new FormData();
    formData.append('title', title);
    formData.append('brand', brand);
    formData.append('category', category);
    formData.append('description', description);
    formData.append('mrp', String(mrp));
    formData.append('offer_type', offerType);
    formData.append('offer_value', String(offerType === 'none' ? 0 : offerValue || 0));
    formData.append('offer_label', offerLabel);
    formData.append('stock', String(stock));
    formData.append('delivery_mins', String(deliveryMins));
    formData.append('unit_label', unitLabel);
    formData.append('is_active', String(isActive));
    formData.append('is_featured', String(isFeatured));

    if (editingProduct) {
      formData.append('existingImages', JSON.stringify(existingImages));
    }
    if (combinedExtraUrls.length > 0) {
      formData.append('imageUrls', JSON.stringify(combinedExtraUrls));
    }
    for (const file of newFiles) {
      formData.append('images', file);
    }

    setLoading(true);
    try {
      const res = editingProduct
        ? await api.updateProduct(editingProduct.id, formData)
        : await api.createProduct(formData);
      onSaved(res.product);
    } catch (err) {
      setError(err.message || 'Could not save product.');
    } finally {
      setLoading(false);
    }
  }

  const previewBadge =
    offerLabel.trim() ||
    (livePricing.has_offer
      ? offerType === 'percent'
        ? `${livePricing.discount_percent}% off`
        : `Save ${formatMoney(livePricing.discount_amount)}`
      : '');

  return (
    <form onSubmit={handleSubmit} className="panel">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: '0 0 2px', fontSize: '1.2rem' }}>
            {editingProduct ? `Edit Listing: ${editingProduct.title}` : 'Add New Product to FastKart'}
          </h2>
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-subtle)' }}>
            Select real-time photos, upload from device, or capture live, and set ₹ MRP with offers.
          </p>
        </div>
        {onCancel && (
          <button type="button" className="btn btn-outline btn-sm" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 22 }}>
        <div>
          <div className="form-group">
            <label className="form-label">Product Title *</label>
            <input
              className="form-input"
              required
              placeholder="e.g. Sony WH-1000XM5 Wireless Headphones"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Category *</label>
              <input
                className="form-input"
                list="fk-categories"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
              <datalist id="fk-categories">
                {SUGGESTED_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="form-group">
              <label className="form-label">Brand</label>
              <input
                className="form-input"
                placeholder="e.g. Apple, Samsung, Nike"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Product Highlights & Description *</label>
            <textarea
              className="form-textarea"
              rows={3}
              required
              placeholder="Key features, warranty, specs, box contents..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* Real-time Image Selection */}
          <div className="panel" style={{ background: '#fafafa', padding: 14 }}>
            <div style={{ fontWeight: 700, fontSize: '0.86rem', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <ImagePlus size={16} color="var(--fk-blue)" /> Product Images (Real-Time Picker / Upload / Camera)
            </div>

            <div className="tab-bar" style={{ marginBottom: 10 }}>
              <button
                type="button"
                className={`tab-btn ${imageSourceTab === 'live' ? 'active' : ''}`}
                onClick={() => {
                  stopCamera();
                  setImageSourceTab('live');
                }}
              >
                <Search size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Search Real-Time Photos
              </button>
              <button
                type="button"
                className={`tab-btn ${imageSourceTab === 'upload' ? 'active' : ''}`}
                onClick={() => {
                  stopCamera();
                  setImageSourceTab('upload');
                }}
              >
                <Upload size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Upload / URL
              </button>
              <button
                type="button"
                className={`tab-btn ${imageSourceTab === 'camera' ? 'active' : ''}`}
                onClick={() => setImageSourceTab('camera')}
              >
                <Camera size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Live Camera
              </button>
            </div>

            {imageSourceTab === 'live' && (
              <div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    className="form-input"
                    type="text"
                    placeholder="Search real photos e.g. watch, laptop, shoes, phone..."
                    value={liveQuery}
                    onChange={(e) => setLiveQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        runLiveSearch(liveQuery);
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => runLiveSearch(liveQuery)}
                    disabled={searchingLive}
                  >
                    {searchingLive ? '...' : 'Find'}
                  </button>
                </div>

                <div className="live-image-grid">
                  {liveResults.map((img) => {
                    const isSelected = selectedLiveUrls.includes(img.url);
                    return (
                      <button
                        key={img.id}
                        type="button"
                        className={`live-image-option ${isSelected ? 'selected' : ''}`}
                        onClick={() => toggleLiveImage(img.url)}
                        title={img.title}
                      >
                        <img src={img.thumbnail} alt={img.title} />
                        <div
                          style={{
                            fontSize: '0.68rem',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            marginTop: 3,
                            color: 'var(--ink-muted)',
                          }}
                        >
                          {img.title}
                        </div>
                        {isSelected && (
                          <span
                            style={{
                              position: 'absolute',
                              top: 4,
                              right: 4,
                              width: 18,
                              height: 18,
                              borderRadius: '50%',
                              background: 'var(--fk-blue)',
                              color: '#fff',
                              display: 'grid',
                              placeItems: 'center',
                            }}
                          >
                            <Check size={11} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {imageSourceTab === 'upload' && (
              <div>
                <label className="upload-zone" style={{ display: 'block', marginBottom: 10 }}>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => handleFilesSelected(e.target.files)}
                  />
                  <Upload size={20} style={{ margin: '0 auto 4px', color: 'var(--fk-blue)' }} />
                  <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>
                    Click to select product photos from device
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--ink-subtle)' }}>
                    PNG, JPG, WebP up to 5MB each
                  </div>
                </label>

                <input
                  className="form-input"
                  placeholder="Or paste image URLs (comma or newline separated)"
                  value={imageUrlsText}
                  onChange={(e) => setImageUrlsText(e.target.value)}
                />
              </div>
            )}

            {imageSourceTab === 'camera' && (
              <div style={{ textAlign: 'center' }}>
                {cameraError && <div className="error-banner">{cameraError}</div>}
                {!cameraActive ? (
                  <button type="button" className="btn btn-primary btn-sm" onClick={startCamera}>
                    <Camera size={15} /> Open Camera to Take Product Photo
                  </button>
                ) : (
                  <div>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      style={{ width: '100%', maxHeight: 220, background: '#000', borderRadius: 3 }}
                    />
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 8 }}>
                      <button type="button" className="btn btn-orange btn-sm" onClick={capturePhoto}>
                        Capture Photo
                      </button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={stopCamera}>
                        Stop Camera
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {(existingImages.length > 0 || selectedLiveUrls.length > 0 || filePreviews.length > 0) && (
              <div className="preview-strip">
                {existingImages.map((src, i) => (
                  <div key={src + i} className="preview-thumb">
                    <img src={src} alt="" />
                    <button
                      type="button"
                      className="preview-remove"
                      onClick={() => setExistingImages((prev) => prev.filter((_, idx) => idx !== i))}
                    >
                      <X size={11} />
                    </button>
                  </div>
                ))}
                {selectedLiveUrls.map((src) => (
                  <div key={src} className="preview-thumb">
                    <img src={src} alt="" />
                    <button
                      type="button"
                      className="preview-remove"
                      onClick={() => setSelectedLiveUrls((prev) => prev.filter((u) => u !== src))}
                    >
                      <X size={11} />
                    </button>
                  </div>
                ))}
                {filePreviews.map((src, i) => (
                  <div key={src} className="preview-thumb">
                    <img src={src} alt="" />
                    <button
                      type="button"
                      className="preview-remove"
                      onClick={() => setNewFiles((prev) => prev.filter((_, idx) => idx !== i))}
                    >
                      <X size={11} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="panel" style={{ background: '#fafafa', marginBottom: 14 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '0.98rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Tag size={16} color="var(--fk-green)" /> Pricing & Offers (in ₹ Rupees)
            </h3>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Original MRP (₹) *</label>
                <input
                  className="form-input"
                  type="number"
                  step="1"
                  min="1"
                  required
                  placeholder="e.g. 2499"
                  value={mrp}
                  onChange={(e) => setMrp(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Hub Stock Quantity *</label>
                <input
                  className="form-input"
                  type="number"
                  min="0"
                  required
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Express Delivery SLA (10–20 mins) *</label>
                <select
                  className="form-select"
                  value={deliveryMins}
                  onChange={(e) => setDeliveryMins(Number(e.target.value))}
                >
                  {[10, 11, 12, 13, 14, 15, 16, 18, 20].map((m) => (
                    <option key={m} value={m}>
                      ⚡ {m} Minutes Express
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Pack Size / Unit</label>
                <input
                  className="form-input"
                  maxLength={40}
                  placeholder="e.g. 500 ml, 1 kg, 1 unit"
                  value={unitLabel}
                  onChange={(e) => setUnitLabel(e.target.value)}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Offer Type</label>
                <select
                  className="form-select"
                  value={offerType}
                  onChange={(e) => setOfferType(e.target.value)}
                >
                  <option value="none">No Offer</option>
                  <option value="percent">Percentage Discount (%)</option>
                  <option value="flat">Flat Discount (₹)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">
                  {offerType === 'percent'
                    ? 'Discount (%)'
                    : offerType === 'flat'
                    ? 'Flat Discount (₹)'
                    : 'Offer Value'}
                </label>
                <input
                  className="form-input"
                  type="number"
                  step="1"
                  min="0"
                  max={offerType === 'percent' ? 95 : undefined}
                  disabled={offerType === 'none'}
                  placeholder={offerType === 'percent' ? 'e.g. 20' : 'e.g. 500'}
                  value={offerType === 'none' ? '' : offerValue}
                  onChange={(e) => setOfferValue(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Offer Tag Label (optional)</label>
              <input
                className="form-input"
                maxLength={40}
                disabled={offerType === 'none'}
                placeholder="e.g. Big Billion Deal, Bank Offer, Hot Deal"
                value={offerType === 'none' ? '' : offerLabel}
                onChange={(e) => setOfferLabel(e.target.value)}
              />
            </div>

            <div style={{ background: '#fff', border: '1px solid var(--border)', padding: 12, borderRadius: 2 }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-subtle)', marginBottom: 4 }}>
                CUSTOMER PRICE PREVIEW
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
                <span style={{ fontSize: '1.4rem', fontWeight: 700 }}>
                  {formatMoney(livePricing.sale_price)}
                </span>
                {livePricing.has_offer && (
                  <>
                    <span className="price-mrp">{formatMoney(livePricing.mrp)}</span>
                    <span className="price-save">
                      {livePricing.discount_percent}% off (Save {formatMoney(livePricing.discount_amount)})
                    </span>
                  </>
                )}
                {previewBadge && (
                  <span
                    style={{
                      background: 'var(--fk-green)',
                      color: '#fff',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      padding: '2px 7px',
                      borderRadius: 2,
                    }}
                  >
                    {previewBadge}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="panel" style={{ marginBottom: 14 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginBottom: 10 }}>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              <span>
                <strong>Live on Storefront</strong>
                <span style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-subtle)' }}>
                  Visible to shoppers immediately.
                </span>
              </span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              <span>
                <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Sparkles size={14} color="var(--fk-blue)" /> Feature in Top Deals
                </strong>
                <span style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-subtle)' }}>
                  Show higher in customer catalog results.
                </span>
              </span>
            </label>
          </div>

          <button
            type="submit"
            className="btn btn-orange"
            style={{ width: '100%', padding: '12px 16px' }}
            disabled={loading}
          >
            {loading ? 'PUBLISHING...' : editingProduct ? 'SAVE CHANGES' : 'PUBLISH PRODUCT'}
          </button>
        </div>
      </div>
    </form>
  );
}
