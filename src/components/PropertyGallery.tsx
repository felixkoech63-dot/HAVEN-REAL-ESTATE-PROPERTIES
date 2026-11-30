import { Building2, RotateCcw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ALL_COUNTRIES,
  CONTINENTS,
  COUNTRIES_BY_CONTINENT,
  PROPERTY_TYPES,
} from '../data/worldLocations';
import type { Property, PropertyFilters } from '../types/property';
import { formatOriginalPrice, getCoverImageUrl } from '../utils/formatters';

interface PropertyGalleryProps {
  properties: Property[];
  loading: boolean;
  error: string | null;
  isSupabaseConfigured: boolean;
  filters: PropertyFilters;
  onFiltersChange: (next: PropertyFilters) => void;
  onSelectProperty: (property: Property) => void;
  onOpenAdmin: () => void;
}

function PropertyImageFallback({ title }: { title: string }) {
  return (
    <div className="w-full h-full bg-gradient-to-br from-[#181818] via-[#121212] to-[#0A0A0A] flex flex-col items-center justify-center p-6 text-center">
      <Building2 className="w-8 h-8 text-[#C5A059]/70 mb-3 stroke-[1.25]" />
      <span className="font-editorial text-lg text-[#FAF9F6]/80 line-clamp-2 max-w-[220px]">
        {title}
      </span>
    </div>
  );
}

function PropertyCardImage({
  url,
  title,
}: {
  url: string | null;
  title: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!url || failed) {
    return <PropertyImageFallback title={title} />;
  }

  return (
    <img
      src={url}
      alt={title}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
    />
  );
}

