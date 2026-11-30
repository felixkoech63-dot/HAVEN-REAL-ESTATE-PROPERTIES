import { ImagePlus, Star, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  CONTINENTS,
  COUNTRIES_BY_CONTINENT,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  TRANSACTION_TYPES,
  WORLD_CURRENCIES,
} from '../data/worldLocations';
import {
  createProperty,
  deletePropertyImage,
  setCoverImage,
  updateProperty,
  uploadPropertyImages,
} from '../services/propertyService';
import type {
  Continent,
  Property,
  PropertyFormInput,
  PropertyImage,
  PropertyStatus,
  PropertyType,
  TransactionType,
} from '../types/property';

interface PropertyFormModalProps {
  existingProperty: Property | null;
  userId: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function PropertyFormModal({
  existingProperty,
  userId,
  onClose,
  onSaved,
}: PropertyFormModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(existingProperty?.title || '');
  const [subtitle, setSubtitle] = useState(existingProperty?.subtitle || '');
  const [propertyType, setPropertyType] = useState<PropertyType>(
    existingProperty?.property_type || 'Villa'
  );
  const [transactionType, setTransactionType] = useState<TransactionType>(
    existingProperty?.transaction_type || 'Sale'
  );
  const [status, setStatus] = useState<PropertyStatus>(
    existingProperty?.status || 'Available'
  );
  const [price, setPrice] = useState(
    existingProperty ? String(existingProperty.price) : ''
  );
  const [currency, setCurrency] = useState(existingProperty?.currency || 'USD');
  const [continent, setContinent] = useState<Continent>(
    existingProperty?.continent || 'Europe'
  );
  const [country, setCountry] = useState(
    existingProperty?.country || COUNTRIES_BY_CONTINENT.Europe[0]
  );
  const [city, setCity] = useState(existingProperty?.city || '');
  const [addressLine, setAddressLine] = useState(
    existingProperty?.address_line || ''
  );
  const [bedrooms, setBedrooms] = useState(
    existingProperty?.bedrooms !== null && existingProperty?.bedrooms !== undefined
      ? String(existingProperty.bedrooms)
      : ''
  );
  const [bathrooms, setBathrooms] = useState(
    existingProperty?.bathrooms !== null && existingProperty?.bathrooms !== undefined
      ? String(existingProperty.bathrooms)
      : ''
  );
  const [interiorArea, setInteriorArea] = useState(
    existingProperty?.interior_area !== null &&
      existingProperty?.interior_area !== undefined
      ? String(existingProperty.interior_area)
      : ''
  );
  const [interiorUnit, setInteriorUnit] = useState<'sqm' | 'sqft'>(
    existingProperty?.interior_unit || 'sqm'
  );
  const [landArea, setLandArea] = useState(
    existingProperty?.land_area !== null && existingProperty?.land_area !== undefined
      ? String(existingProperty.land_area)
      : ''
  );
  const [landUnit, setLandUnit] = useState<'sqm' | 'sqft' | 'acres' | 'hectares'>(
    existingProperty?.land_unit || 'sqm'
  );
  const [yearBuilt, setYearBuilt] = useState(
    existingProperty?.year_built !== null && existingProperty?.year_built !== undefined
      ? String(existingProperty.year_built)
      : ''
  );
  const [featured, setFeatured] = useState(existingProperty?.featured || false);
  const [description, setDescription] = useState(
    existingProperty?.description || ''
  );
  const [featuresText, setFeaturesText] = useState(
    (existingProperty?.features || []).join('\n')
  );

  // Images state
  const [existingImages, setExistingImages] = useState<PropertyImage[]>(
    existingProperty?.images || []
  );
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [pendingPreviews, setPendingPreviews] = useState<string[]>([]);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const countriesForContinent = useMemo(() => {
    return COUNTRIES_BY_CONTINENT[continent] || [];
  }, [continent]);

  useEffect(() => {
    const urls = pendingFiles.map((file) => URL.createObjectURL(file));
    setPendingPreviews(urls);
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [pendingFiles]);

  const handleContinentChange = (nextContinent: Continent) => {
    setContinent(nextContinent);
    const list = COUNTRIES_BY_CONTINENT[nextContinent] || [];
    if (!list.includes(country)) {
      setCountry(list[0] || '');
    }
  };

  const handleFileSelection = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const validFiles = Array.from(files).filter((f) =>
      ['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(f.type)
    );
    if (validFiles.length < files.length) {
      setFormError('Some files were skipped. Only JPG, PNG, WebP, and AVIF images are accepted.');
    } else {
      setFormError(null);
    }
    setPendingFiles((prev) => [...prev, ...validFiles]);
  };

  const handleRemovePendingFile = (index: number) => {
    setPendingFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleDeleteExistingImage = async (img: PropertyImage) => {
    try {
      await deletePropertyImage(img);
      setExistingImages((prev) => prev.filter((item) => item.id !== img.id));
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to delete photo.'
      );
    }
  };

  const handleMakeCover = async (img: PropertyImage) => {
    if (!existingProperty) return;
    try {
      await setCoverImage(existingProperty.id, img.id);
      setExistingImages((prev) =>
        prev.map((item) => ({ ...item, is_cover: item.id === img.id }))
      );
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to update cover photo.'
      );
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedPrice = Number(price);
    if (!title.trim()) {
      setFormError('Property title is required.');
      return;
    }
    if (!city.trim() || !country.trim()) {
      setFormError('Country and city are required.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFormError('Please enter a valid positive price.');
      return;
    }
    if (description.trim().length < 10) {
      setFormError('Please provide an architectural description (at least 10 characters).');
      return;
    }

    const input: PropertyFormInput = {
      title,
      subtitle,
      property_type: propertyType,
      transaction_type: transactionType,
      status,
      price: parsedPrice,
      currency,
      continent,
      country,
      city,
      address_line: addressLine,
      bedrooms: bedrooms.trim() ? Number(bedrooms) : null,
      bathrooms: bathrooms.trim() ? Number(bathrooms) : null,
      interior_area: interiorArea.trim() ? Number(interiorArea) : null,
      interior_unit: interiorUnit,
      land_area: landArea.trim() ? Number(landArea) : null,
      land_unit: landUnit,
      year_built: yearBuilt.trim() ? Number(yearBuilt) : null,
      description,
      features: featuresText
        .split(/\r?\n|,/)
        .map((s) => s.trim())
        .filter(Boolean),
      featured,
    };

    setSaving(true);
    try {
      let savedProperty: Property;
      if (existingProperty) {
        savedProperty = await updateProperty(existingProperty.id, input);
      } else {
        savedProperty = await createProperty(input, userId);
      }

      if (pendingFiles.length > 0) {
        const hasCover = existingImages.some((img) => img.is_cover);
        await uploadPropertyImages(
          savedProperty.id,
          pendingFiles,
          existingImages.length,
          !hasCover
        );
      }

      await onSaved();
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to save property.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={existingProperty ? 'Edit Property' : 'Publish New Property'}
      className="fixed inset-0 z-50 bg-[#0A0A0A]/75 backdrop-blur-xs flex items-center justify-center p-4 md:p-6 overflow-y-auto"
    >
      <div className="bg-white border border-[#0A0A0A]/15 w-full max-w-4xl max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-6 md:px-8 py-5 border-b border-[#0A0A0A]/10 flex items-center justify-between gap-4 shrink-0">
          <div>
            <p className="text-[11px] tracking-[0.16em] uppercase text-[#8A692C]">
              Portfolio Registry
            </p>
            <h2 className="font-editorial text-2xl md:text-3xl text-[#0A0A0A]">
              {existingProperty ? 'Edit Residence' : 'Publish New Residence'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-10 h-10 flex items-center justify-center text-[#0A0A0A]/70 hover:text-[#0A0A0A] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 md:p-8 space-y-8">
          {/* Core Identity */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold tracking-[0.14em] uppercase text-[#0A0A0A]/60 border-b border-[#0A0A0A]/10 pb-2">
              01. Property Identity &amp; Pricing
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                  Residence Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Villa Aurelia on Lake Como"
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                  Editorial Subtitle
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="e.g., Private waterfront sanctuary with deep-water mooring"
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                  Property Type *
                </label>
                <select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value as PropertyType)}
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
                >
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                    Transaction *
                  </label>
                  <select
                    value={transactionType}
                    onChange={(e) =>
                      setTransactionType(e.target.value as TransactionType)
                    }
                    className="w-full h-11 px-3 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
                  >
                    {TRANSACTION_TYPES.map((t) => (
                      <option key={t} value={t}>
                        For {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                    Status *
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as PropertyStatus)}
                    className="w-full h-11 px-3 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
                  >
                    {PROPERTY_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                  Original Asking Price *
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="e.g., 12500000"
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm tabular-nums focus:outline-none focus:border-[#0A0A0A]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                  Original Currency (ISO 4217) *
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
                >
                  {WORLD_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Global Location */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold tracking-[0.14em] uppercase text-[#0A0A0A]/60 border-b border-[#0A0A0A]/10 pb-2">
              02. Global Location
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                  Continent *
                </label>
                <select
                  value={continent}
                  onChange={(e) => handleContinentChange(e.target.value as Continent)}
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
                >
                  {CONTINENTS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                  Country *
                </label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
                >
                  {countriesForContinent.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                  City / Region *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g., Bellagio"
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                  District or Street (Optional — leave blank for discreet listings)
                </label>
                <input
                  type="text"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  placeholder="e.g., Cap Ferrat Peninsula"
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
                />
              </div>
            </div>
          </div>

          {/* Specifications */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold tracking-[0.14em] uppercase text-[#0A0A0A]/60 border-b border-[#0A0A0A]/10 pb-2">
              03. Architectural Specifications &amp; Narrative
            </h3>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                  Bedrooms
                </label>
                <input
                  type="number"
                  min="0"
                  value={bedrooms}
                  onChange={(e) => setBedrooms(e.target.value)}
                  className="w-full h-11 px-3 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm tabular-nums focus:outline-none focus:border-[#0A0A0A]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                  Bathrooms
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={bathrooms}
                  onChange={(e) => setBathrooms(e.target.value)}
                  className="w-full h-11 px-3 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm tabular-nums focus:outline-none focus:border-[#0A0A0A]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                  Interior Area
                </label>
                <div className="flex">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={interiorArea}
                    onChange={(e) => setInteriorArea(e.target.value)}
                    className="w-full h-11 px-3 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm tabular-nums focus:outline-none focus:border-[#0A0A0A]"
                  />
                  <select
                    value={interiorUnit}
                    onChange={(e) =>
                      setInteriorUnit(e.target.value as 'sqm' | 'sqft')
                    }
                    className="h-11 px-2 bg-[#F2EFE9] border border-l-0 border-[#0A0A0A]/15 text-xs focus:outline-none"
                  >
                    <option value="sqm">sqm</option>
                    <option value="sqft">sqft</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                  Land Area
                </label>
                <div className="flex">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={landArea}
                    onChange={(e) => setLandArea(e.target.value)}
                    className="w-full h-11 px-3 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm tabular-nums focus:outline-none focus:border-[#0A0A0A]"
                  />
                  <select
                    value={landUnit}
                    onChange={(e) =>
                      setLandUnit(
                        e.target.value as 'sqm' | 'sqft' | 'acres' | 'hectares'
                      )
                    }
                    className="h-11 px-2 bg-[#F2EFE9] border border-l-0 border-[#0A0A0A]/15 text-xs focus:outline-none"
                  >
                    <option value="sqm">sqm</option>
                    <option value="sqft">sqft</option>
                    <option value="acres">acres</option>
                    <option value="hectares">ha</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div>
                <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                  Year Built / Restored
                </label>
                <input
                  type="number"
                  min="1500"
                  max="2050"
                  value={yearBuilt}
                  onChange={(e) => setYearBuilt(e.target.value)}
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm tabular-nums focus:outline-none focus:border-[#0A0A0A]"
                />
              </div>

              <label className="flex items-center gap-3 pt-4 md:pt-6 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="w-4 h-4 accent-[#0A0A0A]"
                />
                <span className="text-sm text-[#0A0A0A]">
                  Feature prominently at top of portfolio
                </span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                Architectural Description *
              </label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe architecture, materiality, views, provenance, and private amenities..."
                className="w-full p-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                Key Amenities &amp; Features (one per line or comma-separated)
              </label>
              <textarea
                rows={3}
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                placeholder={'Heated Infinity Pool\nPrivate Helipad\nWine Cellar (1,200 bottles)\nSmart Home Automation'}
                className="w-full p-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
              />
            </div>
          </div>

          {/* Supabase Storage Image Uploads */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold tracking-[0.14em] uppercase text-[#0A0A0A]/60 border-b border-[#0A0A0A]/10 pb-2">
              04. Property Photography (Supabase Storage)
            </h3>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFileSelection(e.dataTransfer.files);
              }}
              className="border border-dashed border-[#0A0A0A]/25 bg-[#FAF9F6] p-6 text-center"
            >
              <Upload className="w-6 h-6 text-[#8A692C] mx-auto mb-2" />
              <p className="text-sm text-[#0A0A0A]/80 mb-1">
                Drag and drop high-resolution photography here, or browse files
              </p>
              <p className="text-xs text-[#0A0A0A]/50 mb-4">
                JPG, PNG, WebP, or AVIF up to 10MB per image
              </p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={(e) => handleFileSelection(e.target.files)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-[#0A0A0A]/20 hover:border-[#0A0A0A] text-xs font-medium tracking-[0.1em] uppercase cursor-pointer"
              >
                <ImagePlus className="w-4 h-4" />
                <span>Select Images</span>
              </button>
            </div>

            {/* Existing Uploaded Images */}
            {existingImages.length > 0 && (
              <div>
                <p className="text-xs font-medium text-[#0A0A0A]/65 mb-2">
                  Published Gallery ({existingImages.length})
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {existingImages.map((img) => (
                    <div
                      key={img.id}
                      className="relative group border border-[#0A0A0A]/15 bg-[#141414] aspect-[4/3] overflow-hidden"
                    >
                      <img
                        src={img.url}
                        alt="Uploaded property"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-2 bg-black/75 flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => handleMakeCover(img)}
                          className={`inline-flex items-center gap-1 text-[10px] tracking-[0.08em] uppercase cursor-pointer ${
                            img.is_cover ? 'text-[#C5A059]' : 'text-white/80 hover:text-white'
                          }`}
                        >
                          <Star className="w-3 h-3" />
                          <span>{img.is_cover ? 'Cover' : 'Set Cover'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteExistingImage(img)}
                          aria-label="Delete image"
                          className="text-red-300 hover:text-red-200 cursor-pointer p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Pending Files Queue */}
            {pendingFiles.length > 0 && (
              <div>
                <p className="text-xs font-medium text-[#8A692C] mb-2">
                  Queued for Upload on Save ({pendingFiles.length})
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {pendingPreviews.map((previewUrl, idx) => (
                    <div
                      key={previewUrl}
                      className="relative border border-[#C5A059]/60 aspect-[4/3] overflow-hidden bg-[#141414]"
                    >
                      <img
                        src={previewUrl}
                        alt={`Pending upload ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemovePendingFile(idx)}
                        aria-label="Remove queued photo"
                        className="absolute top-1.5 right-1.5 w-7 h-7 bg-black/80 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {formError && (
            <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 px-4 py-3">
              {formError}
            </p>
          )}

          {/* Footer Actions */}
          <div className="pt-4 border-t border-[#0A0A0A]/10 flex items-center justify-end gap-4">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 border border-[#0A0A0A]/20 text-xs font-medium tracking-[0.12em] uppercase text-[#0A0A0A] hover:border-[#0A0A0A] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-7 py-3 bg-[#0A0A0A] hover:bg-[#1E1E1E] disabled:opacity-60 text-[#FAF9F6] text-xs font-medium tracking-[0.12em] uppercase cursor-pointer"
            >
              {saving
                ? 'Saving & Uploading...'
                : existingProperty
                  ? 'Save Changes'
                  : 'Publish Residence'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
