import { MessageCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AdminPortal } from './components/AdminPortal';
import { ContactSection } from './components/ContactSection';
import { EditorialSections } from './components/EditorialSections';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { PropertyDetailView } from './components/PropertyDetailView';
import { PropertyGallery } from './components/PropertyGallery';
import { isSupabaseConfigured } from './lib/supabase';
import {
  fetchProperties,
  fetchPropertyBySlugOrId,
  fetchSiteSettings,
  recordReferralClick,
} from './services/propertyService';
import type {
  Property,
  PropertyFilters,
  PropertyType,
  SiteSettings,
} from './types/property';
import { buildWhatsAppUrl } from './utils/formatters';

type ActiveView = 'home' | 'property' | 'admin';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [properties, setProperties] = useState<Property[]>([]);
  const [loadingProperties, setLoadingProperties] = useState(isSupabaseConfigured);
  const [portfolioError, setPortfolioError] = useState<string | null>(null);

  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [activeReferralCode, setActiveReferralCode] = useState<string | null>(null);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);

  const [siteSettings, setSiteSettings] = useState<SiteSettings>({
    id: 1,
    whatsapp_number:
      (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined)?.trim() || '',
    concierge_email: '',
    concierge_phone: '',
  });

  const [filters, setFilters] = useState<PropertyFilters>({
    search: '',
    continent: 'All',
    country: 'All',
    city: '',
    propertyType: 'All',
    transactionType: 'All',
  });

  const loadPortfolio = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoadingProperties(false);
      setProperties([]);
      return;
    }

    setLoadingProperties(true);
    setPortfolioError(null);
    try {
      const [list, settings] = await Promise.all([
        fetchProperties(),
        fetchSiteSettings(),
      ]);
      setProperties(list);
      setSiteSettings(settings);
    } catch (err) {
      setPortfolioError(
        err instanceof Error
          ? err.message
          : 'Unable to connect to the Supabase portfolio database.'
      );
    } finally {
      setLoadingProperties(false);
    }
  }, []);

  // Initial load + URL query routing (?property=...&ref=... or #admin)
  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      await loadPortfolio();

      if (typeof window === 'undefined' || !mounted) return;
      const params = new URLSearchParams(window.location.search);
      const propertyParam = params.get('property');
      const refParam = params.get('ref');

      if (refParam && refParam.trim()) {
        setActiveReferralCode(refParam.trim());
      }

      if (window.location.hash === '#admin') {
        setActiveView('admin');
        return;
      }

      if (propertyParam && isSupabaseConfigured) {
        try {
          const prop = await fetchPropertyBySlugOrId(propertyParam);
          if (prop && mounted) {
            setSelectedProperty(prop);
            setActiveView('property');
            if (refParam && refParam.trim()) {
              recordReferralClick(prop.id, refParam.trim());
            }
          }
        } catch {
          // Stay on home if lookup fails
        }
      }
    }

    bootstrap();
    return () => {
      mounted = false;
    };
  }, [loadPortfolio]);

  const syncUrlParams = (propertySlug?: string | null, hash?: string) => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (propertySlug) {
      url.searchParams.set('property', propertySlug);
      url.hash = '';
    } else {
      url.searchParams.delete('property');
      url.searchParams.delete('ref');
      url.hash = hash || '';
    }
    window.history.replaceState({}, '', url.toString());
  };

  const handleNavigateHome = (sectionId?: string) => {
    setActiveView('home');
    setSelectedProperty(null);
    syncUrlParams(null);
    if (sectionId) {
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectProperty = (property: Property) => {
    setSelectedProperty(property);
    setActiveView('property');
    syncUrlParams(property.slug || property.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAdmin = () => {
    setActiveView('admin');
    syncUrlParams(null, '#admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFilterByTypology = (type: PropertyType) => {
    setFilters((prev) => ({
      ...prev,
      propertyType: type,
    }));
    handleNavigateHome('portfolio');
  };

  const floatingWhatsappHref = buildWhatsAppUrl(
    siteSettings.whatsapp_number,
    selectedProperty
      ? `Hello HAVEN & KEY, I would like to inquire about "${selectedProperty.title}" in ${selectedProperty.city}, ${selectedProperty.country}.`
      : 'Hello HAVEN & KEY, I would like to speak with a private real estate advisor.'
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#0A0A0A]">
      <Navbar
        activeView={activeView}
        isAdminAuthenticated={isAdminAuthenticated}
        onNavigateHome={handleNavigateHome}
        onOpenAdmin={handleOpenAdmin}
      />

      {activeView === 'home' && (
        <main className="flex-1">
          <HeroSection
            onExplorePortfolio={() => handleNavigateHome('portfolio')}
            onPrivateInquiry={() => handleNavigateHome('contact')}
          />

          <PropertyGallery
            properties={properties}
            loading={loadingProperties}
            error={portfolioError}
            isSupabaseConfigured={isSupabaseConfigured}
            filters={filters}
            onFiltersChange={setFilters}
            onSelectProperty={handleSelectProperty}
            onOpenAdmin={handleOpenAdmin}
          />

          <EditorialSections
            onFilterByType={handleFilterByTypology}
            onScrollToContact={() => handleNavigateHome('contact')}
          />

          <ContactSection
            siteSettings={siteSettings}
            isSupabaseConfigured={isSupabaseConfigured}
          />
        </main>
      )}

      {activeView === 'property' && selectedProperty && (
        <PropertyDetailView
          property={selectedProperty}
          referralCode={activeReferralCode}
          siteSettings={siteSettings}
          isSupabaseConfigured={isSupabaseConfigured}
          onBack={() => handleNavigateHome('portfolio')}
        />
      )}

      {activeView === 'admin' && (
        <AdminPortal
          properties={properties}
          siteSettings={siteSettings}
          isSupabaseConfigured={isSupabaseConfigured}
          onRefreshPortfolio={loadPortfolio}
          onSiteSettingsUpdated={setSiteSettings}
          onViewProperty={handleSelectProperty}
          onExitAdmin={() => handleNavigateHome()}
          onAuthChanged={setIsAdminAuthenticated}
        />
      )}

      <Footer
        siteSettings={siteSettings}
        onNavigateHome={handleNavigateHome}
        onOpenAdmin={handleOpenAdmin}
      />

      {/* Discreet Floating WhatsApp Concierge Action (only when configured & outside Admin) */}
      {floatingWhatsappHref && activeView !== 'admin' && (
        <a
          href={floatingWhatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Contact HAVEN & KEY on WhatsApp"
          className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2.5 px-4 py-3 bg-[#0A0A0A] hover:bg-[#1E1E1E] text-[#FAF9F6] border border-[#C5A059]/60 shadow-lg text-xs font-medium tracking-[0.12em] uppercase transition-transform duration-200 hover:-translate-y-0.5"
        >
          <MessageCircle className="w-4 h-4 text-[#C5A059]" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
      )}
    </div>
  );
}
