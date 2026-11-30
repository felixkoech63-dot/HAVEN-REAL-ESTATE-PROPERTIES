import { Menu, X } from 'lucide-react';
import { useState } from 'react';

interface NavbarProps {
  activeView: 'home' | 'property' | 'admin';
  isAdminAuthenticated: boolean;
  onNavigateHome: (sectionId?: string) => void;
  onOpenAdmin: () => void;
}

export function Navbar({
  activeView,
  isAdminAuthenticated,
  onNavigateHome,
  onOpenAdmin,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (sectionId?: string) => {
    setMobileOpen(false);
    onNavigateHome(sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#0A0A0A]/10">
      <div className="max-w-[1360px] mx-auto px-6 md:px-10 h-16 md:h-20 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick()}
          className="font-editorial text-xl md:text-2xl font-medium tracking-[0.18em] text-[#0A0A0A] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C5A059]"
        >
          HAVEN &amp; KEY
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-8 text-[13px] font-medium tracking-[0.06em] text-[#0A0A0A]/75"
        >
          <button
            type="button"
            onClick={() => handleLinkClick('portfolio')}
            className="hover:text-[#0A0A0A] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-[#C5A059]"
          >
            Portfolio
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('typologies')}
            className="hover:text-[#0A0A0A] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-[#C5A059]"
          >
            Typologies
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('advisory')}
            className="hover:text-[#0A0A0A] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-[#C5A059]"
          >
            Advisory
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('contact')}
            className="hover:text-[#0A0A0A] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-[#C5A059]"
          >
            Contact
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenAdmin();
            }}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b ${
              activeView === 'admin'
                ? 'text-[#0A0A0A] border-[#C5A059]'
                : 'border-transparent hover:text-[#0A0A0A] hover:border-[#C5A059]'
            }`}
          >
            {isAdminAuthenticated ? 'Admin Desk' : 'Private Office'}
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick('contact')}
            className="hidden md:inline-flex items-center justify-center px-5 py-2.5 text-[12px] font-medium tracking-[0.12em] uppercase bg-[#0A0A0A] text-[#FAF9F6] hover:bg-[#1E1E1E] border border-[#0A0A0A] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059]"
          >
            Inquire
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[#0A0A0A] hover:bg-[#0A0A0A]/5 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#0A0A0A]/10 bg-[#FAF9F6] px-6 py-5 space-y-2">
          <button
            type="button"
            onClick={() => handleLinkClick('portfolio')}
            className="block w-full text-left py-3 text-sm font-medium text-[#0A0A0A] border-b border-[#0A0A0A]/5"
          >
            Portfolio
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('typologies')}
            className="block w-full text-left py-3 text-sm font-medium text-[#0A0A0A] border-b border-[#0A0A0A]/5"
          >
            Typologies
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('advisory')}
            className="block w-full text-left py-3 text-sm font-medium text-[#0A0A0A] border-b border-[#0A0A0A]/5"
          >
            Advisory
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('contact')}
            className="block w-full text-left py-3 text-sm font-medium text-[#0A0A0A] border-b border-[#0A0A0A]/5"
          >
            Contact
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenAdmin();
            }}
            className="block w-full text-left py-3 text-sm font-medium text-[#8A692C]"
          >
            {isAdminAuthenticated ? 'Administrator Desk' : 'Private Office Login'}
          </button>
          <div className="pt-3">
            <button
              type="button"
              onClick={() => handleLinkClick('contact')}
              className="w-full py-3 text-xs font-medium tracking-[0.14em] uppercase bg-[#0A0A0A] text-[#FAF9F6]"
            >
              Inquire
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
