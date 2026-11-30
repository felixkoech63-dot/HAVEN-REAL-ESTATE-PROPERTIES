import { supabase } from '../lib/supabase';
import type {
  Inquiry,
  Property,
  PropertyFormInput,
  PropertyImage,
  ReferralClick,
  ReferralLink,
  SiteSettings,
} from '../types/property';
import { detectDeviceType, slugifyTitle } from '../utils/formatters';

const STORAGE_BUCKET = 'property-images';
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

function requireClient() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.'
    );
  }
  return supabase;
}

export async function checkIsAdmin(userId: string): Promise<boolean> {
  if (!supabase) return false;
  const { data, error } = await supabase
    .from('admin_users')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) return false;
  return Boolean(data?.user_id);
}

export async function fetchProperties(): Promise<Property[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('properties')
    .select('*, images:property_images(*)')
    .order('featured', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  return (data || []).map((item) => ({
    ...item,
    price: Number(item.price),
    images: ((item.images as PropertyImage[]) || []).sort(
      (a, b) => a.sort_order - b.sort_order
    ),
  }));
}

export async function fetchPropertyBySlugOrId(
  slugOrId: string
): Promise<Property | null> {
  if (!supabase) return null;
  const clean = slugOrId.trim();
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      clean
    );

  const query = supabase
    .from('properties')
    .select('*, images:property_images(*)');

  const { data, error } = isUuid
    ? await query.eq('id', clean).maybeSingle()
    : await query.eq('slug', clean).maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  return {
    ...data,
    price: Number(data.price),
    images: ((data.images as PropertyImage[]) || []).sort(
      (a, b) => a.sort_order - b.sort_order
    ),
  };
}

export async function createProperty(
  input: PropertyFormInput,
  userId: string
): Promise<Property> {
  const client = requireClient();
  const slug = slugifyTitle(input.title);

  const { data, error } = await client
    .from('properties')
    .insert({
      slug,
      title: input.title.trim(),
      subtitle: input.subtitle.trim() || null,
      property_type: input.property_type,
      transaction_type: input.transaction_type,
      status: input.status,
      price: input.price,
      currency: input.currency.toUpperCase().trim(),
      continent: input.continent,
      country: input.country.trim(),
      city: input.city.trim(),
      address_line: input.address_line.trim() || null,
      bedrooms: input.bedrooms,
      bathrooms: input.bathrooms,
      interior_area: input.interior_area,
      interior_unit: input.interior_unit,
      land_area: input.land_area,
      land_unit: input.land_unit,
      year_built: input.year_built,
      description: input.description.trim(),
      features: input.features.map((f) => f.trim()).filter(Boolean),
      featured: input.featured,
      created_by: userId,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return { ...data, price: Number(data.price), images: [] };
}

export async function updateProperty(
  id: string,
  input: PropertyFormInput
): Promise<Property> {
  const client = requireClient();

  const { data, error } = await client
    .from('properties')
    .update({
      title: input.title.trim(),
      subtitle: input.subtitle.trim() || null,
      property_type: input.property_type,
      transaction_type: input.transaction_type,
      status: input.status,
      price: input.price,
      currency: input.currency.toUpperCase().trim(),
      continent: input.continent,
      country: input.country.trim(),
      city: input.city.trim(),
      address_line: input.address_line.trim() || null,
      bedrooms: input.bedrooms,
      bathrooms: input.bathrooms,
      interior_area: input.interior_area,
      interior_unit: input.interior_unit,
      land_area: input.land_area,
      land_unit: input.land_unit,
      year_built: input.year_built,
      description: input.description.trim(),
      features: input.features.map((f) => f.trim()).filter(Boolean),
      featured: input.featured,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('*, images:property_images(*)')
    .single();

  if (error) throw new Error(error.message);
  return {
    ...data,
    price: Number(data.price),
    images: ((data.images as PropertyImage[]) || []).sort(
      (a, b) => a.sort_order - b.sort_order
    ),
  };
}

export async function deleteProperty(property: Property): Promise<void> {
  const client = requireClient();
  const storagePaths = (property.images || [])
    .map((img) => img.storage_path)
    .filter((p): p is string => Boolean(p));

  if (storagePaths.length > 0) {
    await client.storage.from(STORAGE_BUCKET).remove(storagePaths);
  }

  const { error } = await client.from('properties').delete().eq('id', property.id);
  if (error) throw new Error(error.message);
}

export async function uploadPropertyImages(
  propertyId: string,
  files: File[],
  startingOrder: number,
  makeFirstCover: boolean
): Promise<PropertyImage[]> {
  const client = requireClient();
  const uploaded: PropertyImage[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      throw new Error(`Unsupported file format (${file.name}). Use JPG, PNG, WebP, or AVIF.`);
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error(`File "${file.name}" exceeds the 10MB limit.`);
    }

    const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const storagePath = `properties/${propertyId}/${fileName}`;

    const { error: uploadError } = await client.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) throw new Error(uploadError.message);

    const { data: publicUrlData } = client.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(storagePath);

    const { data: row, error: insertError } = await client
      .from('property_images')
      .insert({
        property_id: propertyId,
        storage_path: storagePath,
        url: publicUrlData.publicUrl,
        sort_order: startingOrder + i,
        is_cover: makeFirstCover && i === 0,
      })
      .select('*')
      .single();

    if (insertError) throw new Error(insertError.message);
    uploaded.push(row);
  }

  return uploaded;
}

export async function setCoverImage(propertyId: string, imageId: string): Promise<void> {
  const client = requireClient();
  const { error: clearError } = await client
    .from('property_images')
    .update({ is_cover: false })
    .eq('property_id', propertyId);

  if (clearError) throw new Error(clearError.message);

  const { error: setError } = await client
    .from('property_images')
    .update({ is_cover: true })
    .eq('id', imageId);

  if (setError) throw new Error(setError.message);
}

export async function deletePropertyImage(image: PropertyImage): Promise<void> {
  const client = requireClient();
  if (image.storage_path) {
    await client.storage.from(STORAGE_BUCKET).remove([image.storage_path]);
  }
  const { error } = await client.from('property_images').delete().eq('id', image.id);
  if (error) throw new Error(error.message);
}

export async function fetchReferralLinks(): Promise<ReferralLink[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('referral_links')
    .select('*, property:properties(id, slug, title, city, country)')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
}

export async function createReferralLink(payload: {
  property_id: string;
  code: string;
  partner_name: string;
  partner_email: string;
  notes: string;
  user_id: string;
}): Promise<ReferralLink> {
  const client = requireClient();
  const { data, error } = await client
    .from('referral_links')
    .insert({
      property_id: payload.property_id,
      code: payload.code.trim().toUpperCase(),
      partner_name: payload.partner_name.trim(),
      partner_email: payload.partner_email.trim() || null,
      notes: payload.notes.trim() || null,
      is_active: true,
      created_by: payload.user_id,
    })
    .select('*, property:properties(id, slug, title, city, country)')
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function toggleReferralLink(id: string, isActive: boolean): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('referral_links')
    .update({ is_active: isActive })
    .eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteReferralLink(id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('referral_links').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function recordReferralClick(
  propertyId: string,
  referralCode: string
): Promise<void> {
  if (!supabase) return;
  const cleanCode = referralCode.trim();
  if (!cleanCode) return;

  const sessionKey = `hk_ref_${propertyId}_${cleanCode}`;
  try {
    if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(sessionKey)) {
      return;
    }
  } catch {
    // Ignore restricted storage contexts
  }

  const referrerSource =
    typeof document !== 'undefined' && document.referrer
      ? document.referrer.slice(0, 280)
      : 'Direct';
  const deviceType = detectDeviceType();
  const userAgent =
    typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 280) : '';

  const { error } = await supabase.rpc('record_referral_click', {
    p_property_id: propertyId,
    p_referral_code: cleanCode,
    p_referrer_source: referrerSource,
    p_device_type: deviceType,
    p_user_agent: userAgent,
  });

  if (!error) {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(sessionKey, '1');
      }
    } catch {
      // Ignore
    }
  }
}

