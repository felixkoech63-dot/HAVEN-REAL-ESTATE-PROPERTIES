import { ArrowUpRight } from 'lucide-react';
import type { PropertyType } from '../types/property';

interface EditorialSectionsProps {
  onFilterByType: (type: PropertyType) => void;
  onScrollToContact: () => void;
}

const TYPOLOGIES: {
  title: string;
  subtitle: string;
  filterType: PropertyType;
  image: string;
  alt: string;
}[] = [
  {
    title: 'Coastal & Beachfront Pavilions',
    subtitle: 'Private oceanfront sanctuaries and cliffside architectural residences.',
    filterType: 'Beachfront Home',
    image: '/src/assets/images/typology_beachfront_pavilion_1796047336656.jpg',
    alt: 'Beachfront architectural pavilion with teak timber eaves and infinity pool by the sea',
  },
  {
    title: 'Metropolitan Penthouses',
    subtitle: 'Skyline residences defined by volume, privacy, and panoramic light.',
    filterType: 'Penthouse',
    image: '/src/assets/images/typology_penthouse_skyline_1796047336385.jpg',
    alt: 'Urban penthouse salon with black steel windows overlooking twilight skyline',
  },
  {
    title: 'Alpine Villas & Private Estates',
    subtitle: 'Secluded mountain retreats, heritage mansions, and unspoiled land.',
    filterType: 'Villa',
    image: '/src/assets/images/typology_alpine_estate_1796047337702.jpg',
    alt: 'Contemporary stone and timber alpine villa set against snowy mountain ridges at dusk',
  },
];

export function EditorialSections({
  onFilterByType,
  onScrollToContact,
}: EditorialSectionsProps) {
  return (
    <>
      {/* Architectural Typologies */}
      <section
        id="typologies"
        className="bg-[#0A0A0A] text-[#FAF9F6] py-20 md:py-28 border-b border-white/10"
      >
        <div className="max-w-[1360px] mx-auto px-6 md:px-10">
          <div className="max-w-2xl mb-14">
            <p className="text-[12px] tracking-[0.18em] uppercase text-[#C5A059] mb-3">
              Architectural Typologies
            </p>
            <h2 className="font-editorial text-3xl md:text-5xl font-normal tracking-[-0.01em] text-[#FAF9F6] [text-wrap:balance]">
              Defined by Setting, Materiality, and Permanence
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {TYPOLOGIES.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => onFilterByType(item.filterType)}
                className="group text-left bg-[#141414] border border-white/10 hover:border-[#C5A059] transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#1A1A1A] w-full">
                  <img
                    src={item.image}
                    alt={item.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-editorial text-2xl font-normal text-[#FAF9F6] group-hover:text-[#C5A059] transition-colors">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#FAF9F6]/65 leading-relaxed">
                      {item.subtitle}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between text-xs tracking-[0.12em] uppercase text-[#C5A059]">
                    <span>Filter {item.filterType}s</span>
                    <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Private Cross-Border Advisory */}
      <section
        id="advisory"
        className="bg-white text-[#0A0A0A] py-20 md:py-28 border-b border-[#0A0A0A]/10"
      >
        <div className="max-w-[1360px] mx-auto px-6 md:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
            <div className="lg:col-span-6">
              <div className="aspect-[4/3] lg:h-full overflow-hidden bg-[#F2EFE9]">
                <img
                  src="/src/assets/images/editorial_travertine_foyer_1796047335236.jpg"
                  alt="Double-height travertine foyer with curved black steel and champagne brass staircase"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-[12px] tracking-[0.18em] uppercase text-[#8A692C] mb-3">
                Cross-Border Advisory
              </p>
              <h2 className="font-editorial text-3xl md:text-5xl font-normal tracking-[-0.01em] text-[#0A0A0A] [text-wrap:balance]">
                Discreet Representation Across Every Jurisdiction
              </h2>
              <p className="mt-5 text-base text-[#0A0A0A]/75 leading-relaxed">
                Acquiring or leasing flagship real estate across borders demands local market
                fluency, clear valuation in native currency, and direct communication with
                principals.
              </p>

              <div className="mt-8 divide-y divide-[#0A0A0A]/10 border-t border-b border-[#0A0A0A]/10">
                <div className="py-4">
                  <h3 className="font-sans text-sm font-semibold text-[#0A0A0A]">
                    01. Original Currency Precision
                  </h3>
                  <p className="mt-1 text-sm text-[#0A0A0A]/65">
                    Every estate is listed and negotiated in its native market currency—from Euros
                    and Swiss Francs to Emirati Dirhams, Yen, and US Dollars.
                  </p>
                </div>
                <div className="py-4">
                  <h3 className="font-sans text-sm font-semibold text-[#0A0A0A]">
                    02. Direct Principal &amp; Partner Referrals
                  </h3>
                  <p className="mt-1 text-sm text-[#0A0A0A]/65">
                    Dedicated property referral links allow international family offices and
                    partner brokers to share private dossiers seamlessly.
                  </p>
                </div>
                <div className="py-4">
                  <h3 className="font-sans text-sm font-semibold text-[#0A0A0A]">
                    03. Direct Concierge Access
                  </h3>
                  <p className="mt-1 text-sm text-[#0A0A0A]/65">
                    Connect with our advisory desk immediately by private dossier inquiry or
                    direct WhatsApp consultation.
                  </p>
                </div>
              </div>

              <div className="mt-8">
                <button
                  type="button"
                  onClick={onScrollToContact}
                  className="px-7 py-3.5 bg-[#0A0A0A] text-[#FAF9F6] text-xs font-medium tracking-[0.14em] uppercase hover:bg-[#1E1E1E] transition-colors cursor-pointer"
                >
                  Request Private Consultation
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
