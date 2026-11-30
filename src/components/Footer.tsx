import { MessageCircle } from 'lucide-react';
import type { SiteSettings } from '../types/property';
import { buildWhatsAppUrl } from '../utils/formatters';

interface FooterProps {
  siteSettings: SiteSettings;
  onNavigateHome: (sectionId?: string) => void;
  onOpenAdmin: () => void;
}

export function Footer({
  siteSettings,
  onNavigateHome,
  onOpenAdmin,
}: FooterProps) {
  const whatsappHref = buildWhatsAppUrl(
    siteSettings.whatsapp_number,
    'Hello HAVEN & KEY, I would like to connect with your international real estate desk.'
  );

  return (
    <footer className="bg-[#0A0A0A] text-[#FAF9F6] py-16 border-t border-white/10">
      <div className="max-w-[1360px] mx-auto px-6 md:px-10">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-10 pb-12 border-b border-white/10">
          <div className="max-w-sm">
            <p className="font-editorial text-2xl tracking-[0.18em] text-[#FAF9F6]">
              HAVEN &amp; KEY
            </p>
            <p className="mt-2 text-xs tracking-[0.14em] uppercase text-[#C5A059]">
              Luxury Living Without Borders
            </p>
            <p className="mt-4 text-sm text-[#FAF9F6]/60 leading-relaxed">
              International representation for architectural villas, penthouses, coastal
              estates, and private land across all continents.
            </p>
          </div>

          <div className="flex flex-wrap gap-12 text-sm">
            <div className="space-y-3">
              <p className="text-[11px] tracking-[0.16em] uppercase text-[#C5A059]">
                Navigation
              </p>
              <ul className="space-y-2 text-[#FAF9F6]/75">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateHome('portfolio')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Portfolio
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateHome('typologies')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Architectural Typologies
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateHome('advisory')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Cross-Border Advisory
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateHome('contact')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Private Inquiry
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-[11px] tracking-[0.16em] uppercase text-[#C5A059]">
                Private Office
              </p>
              <ul className="space-y-2 text-[#FAF9F6]/75">
                <li>
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Administrator Portal
                  </button>
                </li>
                {whatsappHref && (
                  <li>
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 hover:text-[#C5A059] transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#C5A059]" />
                      <span>WhatsApp Concierge</span>
                    </a>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#FAF9F6]/45">
          <span>&copy; {new Date().getFullYear()} HAVEN &amp; KEY. All rights reserved.</span>
          <span>Original-currency global representation.</span>
        </div>
      </div>
    </footer>
  );
}
