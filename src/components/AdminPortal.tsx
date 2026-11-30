import {
  ArrowLeft,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Link2,
  Lock,
  LogOut,
  MessageCircle,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import {
  checkIsAdmin,
  createReferralLink,
  deleteInquiry,
  deleteProperty,
  deleteReferralLink,
  fetchInquiries,
  fetchReferralClicks,
  fetchReferralLinks,
  toggleReferralLink,
  updateInquiryStatus,
  updateSiteSettings,
} from '../services/propertyService';
import type {
  Inquiry,
  Property,
  ReferralClick,
  ReferralLink,
  SiteSettings,
} from '../types/property';
import {
  buildPropertyShareUrl,
  buildWhatsAppUrl,
  formatOriginalPrice,
  generateReferralCode,
  getCoverImageUrl,
} from '../utils/formatters';
import { PropertyFormModal } from './PropertyFormModal';
import { SchemaSetupView } from './SchemaSetupView';

interface AdminPortalProps {
  properties: Property[];
  siteSettings: SiteSettings;
  isSupabaseConfigured: boolean;
  onRefreshPortfolio: () => Promise<void>;
  onSiteSettingsUpdated: (next: SiteSettings) => void;
  onViewProperty: (property: Property) => void;
  onExitAdmin: () => void;
  onAuthChanged: (isAdmin: boolean) => void;
}

type AdminTab = 'overview' | 'properties' | 'referrals' | 'inquiries' | 'setup';

export function AdminPortal({
  properties,
  siteSettings,
  isSupabaseConfigured,
  onRefreshPortfolio,
  onSiteSettingsUpdated,
  onViewProperty,
  onExitAdmin,
  onAuthChanged,
}: AdminPortalProps) {
  const [authLoading, setAuthLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Login form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [referralLinks, setReferralLinks] = useState<ReferralLink[]>([]);
  const [referralClicks, setReferralClicks] = useState<ReferralClick[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [loadingAdminData, setLoadingAdminData] = useState(false);

  // Property editor & delete confirmation
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [showPropertyModal, setShowPropertyModal] = useState(false);
  const [confirmDeleteProperty, setConfirmDeleteProperty] = useState<Property | null>(null);
  const [deletingProperty, setDeletingProperty] = useState(false);

  // Referral link form
  const [refPropertyId, setRefPropertyId] = useState('');
  const [refPartnerName, setRefPartnerName] = useState('');
  const [refPartnerEmail, setRefPartnerEmail] = useState('');
  const [refCode, setRefCode] = useState(() => generateReferralCode('HK'));
  const [refNotes, setRefNotes] = useState('');
  const [creatingRef, setCreatingRef] = useState(false);
  const [refError, setRefError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [clickFilterCode, setClickFilterCode] = useState('All');

  // Settings form
  const [whatsappInput, setWhatsappInput] = useState(siteSettings.whatsapp_number);
  const [conciergeEmailInput, setConciergeEmailInput] = useState(
    siteSettings.concierge_email
  );
  const [conciergePhoneInput, setConciergePhoneInput] = useState(
    siteSettings.concierge_phone
  );
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);

  useEffect(() => {
    setWhatsappInput(siteSettings.whatsapp_number);
    setConciergeEmailInput(siteSettings.concierge_email);
    setConciergePhoneInput(siteSettings.concierge_phone);
  }, [siteSettings]);

  useEffect(() => {
    if (!refPropertyId && properties.length > 0) {
      setRefPropertyId(properties[0].id);
    }
  }, [properties, refPropertyId]);

  const verifySession = useCallback(async () => {
    if (!supabase) {
      setAuthLoading(false);
      setIsAdmin(false);
      onAuthChanged(false);
      return;
    }

    setAuthLoading(true);
    const { data } = await supabase.auth.getSession();
    const sessionUser = data.session?.user;
    if (!sessionUser) {
      setUserId(null);
      setUserEmail(null);
      setIsAdmin(false);
      onAuthChanged(false);
      setAuthLoading(false);
      return;
    }

    setUserId(sessionUser.id);
    setUserEmail(sessionUser.email || null);
    const adminOk = await checkIsAdmin(sessionUser.id);
    setIsAdmin(adminOk);
    onAuthChanged(adminOk);
    setAuthLoading(false);
  }, [onAuthChanged]);

  useEffect(() => {
    verifySession();
    if (!supabase) return;
    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      verifySession();
    });
    return () => {
      listener.subscription.unsubscribe();
    };
  }, [verifySession]);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin || !isSupabaseConfigured) return;
    setLoadingAdminData(true);
    setDashboardError(null);
    try {
      const [links, clicks, inq] = await Promise.all([
        fetchReferralLinks(),
        fetchReferralClicks(),
        fetchInquiries(),
      ]);
      setReferralLinks(links);
      setReferralClicks(clicks);
      setInquiries(inq);
    } catch (err) {
      setDashboardError(
        err instanceof Error ? err.message : 'Unable to load administrator records.'
      );
    } finally {
      setLoadingAdminData(false);
    }
  }, [isAdmin, isSupabaseConfigured]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setLoginError(null);
    setLoginSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      if (error) {
        setLoginError(error.message);
      } else {
        await verifySession();
      }
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : 'Sign-in failed.'
      );
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserId(null);
    setUserEmail(null);
    setIsAdmin(false);
    onAuthChanged(false);
  };

  const handleConfirmDeleteProperty = async () => {
    if (!confirmDeleteProperty) return;
    setDeletingProperty(true);
    try {
      await deleteProperty(confirmDeleteProperty);
      setConfirmDeleteProperty(null);
      await onRefreshPortfolio();
      await loadAdminData();
    } catch (err) {
      setDashboardError(
        err instanceof Error ? err.message : 'Failed to delete property.'
      );
    } finally {
      setDeletingProperty(false);
    }
  };

  const handleCreateReferralLink = async (e: FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setRefError(null);

    if (!refPropertyId) {
      setRefError('Please select a property.');
      return;
    }
    if (refPartnerName.trim().length < 2) {
      setRefError('Please enter a partner or campaign name.');
      return;
    }
    if (refCode.trim().length < 3) {
      setRefError('Referral code must be at least 3 characters.');
      return;
    }

    setCreatingRef(true);
    try {
      const created = await createReferralLink({
        property_id: refPropertyId,
        code: refCode,
        partner_name: refPartnerName,
        partner_email: refPartnerEmail,
        notes: refNotes,
        user_id: userId,
      });
      setReferralLinks((prev) => [created, ...prev]);
      setRefPartnerName('');
      setRefPartnerEmail('');
      setRefNotes('');
      setRefCode(generateReferralCode('HK'));
    } catch (err) {
      setRefError(
        err instanceof Error ? err.message : 'Unable to create referral link.'
      );
    } finally {
      setCreatingRef(false);
    }
  };

  const handleCopyLink = async (key: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSaved(false);
    try {
      const updated = await updateSiteSettings({
        whatsapp_number: whatsappInput,
        concierge_email: conciergeEmailInput,
        concierge_phone: conciergePhoneInput,
      });
      onSiteSettingsUpdated(updated);
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 2500);
    } catch (err) {
      setDashboardError(
        err instanceof Error ? err.message : 'Unable to save settings.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const clicksByCode = useMemo(() => {
    const map = new Map<string, number>();
    referralClicks.forEach((click) => {
      map.set(click.referral_code, (map.get(click.referral_code) || 0) + 1);
    });
    return map;
  }, [referralClicks]);

  const filteredClicks = useMemo(() => {
    if (clickFilterCode === 'All') return referralClicks;
    return referralClicks.filter((c) => c.referral_code === clickFilterCode);
  }, [referralClicks, clickFilterCode]);

  // 1. Supabase Not Configured View
  if (!isSupabaseConfigured) {
    return (
      <main className="bg-[#FAF9F6] text-[#0A0A0A] min-h-screen py-12 md:py-16">
        <div className="max-w-[1100px] mx-auto px-6 md:px-10">
          <button
            type="button"
            onClick={onExitAdmin}
            className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.12em] uppercase text-[#0A0A0A]/70 hover:text-[#0A0A0A] mb-8 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Portfolio</span>
          </button>

          <div className="mb-8">
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#8A692C] mb-2">
              Private Office Configuration
            </p>
            <h1 className="font-editorial text-4xl md:text-5xl text-[#0A0A0A]">
              Connect Your Existing Supabase Project
            </h1>
          </div>

          <SchemaSetupView />
        </div>
      </main>
    );
  }

  // 2. Loading Auth Session
  if (authLoading) {
    return (
      <main className="bg-[#FAF9F6] min-h-[75vh] flex items-center justify-center px-6">
        <p className="text-xs tracking-[0.16em] uppercase text-[#0A0A0A]/60">
          Verifying Private Office Access...
        </p>
      </main>
    );
  }

  // 3. Private Administrator Login Form
  if (!userId) {
    return (
      <main className="bg-[#FAF9F6] min-h-[82vh] flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md bg-white border border-[#0A0A0A]/12 p-8 md:p-10">
          <div className="flex items-center justify-between mb-6">
            <Lock className="w-5 h-5 text-[#8A692C]" />
            <button
              type="button"
              onClick={onExitAdmin}
              className="text-xs tracking-[0.12em] uppercase text-[#0A0A0A]/60 hover:text-[#0A0A0A] cursor-pointer"
            >
              Back to Site
            </button>
          </div>

          <p className="text-[11px] tracking-[0.18em] uppercase text-[#8A692C] mb-2">
            Private Office
          </p>
          <h1 className="font-editorial text-3xl text-[#0A0A0A] mb-2">
            Administrator Sign In
          </h1>
          <p className="text-sm text-[#0A0A0A]/65 mb-7">
            Sign in with your Supabase administrator credentials to manage properties,
            photography, inquiries, and referral analytics.
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-[11px] font-medium tracking-[0.1em] uppercase text-[#0A0A0A]/70 mb-1.5"
              >
                Email Address
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-[11px] font-medium tracking-[0.1em] uppercase text-[#0A0A0A]/70 mb-1.5"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
              />
            </div>

            {loginError && (
              <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2.5">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loginSubmitting}
              className="w-full py-3.5 bg-[#0A0A0A] hover:bg-[#1E1E1E] disabled:opacity-60 text-[#FAF9F6] text-xs font-medium tracking-[0.14em] uppercase transition-colors cursor-pointer"
            >
              {loginSubmitting ? 'Signing In...' : 'Enter Administrator Desk'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  // 4. Signed-in user is not yet registered in public.admin_users
  if (!isAdmin) {
    return (
      <main className="bg-[#FAF9F6] min-h-[82vh] flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-xl bg-white border border-[#0A0A0A]/12 p-8 md:p-10 space-y-5">
          <p className="text-[11px] tracking-[0.18em] uppercase text-[#8A692C]">
            Role Verification Required
          </p>
          <h1 className="font-editorial text-3xl text-[#0A0A0A]">
            Authorize Administrator Account
          </h1>
          <p className="text-sm text-[#0A0A0A]/70 leading-relaxed">
            You are signed in as <span className="font-medium text-[#0A0A0A]">{userEmail}</span>,
            but this user ID is not yet listed in{' '}
            <code className="font-mono text-xs bg-[#F2EFE9] px-1.5 py-0.5">
              public.admin_users
            </code>
            . Run the SQL statement below in your Supabase SQL Editor to grant administrator
            privileges:
          </p>
          <pre className="p-4 bg-[#0A0A0A] text-[#FAF9F6] text-xs font-mono overflow-x-auto">
{`insert into public.admin_users (user_id, email)
values ('${userId}', '${userEmail || 'admin@domain.com'}')
on conflict (user_id) do nothing;`}
          </pre>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={verifySession}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#0A0A0A] text-[#FAF9F6] text-xs font-medium tracking-[0.12em] uppercase cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Verify Access</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-5 py-3 border border-[#0A0A0A]/20 text-xs font-medium tracking-[0.12em] uppercase text-[#0A0A0A] cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </main>
    );
  }

  // 5. Full Authenticated Administrator Dashboard
  return (
    <main className="bg-[#FAF9F6] text-[#0A0A0A] min-h-screen pb-24">
      {/* Admin Top Sub-header */}
      <div className="bg-[#0A0A0A] text-[#FAF9F6] border-b border-white/10">
        <div className="max-w-[1360px] mx-auto px-6 md:px-10 py-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#C5A059] mb-1">
              HAVEN &amp; KEY · Private Office
            </p>
            <h1 className="font-editorial text-3xl md:text-4xl font-normal">
              Portfolio &amp; Referral Administration
            </h1>
            <p className="text-xs text-[#FAF9F6]/60 mt-1">{userEmail}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setEditingProperty(null);
                setShowPropertyModal(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C5A059] hover:bg-[#B28D47] text-[#0A0A0A] text-xs font-semibold tracking-[0.12em] uppercase transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Property</span>
            </button>
            <button
              type="button"
              onClick={onExitAdmin}
              className="px-4 py-2.5 border border-white/20 hover:border-white/50 text-xs tracking-[0.12em] uppercase transition-colors cursor-pointer"
            >
              Public Site
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-white/20 hover:border-white/50 text-xs tracking-[0.12em] uppercase transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-[1360px] mx-auto px-6 md:px-10 flex items-center gap-6 overflow-x-auto border-t border-white/10">
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'properties', label: `Properties (${properties.length})` },
              { id: 'referrals', label: `Referrals & Analytics (${referralClicks.length})` },
              { id: 'inquiries', label: `Inquiries (${inquiries.length})` },
              { id: 'setup', label: 'Settings & Schema' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-4 text-xs font-medium tracking-[0.12em] uppercase whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'border-[#C5A059] text-[#C5A059]'
                  : 'border-transparent text-[#FAF9F6]/65 hover:text-[#FAF9F6]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-[1360px] mx-auto px-6 md:px-10 pt-10">
        {dashboardError && (
          <div
            role="alert"
            className="mb-6 bg-red-50 border border-red-200 text-red-800 px-4 py-3 text-sm flex items-center justify-between"
          >
            <span>{dashboardError}</span>
            <button
              type="button"
              onClick={() => setDashboardError(null)}
              className="text-xs underline ml-4 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white border border-[#0A0A0A]/10 p-6">
                <p className="text-[11px] tracking-[0.14em] uppercase text-[#0A0A0A]/55">
                  Published Properties
                </p>
                <p className="font-editorial text-4xl text-[#0A0A0A] mt-2 tabular-nums">
                  {properties.length}
                </p>
              </div>
              <div className="bg-white border border-[#0A0A0A]/10 p-6">
                <p className="text-[11px] tracking-[0.14em] uppercase text-[#0A0A0A]/55">
                  Client Inquiries
                </p>
                <p className="font-editorial text-4xl text-[#0A0A0A] mt-2 tabular-nums">
                  {inquiries.length}
                </p>
              </div>
              <div className="bg-white border border-[#0A0A0A]/10 p-6">
                <p className="text-[11px] tracking-[0.14em] uppercase text-[#0A0A0A]/55">
                  Active Referral Links
                </p>
                <p className="font-editorial text-4xl text-[#0A0A0A] mt-2 tabular-nums">
                  {referralLinks.filter((r) => r.is_active).length}
                </p>
              </div>
              <div className="bg-white border border-[#0A0A0A]/10 p-6">
                <p className="text-[11px] tracking-[0.14em] uppercase text-[#0A0A0A]/55">
                  Tracked Referral Clicks
                </p>
                <p className="font-editorial text-4xl text-[#8A692C] mt-2 tabular-nums">
                  {referralClicks.length}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white border border-[#0A0A0A]/10 p-6">
                <div className="flex items-center justify-between pb-4 border-b border-[#0A0A0A]/10">
                  <h2 className="font-editorial text-2xl">Recent Inquiries</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('inquiries')}
                    className="text-xs tracking-[0.1em] uppercase text-[#8A692C] hover:text-[#0A0A0A] cursor-pointer"
                  >
                    View All
                  </button>
                </div>
                {loadingAdminData ? (
                  <p className="py-8 text-sm text-[#0A0A0A]/55">Loading...</p>
                ) : inquiries.length === 0 ? (
                  <p className="py-8 text-sm text-[#0A0A0A]/55">
                    No client inquiries recorded yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#0A0A0A]/8">
                    {inquiries.slice(0, 5).map((inq) => (
                      <div key={inq.id} className="py-4">
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-sm font-medium text-[#0A0A0A]">
                            {inq.full_name}
                          </span>
                          <span className="text-[11px] font-mono text-[#8A692C]">
                            {inq.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#0A0A0A]/60 mt-0.5">
                          {inq.property_title || 'General Advisory Inquiry'}
                          {inq.referral_code ? ` · Ref: ${inq.referral_code}` : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#0A0A0A]/10 p-6">
                <div className="flex items-center justify-between pb-4 border-b border-[#0A0A0A]/10">
                  <h2 className="font-editorial text-2xl">Top Referral Links</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('referrals')}
                    className="text-xs tracking-[0.1em] uppercase text-[#8A692C] hover:text-[#0A0A0A] cursor-pointer"
                  >
                    Manage Links
                  </button>
                </div>
                {loadingAdminData ? (
                  <p className="py-8 text-sm text-[#0A0A0A]/55">Loading...</p>
                ) : referralLinks.length === 0 ? (
                  <p className="py-8 text-sm text-[#0A0A0A]/55">
                    Create a property referral link to track partner traffic.
                  </p>
                ) : (
                  <div className="divide-y divide-[#0A0A0A]/8">
                    {referralLinks.slice(0, 5).map((link) => (
                      <div
                        key={link.id}
                        className="py-4 flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#0A0A0A] truncate">
                            {link.partner_name} ·{' '}
                            <span className="font-mono text-xs text-[#8A692C]">
                              {link.code}
                            </span>
                          </p>
                          <p className="text-xs text-[#0A0A0A]/60 truncate">
                            {link.property?.title || 'Property'}
                          </p>
                        </div>
                        <span className="text-sm font-mono tabular-nums text-[#0A0A0A] shrink-0">
                          {clicksByCode.get(link.code) || 0} clicks
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* PROPERTIES TAB */}
        {activeTab === 'properties' && (
          <div className="bg-white border border-[#0A0A0A]/10">
            <div className="p-6 border-b border-[#0A0A0A]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-editorial text-2xl text-[#0A0A0A]">
                  Global Property Registry
                </h2>
                <p className="text-xs text-[#0A0A0A]/60 mt-1">
                  Add, edit, upload photography, or remove listings from your live portfolio.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingProperty(null);
                  setShowPropertyModal(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0A0A0A] text-[#FAF9F6] text-xs font-medium tracking-[0.12em] uppercase cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                <span>New Residence</span>
              </button>
            </div>

            {properties.length === 0 ? (
              <div className="p-12 text-center">
                <p className="font-editorial text-2xl text-[#0A0A0A] mb-2">
                  No Properties in Database
                </p>
                <p className="text-sm text-[#0A0A0A]/65 mb-6">
                  Publish your first luxury property to populate the public portfolio gallery.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProperty(null);
                    setShowPropertyModal(true);
                  }}
                  className="px-6 py-3 bg-[#C5A059] text-[#0A0A0A] text-xs font-semibold tracking-[0.12em] uppercase cursor-pointer"
                >
                  Publish First Property
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#0A0A0A]/10 text-[11px] tracking-[0.12em] uppercase text-[#0A0A0A]/55 bg-[#FAF9F6]">
                      <th className="py-3.5 px-6 font-medium">Residence</th>
                      <th className="py-3.5 px-4 font-medium">Destination</th>
                      <th className="py-3.5 px-4 font-medium">Type</th>
                      <th className="py-3.5 px-4 font-medium">Original Price</th>
                      <th className="py-3.5 px-4 font-medium">Status</th>
                      <th className="py-3.5 px-6 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#0A0A0A]/8 text-sm">
                    {properties.map((prop) => {
                      const cover = getCoverImageUrl(prop);
                      const directUrl = buildPropertyShareUrl(prop.slug || prop.id);
                      return (
                        <tr key={prop.id} className="hover:bg-[#FAF9F6]/60">
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3.5">
                              <div className="w-16 h-12 bg-[#141414] shrink-0 overflow-hidden">
                                {cover && (
                                  <img
                                    src={cover}
                                    alt={prop.title}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                )}
                              </div>
                              <div>
                                <button
                                  type="button"
                                  onClick={() => onViewProperty(prop)}
                                  className="font-medium text-[#0A0A0A] hover:text-[#8A692C] text-left cursor-pointer"
                                >
                                  {prop.title}
                                </button>
                                <p className="text-xs text-[#0A0A0A]/55">
                                  {(prop.images || []).length} photos
                                  {prop.featured ? ' · Featured' : ''}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-[#0A0A0A]/75">
                            {prop.city}, {prop.country}
                            <span className="block text-xs text-[#0A0A0A]/45">
                              {prop.continent}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-[#0A0A0A]/75">
                            {prop.property_type} · {prop.transaction_type}
                          </td>
                          <td className="py-4 px-4 font-medium tabular-nums">
                            {formatOriginalPrice(
                              prop.price,
                              prop.currency,
                              prop.transaction_type
                            )}
                          </td>
                          <td className="py-4 px-4 text-xs">{prop.status}</td>
                          <td className="py-4 px-6">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                title="Copy public property link"
                                onClick={() => handleCopyLink(prop.id, directUrl)}
                                className="p-2 text-[#0A0A0A]/65 hover:text-[#0A0A0A] cursor-pointer"
                              >
                                {copiedId === prop.id ? (
                                  <Check className="w-4 h-4 text-[#8A692C]" />
                                ) : (
                                  <Link2 className="w-4 h-4" />
                                )}
                              </button>
                              <button
                                type="button"
                                title="View public listing"
                                onClick={() => onViewProperty(prop)}
                                className="p-2 text-[#0A0A0A]/65 hover:text-[#0A0A0A] cursor-pointer"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                title="Edit property"
                                onClick={() => {
                                  setEditingProperty(prop);
                                  setShowPropertyModal(true);
                                }}
                                className="p-2 text-[#0A0A0A]/65 hover:text-[#0A0A0A] cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                title="Delete property"
                                onClick={() => setConfirmDeleteProperty(prop)}
                                className="p-2 text-red-700/75 hover:text-red-800 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* REFERRALS & ANALYTICS TAB */}
        {activeTab === 'referrals' && (
          <div className="space-y-10">
            {/* Generate New Referral Link */}
            <div className="bg-white border border-[#0A0A0A]/10 p-6 md:p-8">
              <h2 className="font-editorial text-2xl text-[#0A0A0A] mb-1">
                Create Property Referral Link
              </h2>
              <p className="text-xs text-[#0A0A0A]/60 mb-6">
                Generate trackable partner or campaign links tied to an individual residence.
              </p>

              {properties.length === 0 ? (
                <p className="text-sm text-[#0A0A0A]/65">
                  Publish at least one property before creating referral links.
                </p>
              ) : (
                <form
                  onSubmit={handleCreateReferralLink}
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
                >
                  <div>
                    <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                      Property *
                    </label>
                    <select
                      value={refPropertyId}
                      onChange={(e) => setRefPropertyId(e.target.value)}
                      className="w-full h-11 px-3 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
                    >
                      {properties.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} ({p.city})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                      Partner / Campaign Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={refPartnerName}
                      onChange={(e) => setRefPartnerName(e.target.value)}
                      placeholder="e.g., Geneva Private Family Office"
                      className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                      Referral Code *
                    </label>
                    <div className="flex">
                      <input
                        type="text"
                        required
                        value={refCode}
                        onChange={(e) =>
                          setRefCode(
                            e.target.value.toUpperCase().replace(/[^A-Z0-9-_]/g, '')
                          )
                        }
                        className="w-full h-11 px-3 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm font-mono uppercase focus:outline-none focus:border-[#0A0A0A]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setRefCode(generateReferralCode(refPartnerName || 'HK'))
                        }
                        className="px-3 h-11 bg-[#F2EFE9] border border-l-0 border-[#0A0A0A]/15 text-xs hover:bg-[#E7E2D8] cursor-pointer"
                      >
                        New
                      </button>
                    </div>
                  </div>

                  <div>
                    <button
                      type="submit"
                      disabled={creatingRef}
                      className="w-full h-11 bg-[#0A0A0A] hover:bg-[#1E1E1E] text-[#FAF9F6] text-xs font-medium tracking-[0.12em] uppercase cursor-pointer"
                    >
                      {creatingRef ? 'Creating...' : 'Generate Referral Link'}
                    </button>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                      Partner Email (Optional)
                    </label>
                    <input
                      type="email"
                      value={refPartnerEmail}
                      onChange={(e) => setRefPartnerEmail(e.target.value)}
                      placeholder="partner@office.com"
                      className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                      Notes (Optional)
                    </label>
                    <input
                      type="text"
                      value={refNotes}
                      onChange={(e) => setRefNotes(e.target.value)}
                      placeholder="Commission terms or campaign channel"
                      className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
                    />
                  </div>
                </form>
              )}

              {refError && (
                <p role="alert" className="mt-4 text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2">
                  {refError}
                </p>
              )}
            </div>

            {/* Active Referral Links Table */}
            <div className="bg-white border border-[#0A0A0A]/10">
              <div className="p-6 border-b border-[#0A0A0A]/10 flex items-center justify-between">
                <h2 className="font-editorial text-2xl text-[#0A0A0A]">
                  Active &amp; Archived Referral Links
                </h2>
                <button
                  type="button"
                  onClick={loadAdminData}
                  className="inline-flex items-center gap-1.5 text-xs text-[#8A692C] hover:text-[#0A0A0A] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
              </div>

              {referralLinks.length === 0 ? (
                <p className="p-8 text-sm text-[#0A0A0A]/60">
                  No referral links generated yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#0A0A0A]/10 text-[11px] tracking-[0.12em] uppercase text-[#0A0A0A]/55 bg-[#FAF9F6]">
                        <th className="py-3.5 px-6 font-medium">Partner</th>
                        <th className="py-3.5 px-4 font-medium">Property</th>
                        <th className="py-3.5 px-4 font-medium">Code</th>
                        <th className="py-3.5 px-4 font-medium">Clicks</th>
                        <th className="py-3.5 px-4 font-medium">Status</th>
                        <th className="py-3.5 px-6 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#0A0A0A]/8 text-sm">
                      {referralLinks.map((link) => {
                        const slugOrId = link.property?.slug || link.property_id;
                        const refUrl = buildPropertyShareUrl(slugOrId, link.code);
                        const totalClicks = clicksByCode.get(link.code) || 0;
                        return (
                          <tr key={link.id}>
                            <td className="py-4 px-6">
                              <span className="font-medium text-[#0A0A0A]">
                                {link.partner_name}
                              </span>
                              {link.partner_email && (
                                <span className="block text-xs text-[#0A0A0A]/55">
                                  {link.partner_email}
                                </span>
                              )}
                            </td>
                            <td className="py-4 px-4 text-[#0A0A0A]/75">
                              {link.property?.title || 'Property'}
                            </td>
                            <td className="py-4 px-4 font-mono text-xs text-[#8A692C]">
                              {link.code}
                            </td>
                            <td className="py-4 px-4 font-mono tabular-nums font-medium">
                              {totalClicks}
                            </td>
                            <td className="py-4 px-4">
                              <button
                                type="button"
                                onClick={async () => {
                                  await toggleReferralLink(link.id, !link.is_active);
                                  setReferralLinks((prev) =>
                                    prev.map((item) =>
                                      item.id === link.id
                                        ? { ...item, is_active: !link.is_active }
                                        : item
                                    )
                                  );
                                }}
                                className="text-xs underline cursor-pointer text-[#0A0A0A]/75"
                              >
                                {link.is_active ? 'Active' : 'Paused'}
                              </button>
                            </td>
                            <td className="py-4 px-6">
                              <div className="flex items-center justify-end gap-3">
                                <button
                                  type="button"
                                  onClick={() => handleCopyLink(link.id, refUrl)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#0A0A0A]/20 hover:border-[#0A0A0A] text-xs cursor-pointer"
                                >
                                  {copiedId === link.id ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-[#8A692C]" />
                                      <span>Copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>Copy URL</span>
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  aria-label="Delete referral link"
                                  onClick={async () => {
                                    await deleteReferralLink(link.id);
                                    setReferralLinks((prev) =>
                                      prev.filter((item) => item.id !== link.id)
                                    );
                                  }}
                                  className="p-1.5 text-red-700/75 hover:text-red-800 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Click Log Analytics */}
            <div className="bg-white border border-[#0A0A0A]/10">
              <div className="p-6 border-b border-[#0A0A0A]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-editorial text-2xl text-[#0A0A0A]">
                    Referral Click Log
                  </h2>
                  <p className="text-xs text-[#0A0A0A]/60 mt-1">
                    Verified visitor clicks recorded across shared property referral URLs.
                  </p>
                </div>

                <select
                  value={clickFilterCode}
                  onChange={(e) => setClickFilterCode(e.target.value)}
                  className="h-10 px-3 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-xs focus:outline-none"
                >
                  <option value="All">All Referral Codes</option>
                  {Array.from(
                    new Set(referralClicks.map((c) => c.referral_code))
                  ).map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </div>

              {filteredClicks.length === 0 ? (
                <p className="p-8 text-sm text-[#0A0A0A]/60">
                  No referral clicks recorded yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#0A0A0A]/10 text-[11px] tracking-[0.12em] uppercase text-[#0A0A0A]/55 bg-[#FAF9F6]">
                        <th className="py-3.5 px-6 font-medium">Timestamp</th>
                        <th className="py-3.5 px-4 font-medium">Code</th>
                        <th className="py-3.5 px-4 font-medium">Partner</th>
                        <th className="py-3.5 px-4 font-medium">Property</th>
                        <th className="py-3.5 px-4 font-medium">Source</th>
                        <th className="py-3.5 px-6 font-medium">Device</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#0A0A0A]/8 text-xs">
                      {filteredClicks.map((click) => (
                        <tr key={click.id}>
                          <td className="py-3.5 px-6 font-mono tabular-nums text-[#0A0A0A]/75">
                            {new Date(click.clicked_at).toLocaleString()}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[#8A692C]">
                            {click.referral_code}
                          </td>
                          <td className="py-3.5 px-4 text-[#0A0A0A]">
                            {click.referral_link?.partner_name || 'Unassigned Code'}
                          </td>
                          <td className="py-3.5 px-4 text-[#0A0A0A]/80">
                            {click.property?.title || 'Property'}
                          </td>
                          <td className="py-3.5 px-4 text-[#0A0A0A]/60 max-w-[200px] truncate">
                            {click.referrer_source || 'Direct'}
                          </td>
                          <td className="py-3.5 px-6 text-[#0A0A0A]/75">
                            {click.device_type || 'Desktop'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* INQUIRIES TAB */}
        {activeTab === 'inquiries' && (
          <div className="bg-white border border-[#0A0A0A]/10">
            <div className="p-6 border-b border-[#0A0A0A]/10 flex items-center justify-between">
              <div>
                <h2 className="font-editorial text-2xl text-[#0A0A0A]">
                  Client Inquiries
                </h2>
                <p className="text-xs text-[#0A0A0A]/60 mt-1">
                  Private dossier requests and general advisory messages.
                </p>
              </div>
              <button
                type="button"
                onClick={loadAdminData}
                className="inline-flex items-center gap-1.5 text-xs text-[#8A692C] hover:text-[#0A0A0A] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
            </div>

            {inquiries.length === 0 ? (
              <p className="p-10 text-sm text-[#0A0A0A]/60 text-center">
                No inquiries received yet.
              </p>
            ) : (
              <div className="divide-y divide-[#0A0A0A]/10">
                {inquiries.map((inq) => {
                  const replyWa = inq.phone
                    ? buildWhatsAppUrl(
                        inq.phone,
                        `Hello ${inq.full_name}, thank you for contacting HAVEN & KEY regarding ${inq.property_title || 'your inquiry'}.`
                      )
                    : null;
                  return (
                    <div
                      key={inq.id}
                      className="p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-6"
                    >
                      <div className="space-y-2 max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#8A692C]">
                          <span className="font-medium uppercase tracking-[0.1em]">
                            {inq.property_title || 'General Advisory'}
                          </span>
                          {inq.referral_code && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">
                                Ref: {inq.referral_code}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="text-[#0A0A0A]/50 font-mono tabular-nums">
                            {new Date(inq.created_at).toLocaleString()}
                          </span>
                        </div>

                        <h3 className="text-base font-semibold text-[#0A0A0A]">
                          {inq.full_name}
                        </h3>
                        <p className="text-xs text-[#0A0A0A]/65">
                          <a
                            href={`mailto:${inq.email}`}
                            className="underline hover:text-[#0A0A0A]"
                          >
                            {inq.email}
                          </a>
                          {inq.phone ? ` · ${inq.phone}` : ''} · Preferred:{' '}
                          {inq.preferred_contact}
                        </p>
                        <p className="text-sm text-[#0A0A0A]/80 leading-relaxed pt-1">
                          {inq.message}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 shrink-0">
                        {replyWa && (
                          <a
                            href={replyWa}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#0A0A0A]/20 hover:border-[#0A0A0A] text-xs"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-[#8A692C]" />
                            <span>WhatsApp</span>
                          </a>
                        )}

                        <select
                          value={inq.status}
                          onChange={async (e) => {
                            const nextStatus = e.target.value as Inquiry['status'];
                            await updateInquiryStatus(inq.id, nextStatus);
                            setInquiries((prev) =>
                              prev.map((item) =>
                                item.id === inq.id
                                  ? { ...item, status: nextStatus }
                                  : item
                              )
                            );
                          }}
                          className="h-9 px-3 bg-[#FAF9F6] border border-[#0A0A0A]/20 text-xs"
                        >
                          <option value="New">New</option>
                          <option value="Contacted">Contacted</option>
                          <option value="Archived">Archived</option>
                        </select>

                        <button
                          type="button"
                          aria-label="Delete inquiry"
                          onClick={async () => {
                            await deleteInquiry(inq.id);
                            setInquiries((prev) =>
                              prev.filter((item) => item.id !== inq.id)
                            );
                          }}
                          className="p-2 text-red-700/75 hover:text-red-800 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SETTINGS & SCHEMA TAB */}
        {activeTab === 'setup' && (
          <div className="space-y-10">
            <div className="bg-white border border-[#0A0A0A]/10 p-6 md:p-8">
              <p className="text-[11px] tracking-[0.16em] uppercase text-[#8A692C] mb-2">
                Concierge Channels
              </p>
              <h2 className="font-editorial text-2xl md:text-3xl text-[#0A0A0A] mb-6">
                WhatsApp &amp; Private Desk Settings
              </h2>

              <form
                onSubmit={handleSaveSettings}
                className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-4xl"
              >
                <div>
                  <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                    WhatsApp Number (with country code)
                  </label>
                  <input
                    type="text"
                    value={whatsappInput}
                    onChange={(e) => setWhatsappInput(e.target.value)}
                    placeholder="e.g., +41 44 500 00 00"
                    className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                    Concierge Email
                  </label>
                  <input
                    type="email"
                    value={conciergeEmailInput}
                    onChange={(e) => setConciergeEmailInput(e.target.value)}
                    placeholder="advisory@havenandkey.com"
                    className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0A0A0A]/75 mb-1.5">
                    Direct Phone
                  </label>
                  <input
                    type="text"
                    value={conciergePhoneInput}
                    onChange={(e) => setConciergePhoneInput(e.target.value)}
                    placeholder="+44 20 7946 0000"
                    className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#0A0A0A]/15 text-sm focus:outline-none focus:border-[#0A0A0A]"
                  />
                </div>

                <div className="md:col-span-3 flex items-center gap-4">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="px-7 py-3 bg-[#0A0A0A] hover:bg-[#1E1E1E] text-[#FAF9F6] text-xs font-medium tracking-[0.12em] uppercase cursor-pointer"
                  >
                    {savingSettings ? 'Saving...' : 'Save Concierge Settings'}
                  </button>
                  {settingsSaved && (
                    <span className="text-xs text-[#8A692C]">Settings updated.</span>
                  )}
                </div>
              </form>
            </div>

            <SchemaSetupView />
          </div>
        )}
      </div>

      {/* Add / Edit Property Modal */}
      {showPropertyModal && userId && (
        <PropertyFormModal
          existingProperty={editingProperty}
          userId={userId}
          onClose={() => {
            setShowPropertyModal(false);
            setEditingProperty(null);
          }}
          onSaved={async () => {
            await onRefreshPortfolio();
            await loadAdminData();
          }}
        />
      )}

      {/* Confirm Property Delete Modal */}
      {confirmDeleteProperty && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm property deletion"
          className="fixed inset-0 z-50 bg-[#0A0A0A]/75 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#0A0A0A]/15 max-w-md w-full p-7">
            <h3 className="font-editorial text-2xl text-[#0A0A0A] mb-2">
              Delete Residence?
            </h3>
            <p className="text-sm text-[#0A0A0A]/70 mb-6">
              This will permanently remove{' '}
              <span className="font-medium text-[#0A0A0A]">
                {confirmDeleteProperty.title}
              </span>{' '}
              and its uploaded images from Supabase Storage.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteProperty(null)}
                className="px-5 py-2.5 border border-[#0A0A0A]/20 text-xs font-medium tracking-[0.1em] uppercase cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingProperty}
                onClick={handleConfirmDeleteProperty}
                className="px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white text-xs font-medium tracking-[0.1em] uppercase cursor-pointer"
              >
                {deletingProperty ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
