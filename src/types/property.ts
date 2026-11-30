export type PropertyType =
  | 'Villa'
  | 'Mansion'
  | 'Apartment'
  | 'Penthouse'
  | 'Beachfront Home'
  | 'Land';

export type TransactionType = 'Sale' | 'Rent';

export type PropertyStatus = 'Available' | 'Under Offer' | 'Sold' | 'Rented';

export type Continent =
  | 'Africa'
  | 'Asia'
  | 'Europe'
  | 'North America'
  | 'South America'
  | 'Oceania';

export interface PropertyImage {
  id: string;
  property_id: string;
  storage_path: string | null;
  url: string;
  caption: string | null;
  sort_order: number;
  is_cover: boolean;
  created_at: string;
}

export interface Property {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  property_type: PropertyType;
  transaction_type: TransactionType;
  status: PropertyStatus;
  price: number;
  currency: string;
  continent: Continent;
  country: string;
  city: string;
  address_line: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  interior_area: number | null;
  interior_unit: 'sqm' | 'sqft';
  land_area: number | null;
  land_unit: 'sqm' | 'sqft' | 'acres' | 'hectares';
  year_built: number | null;
  description: string;
  features: string[];
  featured: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  images?: PropertyImage[];
}

export interface PropertyFormInput {
  title: string;
  subtitle: string;
  property_type: PropertyType;
  transaction_type: TransactionType;
  status: PropertyStatus;
  price: number;
  currency: string;
  continent: Continent;
  country: string;
  city: string;
  address_line: string;
  bedrooms: number | null;
  bathrooms: number | null;
  interior_area: number | null;
  interior_unit: 'sqm' | 'sqft';
  land_area: number | null;
  land_unit: 'sqm' | 'sqft' | 'acres' | 'hectares';
  year_built: number | null;
  description: string;
  features: string[];
  featured: boolean;
}

export interface PropertyFilters {
  search: string;
  continent: Continent | 'All';
  country: string;
  city: string;
  propertyType: PropertyType | 'All';
  transactionType: TransactionType | 'All';
}

export interface ReferralLink {
  id: string;
  property_id: string;
  code: string;
  partner_name: string;
  partner_email: string | null;
  notes: string | null;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  property?: Pick<Property, 'id' | 'slug' | 'title' | 'city' | 'country'>;
}

export interface ReferralClick {
  id: string;
  referral_link_id: string | null;
  property_id: string;
  referral_code: string;
  referrer_source: string | null;
  device_type: string | null;
  user_agent: string | null;
  clicked_at: string;
  property?: Pick<Property, 'id' | 'slug' | 'title' | 'city' | 'country'>;
  referral_link?: Pick<ReferralLink, 'id' | 'partner_name' | 'code'>;
}

export interface Inquiry {
  id: string;
  property_id: string | null;
  property_title: string | null;
  referral_code: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  preferred_contact: 'Email' | 'WhatsApp' | 'Phone';
  message: string;
  status: 'New' | 'Contacted' | 'Archived';
  created_at: string;
}

export interface SiteSettings {
  id: number;
  whatsapp_number: string;
  concierge_email: string;
  concierge_phone: string;
  updated_at?: string;
}
