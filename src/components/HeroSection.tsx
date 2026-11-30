import { ArrowRight } from 'lucide-react';

interface HeroSectionProps {
  onExplorePortfolio: () => void;
  onPrivateInquiry: () => void;
}

export function HeroSection({
  onExplorePortfolio,
  onPrivateInquiry,
}: HeroSectionProps) {
  return (
    <section className="relative bg-[#0A0A0A] text-[#FAF9F6] overflow-hidden">
      <div className="relative min-h-[78vh] lg:min-h-[84vh] flex items-end">
        <img
          src="/src/assets/images/hero_cliffside_villa_1796047335829.jpg"
          alt="Minimalist limestone and glass cliffside villa overlooking calm sea at twilight"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        {/* Measured scrim for crisp WCAG AA contrast across image */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/90 via-[#0A0A0A]/45 to-[#0A0A0A]/25"
        />

        <div className="relative z-10 w-full max-w-[1360px] mx-auto px-6 md:px-10 py-16 md:py-24">
          <div className="max-w-2xl">
            <p className="text-[12px] tracking-[0.22em] uppercase text-[#C5A059] mb-4">
              International Real Estate &amp; Private Advisory
            </p>
            <h1 className="font-editorial text-[clamp(2.5rem,5vw,4.5rem)] leading-[1.04] font-normal tracking-[-0.01em] text-[#FAF9F6] [text-wrap:balance]">
              Luxury Living Without Borders
            </h1>
            <p className="mt-5 text-base md:text-lg leading-relaxed text-[#FAF9F6]/85 max-w-xl font-normal">
              HAVEN &amp; KEY connects discerning buyers and tenants with extraordinary villas,
              penthouses, coastal estates, and architectural land across every continent.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={onExplorePortfolio}
                className="inline-flex items-center gap-3 px-7 py-3.5 bg-[#C5A059] hover:bg-[#B28D47] text-[#0A0A0A] text-xs font-semibold tracking-[0.14em] uppercase transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF9F6]"
              >
                <span>Explore Portfolio</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onPrivateInquiry}
                className="inline-flex items-center py-2 text-xs font-medium tracking-[0.14em] uppercase text-[#FAF9F6]/90 hover:text-[#C5A059] border-b border-[#FAF9F6]/30 hover:border-[#C5A059] transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
              >
                Private Advisory
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
