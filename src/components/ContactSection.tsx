import { CheckCircle2, Mail, MessageCircle, Phone } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { submitInquiry } from '../services/propertyService';
import type { SiteSettings } from '../types/property';
import { buildWhatsAppUrl, isValidEmail } from '../utils/formatters';

interface ContactSectionProps {
  siteSettings: SiteSettings;
  isSupabaseConfigured: boolean;
}

export function ContactSection({
  siteSettings,
  isSupabaseConfigured,
}: ContactSectionProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredContact, setPreferredContact] = useState<'Email' | 'WhatsApp' | 'Phone'>('Email');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const whatsappHref = buildWhatsAppUrl(
    siteSettings.whatsapp_number,
    'Hello HAVEN & KEY, I would like to speak with your private real estate advisory desk.'
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (fullName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!isValidEmail(email)) {
      setFormError('Please provide a valid email address.');
      return;
    }
    if (message.trim().length < 5) {
      setFormError('Please include a brief note regarding your real estate requirements.');
      return;
    }

    if (!isSupabaseConfigured) {
      setFormError(
        'Database connection is not configured yet. Connect your Supabase project to receive form submissions, or reach us directly via WhatsApp.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await submitInquiry({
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
      setMessage('');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to send your inquiry right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className="bg-[#FAF9F6] text-[#0A0A0A] py-20 md:py-28 border-b border-[#0A0A0A]/10"
    >
      <div className="max-w-[1360px] mx-auto px-6 md:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          {/* Left Column: Direct Concierge */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <p className="text-[12px] tracking-[0.18em] uppercase text-[#8A692C] mb-3">
                Private Desk
              </p>
              <h2 className="font-editorial text-3xl md:text-5xl font-normal tracking-[-0.01em] text-[#0A0A0A] [text-wrap:balance]">
                Begin a Confidential Conversation
              </h2>
              <p className="mt-4 text-sm md:text-base text-[#0A0A0A]/70 leading-relaxed">
                Whether acquiring a primary residence, sourcing an off-market coastal estate, or
                listing an architectural property internationally, our advisory desk responds
                promptly and discreetly.
              </p>

              <div className="mt-8 space-y-4 pt-8 border-t border-[#0A0A0A]/10">
                {whatsappHref ? (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-3 w-full sm:w-auto px-7 py-3.5 bg-[#0A0A0A] hover:bg-[#1E1E1E] text-[#FAF9F6] text-xs font-medium tracking-[0.14em] uppercase transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#C5A059]" />
                    <span>Connect via WhatsApp</span>
                  </a>
                ) : (
                  <p className="text-xs text-[#0A0A0A]/55">
                    WhatsApp Concierge number can be configured in the Administrator Settings or via{' '}
                    <code className="font-mono text-[#0A0A0A]">VITE_WHATSAPP_NUMBER</code>.
                  </p>
                )}

                {siteSettings.concierge_email && (
                  <div className="flex items-center gap-3 text-sm text-[#0A0A0A]/80 pt-2">
                    <Mail className="w-4 h-4 text-[#8A692C]" />
                    <a
                      href={`mailto:${siteSettings.concierge_email}`}
                      className="hover:text-[#8A692C] transition-colors"
                    >
                      {siteSettings.concierge_email}
                    </a>
                  </div>
                )}

                {siteSettings.concierge_phone && (
                  <div className="flex items-center gap-3 text-sm text-[#0A0A0A]/80">
                    <Phone className="w-4 h-4 text-[#8A692C]" />
                    <span className="tabular-nums">{siteSettings.concierge_phone}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Contact Form */}
          <div className="lg:col-span-7 bg-white border border-[#0A0A0A]/10 p-8 md:p-10">
            {submitted ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="w-10 h-10 text-[#8A692C] mx-auto mb-4 stroke-[1.5]" />
                <h3 className="font-editorial text-3xl text-[#0A0A0A] mb-2">
                  Inquiry Received
                </h3>
                <p className="text-sm text-[#0A0A0A]/70 max-w-md mx-auto mb-6">
                  Thank you for contacting HAVEN &amp; KEY. A private advisor will respond via
                  your preferred contact channel shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="px-6 py-2.5 border border-[#0A0A0A]/20 text-xs font-medium tracking-[0.12em] uppercase hover:border-[#0A0A0A] transition-colors cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-medium tracking-[0.08em] uppercase text-[#0A0A0A]/70 mb-2"
                    >
                      Full Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-medium tracking-[0.08em] uppercase text-[#0A0A0A]/70 mb-2"
                    >
                      Email Address *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@domain.com"
                      className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-xs font-medium tracking-[0.08em] uppercase text-[#0A0A0A]/70 mb-2"
                    >
                      Phone / WhatsApp
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+41 44 000 00 00"
                      className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-preferred"
                      className="block text-xs font-medium tracking-[0.08em] uppercase text-[#0A0A0A]/70 mb-2"
                    >
                      Preferred Response
                    </label>
                    <select
                      id="contact-preferred"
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
                      <option value="Phone">Phone Call</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium tracking-[0.08em] uppercase text-[#0A0A0A]/70 mb-2"
                  >
                    Inquiry Details *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your desired destination, property type, or listing inquiry..."
                    className="w-full p-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A] resize-y"
                  />
                </div>

                {formError && (
                  <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 px-3.5 py-2.5">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto px-8 py-3.5 bg-[#0A0A0A] hover:bg-[#1E1E1E] disabled:opacity-60 text-[#FAF9F6] text-xs font-medium tracking-[0.14em] uppercase transition-colors cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit Private Inquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