export function PropertyGallery({
  properties,
  loading,
  error,
  isSupabaseConfigured,
  filters,
  onFiltersChange,
  onSelectProperty,
  onOpenAdmin,
}: PropertyGalleryProps) {
  const availableCountries = useMemo(() => {
    if (filters.continent === 'All') return ALL_COUNTRIES;
    return COUNTRIES_BY_CONTINENT[filters.continent] || ALL_COUNTRIES;
  }, [filters.continent]);

  const availableCities = useMemo(() => {
    const citySet = new Set<string>();
    properties.forEach((p) => {
      if (filters.continent !== 'All' && p.continent !== filters.continent) return;
      if (filters.country !== 'All' && p.country !== filters.country) return;
      if (p.city) citySet.add(p.city);
    });
    return Array.from(citySet).sort((a, b) => a.localeCompare(b));
  }, [properties, filters.continent, filters.country]);

  const filteredProperties = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const cityQuery = filters.city.trim().toLowerCase();

    return properties.filter((p) => {
      if (filters.continent !== 'All' && p.continent !== filters.continent) return false;
      if (filters.country !== 'All' && p.country !== filters.country) return false;
      if (cityQuery && cityQuery !== 'all') {
        if (!p.city.toLowerCase().includes(cityQuery)) return false;
      }
      if (filters.propertyType !== 'All' && p.property_type !== filters.propertyType) {
        return false;
      }
      if (
        filters.transactionType !== 'All' &&
        p.transaction_type !== filters.transactionType
      ) {
        return false;
      }
      if (q) {
        const haystack = [
          p.title,
          p.subtitle || '',
          p.city,
          p.country,
          p.continent,
          p.property_type,
          p.description,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [properties, filters]);

  const hasActiveFilters =
    filters.search !== '' ||
    filters.continent !== 'All' ||
    filters.country !== 'All' ||
    filters.city !== '' ||
    filters.propertyType !== 'All' ||
    filters.transactionType !== 'All';

  const resetFilters = () => {
    onFiltersChange({
      search: '',
      continent: 'All',
      country: 'All',
      city: '',
      propertyType: 'All',
      transactionType: 'All',
    });
  };

  return (
    <section
      id="portfolio"
      className="bg-[#FAF9F6] text-[#0A0A0A] py-20 md:py-28 border-b border-[#0A0A0A]/10"
    >
      <div className="max-w-[1360px] mx-auto px-6 md:px-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-[#0A0A0A]/10">
          <div>
            <p className="text-[12px] tracking-[0.18em] uppercase text-[#8A692C] mb-2">
              Global Portfolio
            </p>
            <h2 className="font-editorial text-3xl md:text-5xl font-normal tracking-[-0.01em] text-[#0A0A0A] [text-wrap:balance]">
              Curated Residences &amp; Land
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F2EFE9] border border-[#0A0A0A]/10 self-start md:self-auto">
            {(['All', 'Sale', 'Rent'] as const).map((tx) => {
              const active = filters.transactionType === tx;
              const label = tx === 'All' ? 'All Listings' : `For ${tx}`;
              return (
                <button
                  key={tx}
                  type="button"
                  onClick={() =>
                    onFiltersChange({ ...filters, transactionType: tx })
                  }
                  className={`px-4 py-2 text-xs font-medium tracking-[0.06em] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#0A0A0A] text-[#FAF9F6]'
                      : 'text-[#0A0A0A]/70 hover:text-[#0A0A0A]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Global Search & Multi-Tier Filter Bar */}
        <div className="py-8 border-b border-[#0A0A0A]/10 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
            {/* Keyword Search */}
            <div className="lg:col-span-2 relative">
              <label htmlFor="portfolio-search" className="sr-only">
                Search residences
              </label>
              <Search className="w-4 h-4 text-[#0A0A0A]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="portfolio-search"
                type="text"
                value={filters.search}
                onChange={(e) =>
                  onFiltersChange({ ...filters, search: e.target.value })
                }
                placeholder="Search residence, architecture, or destination..."
                className="w-full h-11 pl-10 pr-4 bg-white border border-[#0A0A0A]/15 text-sm text-[#0A0A0A] placeholder:text-[#0A0A0A]/40 focus:outline-none focus:border-[#0A0A0A]"
              />
            </div>

            {/* Continent */}
            <div>
              <label htmlFor="filter-continent" className="sr-only">
                Continent
              </label>
              <select
                id="filter-continent"
                value={filters.continent}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    continent: e.target.value as PropertyFilters['continent'],
                    country: 'All',
                    city: '',
                  })
                }
                className="w-full h-11 px-3.5 bg-white border border-[#0A0A0A]/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
              >
                <option value="All">All Continents</option>
                {CONTINENTS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Country (all world countries) */}
            <div>
              <label htmlFor="filter-country" className="sr-only">
                Country
              </label>
              <select
                id="filter-country"
                value={filters.country}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    country: e.target.value,
                    city: '',
                  })
                }
                className="w-full h-11 px-3.5 bg-white border border-[#0A0A0A]/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
              >
                <option value="All">All Countries</option>
                {availableCountries.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>
            </div>

            {/* City */}
            <div>
              <label htmlFor="filter-city" className="sr-only">
                City
              </label>
              <input
                id="filter-city"
                type="text"
                list="available-cities-list"
                value={filters.city}
                onChange={(e) =>
                  onFiltersChange({ ...filters, city: e.target.value })
                }
                placeholder="Any City"
                className="w-full h-11 px-3.5 bg-white border border-[#0A0A0A]/15 text-sm text-[#0A0A0A] placeholder:text-[#0A0A0A]/45 focus:outline-none focus:border-[#0A0A0A]"
              />
              <datalist id="available-cities-list">
                {availableCities.map((city) => (
                  <option key={city} value={city} />
                ))}
              </datalist>
            </div>

            {/* Property Type */}
            <div>
              <label htmlFor="filter-type" className="sr-only">
                Property Type
              </label>
              <select
                id="filter-type"
                value={filters.propertyType}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    propertyType: e.target.value as PropertyFilters['propertyType'],
                  })
                }
                className="w-full h-11 px-3.5 bg-white border border-[#0A0A0A]/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
              >
                <option value="All">All Property Types</option>
                {PROPERTY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[#0A0A0A]/60 pt-1">
            <span className="tabular-nums">
              {loading
                ? 'Loading portfolio...'
                : `${filteredProperties.length} ${
                    filteredProperties.length === 1 ? 'residence' : 'residences'
                  } displayed`}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8A692C] hover:text-[#0A0A0A] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Gallery States */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pt-12">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="bg-white border border-[#0A0A0A]/10 overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-[#F2EFE9]" />
                <div className="p-6 space-y-3">
                  <div className="h-3 w-32 bg-[#F2EFE9]" />
                  <div className="h-6 w-3/4 bg-[#F2EFE9]" />
                  <div className="h-4 w-1/2 bg-[#F2EFE9]" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="mt-12 bg-white border border-[#0A0A0A]/15 p-10 text-center max-w-2xl mx-auto">
            <p className="text-xs tracking-[0.16em] uppercase text-[#8A692C] mb-2">
              Portfolio Connection Notice
            </p>
            <h3 className="font-editorial text-2xl text-[#0A0A0A] mb-3">
              Unable to Retrieve Listings
            </h3>
            <p className="text-sm text-[#0A0A0A]/70 leading-relaxed mb-6">
              {error}
            </p>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="px-6 py-3 bg-[#0A0A0A] text-[#FAF9F6] text-xs font-medium tracking-[0.12em] uppercase hover:bg-[#1E1E1E] transition-colors cursor-pointer"
            >
              Open Private Office Setup
            </button>
          </div>
        ) : filteredProperties.length === 0 ? (
          <div className="mt-12 bg-white border border-[#0A0A0A]/10 p-10 md:p-14 text-center max-w-2xl mx-auto">
            <p className="text-[12px] tracking-[0.18em] uppercase text-[#8A692C] mb-3">
              {isSupabaseConfigured ? 'Private Registry' : 'Supabase Ready'}
            </p>
            <h3 className="font-editorial text-2xl md:text-3xl text-[#0A0A0A] mb-3">
              {properties.length === 0
                ? 'No Residences Published Yet'
                : 'No Matching Residences Found'}
            </h3>
            <p className="text-sm text-[#0A0A0A]/65 leading-relaxed mb-8 max-w-lg mx-auto">
              {properties.length === 0
                ? isSupabaseConfigured
                  ? 'Your Supabase project is connected. Sign in to the Private Office to publish your first villa, penthouse, beachfront residence, or estate.'
                  : 'Connect your existing Supabase project via environment variables and apply the provided schema to begin publishing global luxury properties.'
                : 'Adjust your continent, country, city, or property type filters to view available residences.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-6 py-3 border border-[#0A0A0A]/20 text-xs font-medium tracking-[0.12em] uppercase text-[#0A0A0A] hover:border-[#0A0A0A] transition-colors cursor-pointer"
                >
                  Clear All Filters
                </button>
              )}
              <button
                type="button"
                onClick={onOpenAdmin}
                className="px-6 py-3 bg-[#0A0A0A] text-[#FAF9F6] text-xs font-medium tracking-[0.12em] uppercase hover:bg-[#1E1E1E] transition-colors cursor-pointer"
              >
                {isSupabaseConfigured
                  ? 'Administrator Login'
                  : 'View Connection Guide'}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pt-12">
            {filteredProperties.map((property) => {
              const coverUrl = getCoverImageUrl(property);
              const specs: string[] = [];
              if (property.bedrooms !== null && property.bedrooms !== undefined) {
                specs.push(`${property.bedrooms} Bed`);
              }
              if (property.bathrooms !== null && property.bathrooms !== undefined) {
                specs.push(`${property.bathrooms} Bath`);
              }
              if (property.interior_area !== null && property.interior_area !== undefined) {
                specs.push(
                  `${property.interior_area.toLocaleString('en-US')} ${property.interior_unit}`
                );
              }

              return (
                <article
                  key={property.id}
                  onClick={() => onSelectProperty(property)}
                  className="group bg-white border border-[#0A0A0A]/10 hover:border-[#C5A059] transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#141414]">
                    <PropertyCardImage url={coverUrl} title={property.title} />
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      {/* Unboxed Metadata Line (Zero-Pill Rule) */}
                      <div className="flex items-center gap-2 text-[11px] tracking-[0.14em] uppercase text-[#8A692C] mb-2">
                        <span>{property.property_type}</span>
                        <span aria-hidden="true">·</span>
                        <span>For {property.transaction_type}</span>
                        {property.status !== 'Available' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#0A0A0A]/65">{property.status}</span>
                          </>
                        )}
                      </div>

                      <h3 className="font-editorial text-2xl font-normal text-[#0A0A0A] leading-snug group-hover:text-[#8A692C] transition-colors">
                        {property.title}
                      </h3>

                      <p className="mt-1.5 text-sm text-[#0A0A0A]/65">
                        {property.city}, {property.country}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#0A0A0A]/8 flex items-baseline justify-between gap-4">
                      <span className="text-base font-medium text-[#0A0A0A] tabular-nums">
                        {formatOriginalPrice(
                          property.price,
                          property.currency,
                          property.transaction_type
                        )}
                      </span>

                      {specs.length > 0 && (
                        <span className="text-xs text-[#0A0A0A]/55 tabular-nums truncate">
                          {specs.join(' · ')}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
