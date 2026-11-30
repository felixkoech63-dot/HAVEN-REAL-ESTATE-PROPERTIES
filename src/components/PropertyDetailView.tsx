import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Maximize2,
  MessageCircle,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { submitInquiry } from '../services/propertyService';
import type { Property, SiteSettings } from '../types/property';
import {
  buildPropertyShareUrl,
  buildWhatsAppUrl,
  formatOriginalPrice,
  isSafeUrl,
  isValidEmail,
} from '../utils/formatters';

interface PropertyDetailViewProps {
  property: Property;
  referralCode: string | null;
  siteSettings: SiteSettings;
  isSupabaseConfigured: boolean;
  onBack: () => void;
}

export function PropertyDetailView({
  property,
  referralCode,
  siteSettings,
  isSupabaseConfigured,
  onBack,
}: PropertyDetailViewProps) {
  const images = (property.images || []).filter((img) => isSafeUrl(img.url));
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Inquiry form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredContact, setPreferredContact] = useState<'Email' | 'WhatsApp' | 'Phone'>('Email');
  const [message, setMessage] = useState(
    `I would like to request the private dossier and viewing availability for "${property.title}" in ${property.city}, ${property.country}.`
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setActiveIndex(0);
    setSubmitted(false);
    setFormError(null);
    setMessage(
      `I would like to request the private dossier and viewing availability for "${property.title}" in ${property.city}, ${property.country}.`
    );
  }, [property.id, property.title, property.city, property.country]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight' && images.length > 1) {
        setActiveIndex((prev) => (prev + 1) % images.length);
      }
      if (e.key === 'ArrowLeft' && images.length > 1) {
        setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, images.length]);

  const activeImage = images[activeIndex] || null;
  const formattedPrice = formatOriginalPrice(
    property.price,
    property.currency,
    property.transaction_type
  );

  const shareUrl = buildPropertyShareUrl(property.slug || property.id, referralCode);

  const whatsappText = [
    `Hello HAVEN & KEY, I am inquiring about "${property.title}" (${property.city}, ${property.country}) listed at ${formattedPrice}.`,
    referralCode ? `Reference Code: ${referralCode}` : '',
    shareUrl ? `Link: ${shareUrl}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const whatsappHref = buildWhatsAppUrl(siteSettings.whatsapp_number, whatsappText);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Clipboard blocked
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (fullName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!isValidEmail(email)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 5) {
      setFormError('Please enter a brief inquiry message.');
      return;
    }
    if (!isSupabaseConfigured) {
      setFormError('Supabase is not configured. Unable to submit form inquiries.');
      return;
    }

    setSubmitting(true);
    try {
      await submitInquiry({
        property_id: property.id,
        property_title: property.title,
        referral_code: referralCode,
        full_name: fullName,
        email,
        phone,
        preferred_contact: preferredContact,
        message,
      });
      setSubmitted(true);
      setFullName('');
      setEmail('');
      setPhone('');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Could not submit inquiry.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const specs = [
    { label: 'Property Type', value: property.property_type },
    { label: 'Transaction', value: `For ${property.transaction_type}` },
    { label: 'Availability', value: property.status },
    {
      label: 'Bedrooms',
      value: property.bedrooms !== null ? String(property.bedrooms) : '—',
    },
    {
      label: 'Bathrooms',
      value: property.bathrooms !== null ? String(property.bathrooms) : '—',
    },
    {
      label: 'Interior Area',
      value:
        property.interior_area !== null
          ? `${property.interior_area.toLocaleString('en-US')} ${property.interior_unit}`
          : '—',
    },
    {
      label: 'Land Area',
      value:
        property.land_area !== null
          ? `${property.land_area.toLocaleString('en-US')} ${property.land_unit}`
          : '—',
    },
    {
      label: 'Year Built',
      value: property.year_built !== null ? String(property.year_built) : '—',
    },
  ];

  return (
    <main className="bg-[#FAF9F6] text-[#0A0A0A] min-h-screen pb-24">
      {/* Top Sub-bar */}
      <div className="border-b border-[#0A0A0A]/10 bg-white">
        <div className="max-w-[1360px] mx-auto px-6 md:px-10 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.12em] uppercase text-[#0A0A0A]/75 hover:text-[#0A0A0A] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Portfolio</span>
          </button>

          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.1em] uppercase text-[#8A692C] hover:text-[#0A0A0A] transition-colors cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Link Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Share Property</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-[1360px] mx-auto px-6 md:px-10 pt-10 md:pt-14">
        {/* Property Title Header */}
        <div className="pb-8 border-b border-[#0A0A0A]/10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs tracking-[0.16em] uppercase text-[#8A692C] mb-3">
              <span>{property.property_type}</span>
              <span aria-hidden="true">·</span>
              <span>For {property.transaction_type}</span>
              <span aria-hidden="true">·</span>
              <span>{property.status}</span>
            </div>
            <h1 className="font-editorial text-4xl md:text-6xl font-normal tracking-[-0.01em] text-[#0A0A0A] [text-wrap:balance]">
              {property.title}
            </h1>
            <p className="mt-2 text-base text-[#0A0A0A]/70">
              {[property.address_line, property.city, property.country, property.continent]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>

          <div className="lg:text-right shrink-0">
            <p className="text-[11px] tracking-[0.16em] uppercase text-[#0A0A0A]/55 mb-1">
              Asking Price ({property.currency})
            </p>
            <p className="font-editorial text-3xl md:text-4xl font-normal text-[#0A0A0A] tabular-nums">
              {formattedPrice}
            </p>
          </div>
        </div>

        {/* Multi-Photo Gallery */}
        <div className="mt-8">
          <div className="relative aspect-[16/9] max-h-[640px] w-full bg-[#141414] overflow-hidden border border-[#0A0A0A]/10">
            {activeImage ? (
              <>
                <img
                  src={activeImage.url}
                  alt={activeImage.caption || property.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="Open fullscreen gallery"
                  className="absolute bottom-4 right-4 inline-flex items-center gap-2 px-4 py-2 bg-[#0A0A0A]/80 hover:bg-[#0A0A0A] text-[#FAF9F6] text-xs tracking-[0.1em] uppercase transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Expand</span>
                </button>
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-[#FAF9F6]/70">
                <Building2 className="w-12 h-12 text-[#C5A059]/70 mb-3 stroke-[1.2]" />
                <p className="font-editorial text-2xl">{property.title}</p>
                <p className="text-xs tracking-[0.14em] uppercase text-[#FAF9F6]/50 mt-2">
                  Photography Pending Upload
                </p>
              </div>
            )}

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) => (prev - 1 + images.length) % images.length)
                  }
                  aria-label="Previous photo"
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center bg-[#0A0A0A]/75 hover:bg-[#0A0A0A] text-[#FAF9F6] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIndex((prev) => (prev + 1) % images.length)}
                  aria-label="Next photo"
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center bg-[#0A0A0A]/75 hover:bg-[#0A0A0A] text-[#FAF9F6] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <div className="absolute bottom-4 left-4 px-3 py-1.5 bg-[#0A0A0A]/80 text-[#FAF9F6] text-xs font-mono tabular-nums">
                  {String(activeIndex + 1).padStart(2, '0')} /{' '}
                  {String(images.length).padStart(2, '0')}
                </div>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="mt-4 grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3">
              {images.map((img, index) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  className={`aspect-[4/3] overflow-hidden border transition-all cursor-pointer ${
                    index === activeIndex
                      ? 'border-[#C5A059] ring-1 ring-[#C5A059]'
                      : 'border-[#0A0A0A]/15 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img.url}
                    alt={img.caption || `${property.title} photo ${index + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 2-Column Editorial Details + Inquiry Module */}
        <div className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left: Architectural Description & Specs */}
          <div className="lg:col-span-7 space-y-12">
            {property.subtitle && (
              <p className="font-editorial text-2xl md:text-3xl text-[#0A0A0A]/85 leading-snug">
                {property.subtitle}
              </p>
            )}

            <div>
              <h2 className="text-xs font-medium tracking-[0.18em] uppercase text-[#8A692C] mb-4">
                Architectural Overview
              </h2>
              <div className="text-base text-[#0A0A0A]/80 leading-relaxed whitespace-pre-line">
                {property.description}
              </div>
            </div>

            <div>
              <h2 className="text-xs font-medium tracking-[0.18em] uppercase text-[#8A692C] mb-4">
                Specifications
              </h2>
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-y-6 gap-x-6 py-6 border-t border-b border-[#0A0A0A]/10">
                {specs.map((spec) => (
                  <div key={spec.label}>
                    <dt className="text-[11px] tracking-[0.12em] uppercase text-[#0A0A0A]/50">
                      {spec.label}
                    </dt>
                    <dd className="mt-1 text-base font-medium text-[#0A0A0A] tabular-nums">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {property.features && property.features.length > 0 && (
              <div>
                <h2 className="text-xs font-medium tracking-[0.18em] uppercase text-[#8A692C] mb-4">
                  Distinguishing Features
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 border-t border-[#0A0A0A]/10 pt-5">
                  {property.features.map((feat, idx) => (
                    <li
                      key={`${feat}-${idx}`}
                      className="text-sm text-[#0A0A0A]/80 py-1.5 border-b border-[#0A0A0A]/6"
                    >
                      {feat}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right: Sticky Private Inquiry & WhatsApp Module */}
          <aside className="lg:col-span-5 lg:sticky lg:top-28 bg-white border border-[#0A0A0A]/12 p-7 md:p-9">
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#8A692C] mb-2">
              Private Dossier &amp; Viewing
            </p>
            <h2 className="font-editorial text-2xl md:text-3xl text-[#0A0A0A] mb-2">
              Inquire About This Residence
            </h2>
            {referralCode && (
              <p className="text-xs font-mono text-[#0A0A0A]/60 mb-5">
                Partner Reference: {referralCode}
              </p>
            )}

            {whatsappHref && (
              <div className="mb-6 pb-6 border-b border-[#0A0A0A]/10">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-3 px-6 py-3.5 bg-[#0A0A0A] hover:bg-[#1E1E1E] text-[#FAF9F6] text-xs font-medium tracking-[0.14em] uppercase transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-[#C5A059]" />
                  <span>Inquire via WhatsApp</span>
                </a>
              </div>
            )}

            {submitted ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="w-9 h-9 text-[#8A692C] mx-auto mb-3 stroke-[1.5]" />
                <h3 className="font-editorial text-2xl text-[#0A0A0A] mb-2">
                  Dossier Request Sent
                </h3>
                <p className="text-sm text-[#0A0A0A]/70 mb-5">
                  Our private advisor overseeing {property.city} will contact you shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="px-5 py-2.5 border border-[#0A0A0A]/20 text-xs font-medium tracking-[0.12em] uppercase hover:border-[#0A0A0A] cursor-pointer"
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="prop-inq-name"
                    className="block text-[11px] font-medium tracking-[0.1em] uppercase text-[#0A0A0A]/65 mb-1.5"
                  >
                    Full Name *
                  </label>
                  <input
                    id="prop-inq-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="prop-inq-email"
                    className="block text-[11px] font-medium tracking-[0.1em] uppercase text-[#0A0A0A]/65 mb-1.5"
                  >
                    Email Address *
                  </label>
                  <input
                    id="prop-inq-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="prop-inq-phone"
                      className="block text-[11px] font-medium tracking-[0.1em] uppercase text-[#0A0A0A]/65 mb-1.5"
                    >
                      Phone / WhatsApp
                    </label>
                    <input
                      id="prop-inq-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prop-inq-pref"
                      className="block text-[11px] font-medium tracking-[0.1em] uppercase text-[#0A0A0A]/65 mb-1.5"
                    >
                      Response Channel
                    </label>
                    <select
                      id="prop-inq-pref"
                      value={preferredContact}
                      onChange={(e) =>
                        setPreferredContact(
                          e.target.value as 'Email' | 'WhatsApp' | 'Phone'
                        )
                      }
                      className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
                    >
                      <option value="Email">Email</option>
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Phone">Phone</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="prop-inq-msg"
                    className="block text-[11px] font-medium tracking-[0.1em] uppercase text-[#0A0A0A]/65 mb-1.5"
                  >
                    Message *
                  </label>
                  <textarea
                    id="prop-inq-msg"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full p-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A] resize-y"
                  />
                </div>

                {formError && (
                  <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-[#C5A059] hover:bg-[#B28D47] disabled:opacity-60 text-[#0A0A0A] text-xs font-semibold tracking-[0.14em] uppercase transition-colors cursor-pointer"
                >
                  {submitting ? 'Sending...' : 'Request Private Dossier'}
                </button>
              </form>
            )}
          </aside>
        </div>
      </div>

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && activeImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Property photography gallery"
          className="fixed inset-0 z-50 bg-[#0A0A0A]/96 flex flex-col justify-between p-4 md:p-8"
        >
          <div className="flex items-center justify-between text-[#FAF9F6]">
            <span className="text-xs font-mono tabular-nums text-[#FAF9F6]/70">
              {String(activeIndex + 1).padStart(2, '0')} /{' '}
              {String(images.length).padStart(2, '0')} — {property.title}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close gallery"
              className="w-11 h-11 flex items-center justify-center text-[#FAF9F6] hover:text-[#C5A059] cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="relative flex-1 flex items-center justify-center my-4 overflow-hidden">
            <img
              src={activeImage.url}
              alt={activeImage.caption || property.title}
              referrerPolicy="no-referrer"
              className="max-h-full max-w-full object-contain"
            />
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) => (prev - 1 + images.length) % images.length)
                  }
                  aria-label="Previous image"
                  className="absolute left-2 md:left-4 w-12 h-12 flex items-center justify-center bg-black/60 hover:bg-black text-white cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIndex((prev) => (prev + 1) % images.length)}
                  aria-label="Next image"
                  className="absolute right-2 md:right-4 w-12 h-12 flex items-center justify-center bg-black/60 hover:bg-black text-white cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