export async function fetchReferralClicks(): Promise<ReferralClick[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('referral_clicks')
    .select(
      '*, property:properties(id, slug, title, city, country), referral_link:referral_links(id, partner_name, code)'
    )
    .order('clicked_at', { ascending: false })
    .limit(500);

  if (error) throw new Error(error.message);
  return data || [];
}

export async function submitInquiry(payload: {
  property_id?: string | null;
  property_title?: string | null;
  referral_code?: string | null;
  full_name: string;
  email: string;
  phone: string;
  preferred_contact: 'Email' | 'WhatsApp' | 'Phone';
  message: string;
}): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('inquiries').insert({
    property_id: payload.property_id || null,
    property_title: payload.property_title || null,
    referral_code: payload.referral_code?.trim() || null,
    full_name: payload.full_name.trim(),
    email: payload.email.trim(),
    phone: payload.phone.trim() || null,
    preferred_contact: payload.preferred_contact,
    message: payload.message.trim(),
    status: 'New',
  });

  if (error) throw new Error(error.message);
}

export async function fetchInquiries(): Promise<Inquiry[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('inquiries')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
}

export async function updateInquiryStatus(
  id: string,
  status: 'New' | 'Contacted' | 'Archived'
): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('inquiries').update({ status }).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteInquiry(id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('inquiries').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  const envWhatsapp =
    (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined)?.trim() || '';

  if (!supabase) {
    return {
      id: 1,
      whatsapp_number: envWhatsapp,
      concierge_email: '',
      concierge_phone: '',
    };
  }

  const { data, error } = await supabase
    .from('site_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error || !data) {
    return {
      id: 1,
      whatsapp_number: envWhatsapp,
      concierge_email: '',
      concierge_phone: '',
    };
  }

  return {
    id: 1,
    whatsapp_number: data.whatsapp_number || envWhatsapp || '',
    concierge_email: data.concierge_email || '',
    concierge_phone: data.concierge_phone || '',
    updated_at: data.updated_at,
  };
}

export async function updateSiteSettings(settings: {
  whatsapp_number: string;
  concierge_email: string;
  concierge_phone: string;
}): Promise<SiteSettings> {
  const client = requireClient();
  const { data, error } = await client
    .from('site_settings')
    .upsert({
      id: 1,
      whatsapp_number: settings.whatsapp_number.trim(),
      concierge_email: settings.concierge_email.trim(),
      concierge_phone: settings.concierge_phone.trim(),
      updated_at: new Date().toISOString(),
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data;
}
