import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Maximize2,
  Megaphone,
  Plus,
  Star,
  Trash2,
  TrendingUp,
  Upload,
  Video,
} from 'lucide-react';
import { FullScreenAdModal } from '../AdvertisementSystem.tsx';
import type {
  AdAnalyticsSummary,
  AdPlacement,
  AdType,
  AdvertisementItem,
  ProductReview,
  ServiceItem,
  SiteSettings,
} from '../../shared/types.ts';

const ALL_PLACEMENTS: Array<{ id: AdPlacement; label: string }> = [
  { id: 'timed_popup', label: '8. Full-Screen Timed Popup Ad (Default)' },
  { id: 'homepage_banner', label: '1. Homepage Strip Banner Ad' },
  { id: 'between_collections', label: '2. Between Collections Strip Ad' },
  { id: 'uk_collection', label: '3. UK Account Collection Strip Ad' },
  { id: 'coins_collection', label: '4. TikTok Coins Collection Strip Ad' },
  { id: 'whatsapp_services', label: '5. WhatsApp Services Strip Ad' },
  { id: 'product_details', label: '6. Product Details Page Strip Ad' },
  { id: 'footer_promo', label: '7. Footer Promotional Strip Ad' },
];

// ---------------- PRODUCT IMAGES MANAGER ----------------

export const ProductImagesTab: React.FC<{
  services: ServiceItem[];
  authFetch: (url: string, opts?: RequestInit) => Promise<Response>;
  uploadMediaFile: (file: File) => Promise<string | null>;
  onReload: () => Promise<void>;
  notify: (t: 'ok' | 'err', m: string) => void;
}> = ({ services, authFetch, uploadMediaFile, onReload, notify }) => {
  const [selectedId, setSelectedId] = useState<number>(services[0]?.id || 0);
  const selected = services.find((s) => s.id === selectedId) || services[0];
  const [newGalleryUrl, setNewGalleryUrl] = useState('');

  if (!selected) {
    return (
      <p className="py-12 text-center text-xs text-zinc-400">
        No products available yet.
      </p>
    );
  }

  const saveImages = async (primaryUrl: string, gallery: string[]) => {
    const res = await authFetch(`/api/admin/services/${selected.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        image_url: primaryUrl,
        gallery_images: gallery,
      }),
    });
    if (res.ok) {
      notify('ok', `Updated images for ${selected.name}.`);
      await onReload();
    } else {
      notify('err', 'Failed to update product images.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-semibold text-white">
          Product Images &amp; Multi-Photo Galleries
        </h2>
        <p className="text-xs text-zinc-400">
          Upload primary product photos and secondary gallery images shown on Product Details Pages.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-2 rounded-2xl border border-white/10 bg-[#101015] p-4 lg:col-span-4 max-h-[65vh] overflow-y-auto">
          {services.map((srv) => (
            <button
              key={srv.id}
              type="button"
              onClick={() => setSelectedId(srv.id)}
              className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                selected.id === srv.id
                  ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                  : 'border-white/10 bg-[#09090F] hover:border-white/25'
              }`}
            >
              <img
                src={srv.image_url}
                alt={srv.name}
                referrerPolicy="no-referrer"
                className="h-10 w-12 shrink-0 rounded-lg object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">{srv.name}</p>
                <p className="text-[10px] capitalize text-zinc-400">
                  {srv.platform} · {srv.gallery_images?.length || 1} photo(s)
                </p>
              </div>
            </button>
          ))}
        </div>

        <div className="space-y-5 rounded-2xl border border-white/10 bg-[#101015] p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h3 className="font-display text-lg font-bold text-white">{selected.name}</h3>
              <p className="text-xs text-[#06B6D4]">{selected.category}</p>
            </div>
            <label className="gold-gradient-btn inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold">
              <Upload className="h-3.5 w-3.5" />
              <span>Replace Primary Photo</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f) return;
                  const url = await uploadMediaFile(f);
                  if (url) {
                    const nextGallery = [url, ...(selected.gallery_images || []).filter((u) => u !== url)];
                    await saveImages(url, nextGallery);
                  }
                }}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {(selected.gallery_images?.length ? selected.gallery_images : [selected.image_url]).map(
              (url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="overflow-hidden rounded-xl border border-white/10 bg-[#09090F]"
                >
                  <img
                    src={url}
                    alt={`Gallery ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <div className="flex items-center justify-between gap-1 p-2 text-[11px]">
                    {url === selected.image_url ? (
                      <span className="font-semibold text-[#F3E5AB]">Primary</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          void saveImages(url, selected.gallery_images || [url])
                        }
                        className="text-[#06B6D4] hover:underline"
                      >
                        Set Primary
                      </button>
                    )}
                    {(selected.gallery_images?.length || 0) > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextGallery = (selected.gallery_images || []).filter(
                            (g) => g !== url
                          );
                          const nextPrimary =
                            url === selected.image_url ? nextGallery[0] : selected.image_url;
                          void saveImages(nextPrimary, nextGallery);
                        }}
                        className="text-rose-400 hover:text-rose-300"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              )
            )}
          </div>

          <div className="flex flex-wrap gap-2 border-t border-white/10 pt-4">
            <input
              type="text"
              value={newGalleryUrl}
              onChange={(e) => setNewGalleryUrl(e.target.value)}
              placeholder="Paste image URL to add to gallery..."
              className="h-10 flex-1 rounded-xl border border-white/15 bg-[#09090D] px-3 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => {
                if (!newGalleryUrl.trim()) return;
                const next = [...(selected.gallery_images || [selected.image_url]), newGalleryUrl.trim()];
                setNewGalleryUrl('');
                void saveImages(selected.image_url, next);
              }}
              className="rounded-xl border border-[#06B6D4]/50 bg-[#0D1E2B] px-4 py-2 text-xs font-semibold text-[#06B6D4]"
            >
              Add URL
            </button>
            <label className="flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#D4AF37]/40 px-4 text-xs font-semibold text-[#F3E5AB] hover:bg-[#D4AF37]/10">
              <ImageIcon className="h-3.5 w-3.5" />
              <span>Upload Gallery Photo</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f) return;
                  const url = await uploadMediaFile(f);
                  if (url) {
                    const next = [...(selected.gallery_images || [selected.image_url]), url];
                    await saveImages(selected.image_url, next);
                  }
                }}
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------------- ADVERTISEMENT MANAGER TAB ----------------

export const AdvertisementManagerTab: React.FC<{
  advertisements: AdvertisementItem[];
  settings: SiteSettings;
  authFetch: (url: string, opts?: RequestInit) => Promise<Response>;
  uploadMediaFile: (file: File) => Promise<string | null>;
  onReload: () => Promise<void>;
  notify: (t: 'ok' | 'err', m: string) => void;
}> = ({ advertisements, settings, authFetch, uploadMediaFile, onReload, notify }) => {
  const [editing, setEditing] = useState<Partial<AdvertisementItem> | null>(null);
  const [previewAd, setPreviewAd] = useState<AdvertisementItem | null>(null);
  const [schedulerEnabled, setSchedulerEnabled] = useState(settings.adSchedulerEnabled);
  const [intervalSeconds, setIntervalSeconds] = useState<number>(
    settings.adIntervalSeconds || (settings.adIntervalMinutes || 5) * 60
  );
  const [closeDelaySeconds, setCloseDelaySeconds] = useState<number>(
    settings.adCloseDelaySeconds ?? 30
  );

  const openNewAd = (type: AdType = 'image') => {
    setEditing({
      title: '',
      description: '',
      ad_type: type,
      media_url: '',
      destination_url: 'https://',
      cta_label: 'Visit Website',
      placements: ['timed_popup'],
      popup_duration_seconds: 30,
      sound_enabled: false,
      start_date: '',
      end_date: '',
      frequency_limit: 20,
      is_active: true,
    });
  };

  const saveScheduler = async () => {
    const cleanInterval = Math.max(5, Math.min(3600, Math.round(intervalSeconds || 300)));
    const cleanCloseDelay = Math.max(0, Math.min(60, Math.round(closeDelaySeconds)));
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({
        adSchedulerEnabled: schedulerEnabled,
        adIntervalSeconds: cleanInterval,
        adCloseDelaySeconds: cleanCloseDelay,
        adDefaultPopupSeconds: Math.max(5, cleanCloseDelay),
      }),
    });
    if (res.ok) {
      notify('ok', 'Full-screen advertisement scheduler updated.');
      await onReload();
    } else {
      notify('err', 'Could not update ad scheduler.');
    }
  };

  const handleSaveAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const isUpdate = Boolean(editing.id);
    const res = await authFetch(
      isUpdate ? `/api/admin/ads/${editing.id}` : '/api/admin/ads',
      {
        method: isUpdate ? 'PUT' : 'POST',
        body: JSON.stringify(editing),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      notify('err', data.error || 'Failed to save advertisement.');
      return;
    }
    notify('ok', isUpdate ? 'Advertisement updated.' : 'Advertisement created.');
    setEditing(null);
    await onReload();
  };

  const togglePlacement = (pl: AdPlacement) => {
    if (!editing) return;
    const curr = editing.placements || [];
    const next = curr.includes(pl) ? curr.filter((x) => x !== pl) : [...curr, pl];
    setEditing({ ...editing, placements: next.length > 0 ? next : [pl] });
  };

  const toggleActive = async (ad: AdvertisementItem) => {
    const res = await authFetch(`/api/admin/ads/${ad.id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_active: !ad.is_active }),
    });
    if (res.ok) {
      notify('ok', `${ad.title} ${!ad.is_active ? 'activated' : 'paused'}.`);
      await onReload();
    }
  };

  const deleteAd = async (id: number) => {
    const res = await authFetch(`/api/admin/ads/${id}`, { method: 'DELETE' });
    if (res.ok) {
      notify('ok', 'Advertisement deleted.');
      await onReload();
    }
  };

  return (
    <div className="space-y-8">
      {/* Automatic Scheduler Configuration */}
      <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#101018] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <Clock className="h-5 w-5 text-[#F3E5AB]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Full-Screen Timed Advertisement Scheduler
              </h2>
              <p className="text-xs text-zinc-400">
                Displays your ad full-screen after the configured seconds/minutes. Clicking anywhere on the image or video opens the ad link; Close (X) unlocks after the countdown.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void saveScheduler()}
            className="gold-gradient-btn rounded-xl px-5 py-2 text-xs font-semibold"
          >
            Save Scheduler Settings
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#090910] px-3.5 py-2.5 text-xs text-zinc-200">
            <input
              type="checkbox"
              checked={schedulerEnabled}
              onChange={(e) => setSchedulerEnabled(e.target.checked)}
            />
            <span>Enable Full-Screen Popup Ads</span>
          </label>

          <div>
            <label className="block text-[11px] text-zinc-400">
              Show Ad Every (Seconds) — e.g. 300s = 5 Min
            </label>
            <input
              type="number"
              min={5}
              max={3600}
              value={intervalSeconds}
              onChange={(e) => setIntervalSeconds(Math.max(5, Math.min(3600, Number(e.target.value) || 5)))}
              className="font-mono-tabular mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#090910] px-3 text-xs text-white"
            />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {[
                { label: '15s', val: 15 },
                { label: '30s', val: 30 },
                { label: '1m', val: 60 },
                { label: '3m', val: 180 },
                { label: '5m', val: 300 },
              ].map((preset) => (
                <button
                  key={preset.val}
                  type="button"
                  onClick={() => setIntervalSeconds(preset.val)}
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                    intervalSeconds === preset.val
                      ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#F3E5AB]'
                      : 'border-white/10 text-zinc-400 hover:border-white/30'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-zinc-400">
              Close (X) Option Unlocks After (Seconds)
            </label>
            <input
              type="number"
              min={0}
              max={60}
              value={closeDelaySeconds}
              onChange={(e) => setCloseDelaySeconds(Math.max(0, Math.min(60, Number(e.target.value) || 0)))}
              className="font-mono-tabular mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#090910] px-3 text-xs text-white"
            />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {[0, 5, 15, 30].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setCloseDelaySeconds(sec)}
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                    closeDelaySeconds === sec
                      ? 'border-[#06B6D4] bg-[#06B6D4]/20 text-[#06B6D4]'
                      : 'border-white/10 text-zinc-400 hover:border-white/30'
                  }`}
                >
                  {sec === 0 ? 'Instant' : `${sec}s`}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Create / Manage Ads */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-white">
            Advertisements ({advertisements.length})
          </h2>
          <p className="text-xs text-zinc-400">
            Manage Image Ads, Video Ads (MP4 up to 30s), Link Ads, and Timed Promotional Popups across all 8 placements.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openNewAd('image')}
            className="gold-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Image Ad</span>
          </button>
          <button
            type="button"
            onClick={() => openNewAd('video')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#06B6D4]/50 bg-[#0C1D2A] px-4 py-2 text-xs font-semibold text-[#06B6D4]"
          >
            <Video className="h-3.5 w-3.5" />
            <span>New Video Ad</span>
          </button>
          <button
            type="button"
            onClick={() => openNewAd('link')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EC4899]/50 bg-[#230E1D] px-4 py-2 text-xs font-semibold text-[#EC4899]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>New Link Ad</span>
          </button>
        </div>
      </div>

      {editing && (
        <form onSubmit={handleSaveAd} className="mr7-glass space-y-5 rounded-2xl p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 className="font-display text-lg font-semibold text-white">
              {editing.id ? 'Edit Advertisement' : 'Create Advertisement'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs text-zinc-400 hover:text-white"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs text-zinc-300">Ad Title *</label>
              <input
                type="text"
                required
                value={editing.title || ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-300">Advertisement Type</label>
              <select
                value={editing.ad_type || 'image'}
                onChange={(e) => setEditing({ ...editing, ad_type: e.target.value as AdType })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
              >
                <option value="image">Image Ad</option>
                <option value="video">Video Ad (MP4, max 30s)</option>
                <option value="link">Link / Sponsored Text Banner</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-300">CTA Button Text</label>
              <input
                type="text"
                value={editing.cta_label || 'Visit Website'}
                onChange={(e) => setEditing({ ...editing, cta_label: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-zinc-300">Destination Website URL</label>
              <input
                type="url"
                value={editing.destination_url || ''}
                onChange={(e) => setEditing({ ...editing, destination_url: e.target.value })}
                placeholder="https://example.com"
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
              />
            </div>
            {editing.ad_type !== 'link' && (
              <div>
                <label className="block text-xs text-zinc-300">
                  {editing.ad_type === 'video' ? 'MP4 Video URL or Upload' : 'Ad Image URL or Upload'}
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    value={editing.media_url || ''}
                    onChange={(e) => setEditing({ ...editing, media_url: e.target.value })}
                    className="h-10 flex-1 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
                  />
                  <label className="flex h-10 cursor-pointer items-center gap-1 rounded-lg border border-[#D4AF37]/40 px-3 text-xs text-[#F3E5AB] hover:bg-[#D4AF37]/10">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept={
                        editing.ad_type === 'video'
                          ? 'video/mp4'
                          : 'image/png,image/jpeg,image/webp'
                      }
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (!f) return;
                        const url = await uploadMediaFile(f);
                        if (url) setEditing({ ...editing, media_url: url });
                      }}
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs text-zinc-300">Short Description</label>
            <textarea
              rows={2}
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090D] p-3 text-xs text-white"
            />
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-[#06B6D4]">
              Select Visual Placements
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {ALL_PLACEMENTS.map((pl) => {
                const checked = (editing.placements || []).includes(pl.id);
                return (
                  <label
                    key={pl.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
                      checked
                        ? 'border-[#D4AF37]/60 bg-[#D4AF37]/10 text-[#F3E5AB]'
                        : 'border-white/10 bg-[#09090D] text-zinc-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePlacement(pl.id)}
                    />
                    <span>{pl.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-5">
            <div>
              <label className="block text-[11px] text-zinc-400">
                Ad Duration (s) [5-120]
              </label>
              <input
                type="number"
                min={5}
                max={120}
                value={editing.popup_duration_seconds ?? 30}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    popup_duration_seconds: Number(e.target.value) || 30,
                  })
                }
                className="font-mono-tabular mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400">Start Date</label>
              <input
                type="date"
                value={editing.start_date || ''}
                onChange={(e) => setEditing({ ...editing, start_date: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400">End Date</label>
              <input
                type="date"
                value={editing.end_date || ''}
                onChange={(e) => setEditing({ ...editing, end_date: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400">Session Limit</label>
              <input
                type="number"
                min={1}
                max={100}
                value={editing.frequency_limit ?? 20}
                onChange={(e) =>
                  setEditing({ ...editing, frequency_limit: Number(e.target.value) || 20 })
                }
                className="font-mono-tabular mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
              />
            </div>
            <div className="flex flex-col justify-end gap-2">
              {editing.ad_type === 'video' && (
                <label className="flex items-center gap-2 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.sound_enabled)}
                    onChange={(e) =>
                      setEditing({ ...editing, sound_enabled: e.target.checked })
                    }
                  />
                  <span>Enable Video Sound</span>
                </label>
              )}
              <label className="flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={editing.is_active !== false}
                  onChange={(e) =>
                    setEditing({ ...editing, is_active: e.target.checked })
                  }
                />
                <span>Active on Website</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="gold-gradient-btn rounded-xl px-6 py-2.5 text-xs font-semibold"
            >
              Save Advertisement
            </button>
          </div>
        </form>
      )}

      {advertisements.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#101015] p-10 text-center text-xs text-zinc-400">
          <Megaphone className="mx-auto h-8 w-8 text-zinc-600" />
          <p className="mt-2">
            No advertisements configured yet. Click &ldquo;New Image Ad&rdquo;, &ldquo;New Video Ad&rdquo;, or &ldquo;New Link Ad&rdquo; above to publish across MR7 placements.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {advertisements.map((ad) => (
            <div
              key={ad.id}
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#101015] p-4 text-xs"
            >
              <div className="flex gap-3">
                {ad.media_url && (
                  ad.ad_type === 'video' ? (
                    <video
                      src={ad.media_url}
                      muted
                      className="h-16 w-24 shrink-0 rounded-xl bg-black object-cover"
                    />
                  ) : (
                    <img
                      src={ad.media_url}
                      alt={ad.title}
                      referrerPolicy="no-referrer"
                      className="h-16 w-24 shrink-0 rounded-xl bg-black object-cover"
                    />
                  )
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-[#06B6D4]/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#06B6D4]">
                      {ad.ad_type}
                    </span>
                    <button
                      type="button"
                      onClick={() => void toggleActive(ad)}
                      className={`font-semibold ${
                        ad.is_active ? 'text-emerald-400' : 'text-zinc-500'
                      }`}
                    >
                      {ad.is_active ? 'Active' : 'Paused'}
                    </button>
                  </div>
                  <h4 className="mt-1 truncate font-display text-sm font-bold text-white">
                    {ad.title}
                  </h4>
                  <p className="mt-0.5 truncate text-zinc-400">
                    Placements: {ad.placements.join(', ')}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                <div className="font-mono-tabular text-[11px] text-zinc-400">
                  {ad.impressions} views · {ad.clicks} clicks
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewAd(ad)}
                    className="inline-flex items-center gap-1 rounded border border-[#06B6D4]/40 px-2.5 py-1 text-[#06B6D4] hover:bg-[#06B6D4]/10"
                  >
                    <Maximize2 className="h-3 w-3" />
                    <span>Preview Full-Screen</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(ad)}
                    className="rounded border border-white/15 px-2.5 py-1 text-zinc-200 hover:border-[#D4AF37]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteAd(ad.id)}
                    aria-label="Delete ad"
                    className="rounded border border-rose-500/30 p-1.5 text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {previewAd && (
        <FullScreenAdModal
          ad={previewAd}
          closeDelaySeconds={0}
          isPreview
          onClose={() => setPreviewAd(null)}
        />
      )}
    </div>
  );
};

// ---------------- ADVERTISEMENT ANALYTICS TAB ----------------

export const AdvertisementAnalyticsTab: React.FC<{
  analytics: AdAnalyticsSummary | null;
  token: string;
  notify: (t: 'ok' | 'err', m: string) => void;
}> = ({ analytics, token, notify }) => {
  const handleExportCsv = async () => {
    try {
      const res = await fetch('/api/admin/ads/export', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        notify('err', 'Failed to export advertisement analytics CSV.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mr7-ad-analytics.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify('ok', 'Advertisement analytics CSV downloaded.');
    } catch {
      notify('err', 'CSV export error.');
    }
  };

  if (!analytics) {
    return <p className="py-10 text-center text-xs text-zinc-400">Loading ad analytics...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-white">
            Advertisement Performance &amp; Analytics
          </h2>
          <p className="text-xs text-zinc-400">
            Real-time ad views, clicks, click-through rates (CTR), and campaign status tracking.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleExportCsv()}
          className="gold-gradient-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
        >
          <Download className="h-4 w-4" />
          <span>Export Ad Analytics CSV</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        <div className="rounded-xl border border-white/10 bg-[#101015] p-4">
          <p className="text-[11px] text-zinc-400">Total Impressions</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-white">
            {analytics.totalImpressions.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#101015] p-4">
          <p className="text-[11px] text-zinc-400">Total Clicks</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-[#06B6D4]">
            {analytics.totalClicks.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#101015] p-4">
          <p className="text-[11px] text-zinc-400">Overall CTR</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-[#F3E5AB]">
            {analytics.ctrPercent.toFixed(2)}%
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#101015] p-4">
          <p className="text-[11px] text-zinc-400">Active Ads</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-emerald-400">
            {analytics.activeCount}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#101015] p-4">
          <p className="text-[11px] text-zinc-400">Paused Ads</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-amber-300">
            {analytics.pausedCount}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#101015] p-4">
          <p className="text-[11px] text-zinc-400">Expired Ads</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-rose-400">
            {analytics.expiredCount}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#101015] p-5 overflow-x-auto">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
          <TrendingUp className="h-4 w-4 text-[#06B6D4]" />
          <span>Campaign Breakdown</span>
        </div>

        {analytics.ads.length === 0 ? (
          <p className="py-8 text-center text-xs text-zinc-500">
            No advertisement campaigns recorded yet.
          </p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-zinc-400">
                <th className="py-2.5 pr-4">Ad Title</th>
                <th className="py-2.5 pr-4">Type</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4 text-right">Impressions</th>
                <th className="py-2.5 pr-4 text-right">Clicks</th>
                <th className="py-2.5 text-right">CTR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {analytics.ads.map((ad) => (
                <tr key={ad.id}>
                  <td className="py-3 pr-4 font-semibold text-white">{ad.title}</td>
                  <td className="py-3 pr-4 uppercase text-[#06B6D4]">{ad.ad_type}</td>
                  <td className="py-3 pr-4 uppercase font-mono-tabular text-zinc-300">
                    {ad.statusLabel}
                  </td>
                  <td className="py-3 pr-4 text-right font-mono-tabular text-zinc-200">
                    {ad.impressions.toLocaleString()}
                  </td>
                  <td className="py-3 pr-4 text-right font-mono-tabular text-[#06B6D4]">
                    {ad.clicks.toLocaleString()}
                  </td>
                  <td className="py-3 text-right font-mono-tabular text-[#F3E5AB]">
                    {ad.ctrPercent.toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

// ---------------- CUSTOMER REVIEWS MODERATION TAB ----------------

export const CustomerReviewsTab: React.FC<{
  reviews: ProductReview[];
  services: ServiceItem[];
  authFetch: (url: string, opts?: RequestInit) => Promise<Response>;
  onReload: () => Promise<void>;
  notify: (t: 'ok' | 'err', m: string) => void;
}> = ({ reviews, services, authFetch, onReload, notify }) => {
  const [serviceId, setServiceId] = useState<number>(services[0]?.id || 0);
  const [customerName, setCustomerName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [verified, setVerified] = useState(true);

  const serviceNameMap = new Map(services.map((s) => [s.id, s.name]));

  const addVerifiedReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/reviews', {
      method: 'POST',
      body: JSON.stringify({
        service_id: serviceId,
        customer_name: customerName,
        rating,
        comment,
        is_verified_purchase: verified,
        is_approved: true,
      }),
    });
    if (res.ok) {
      setCustomerName('');
      setComment('');
      notify('ok', 'Verified customer review published.');
      await onReload();
    } else {
      notify('err', 'Could not publish review.');
    }
  };

  const toggleApprove = async (r: ProductReview) => {
    const res = await authFetch(`/api/admin/reviews/${r.id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_approved: !r.is_approved }),
    });
    if (res.ok) {
      notify('ok', !r.is_approved ? 'Review approved & published.' : 'Review hidden.');
      await onReload();
    }
  };

  const deleteReview = async (id: number) => {
    const res = await authFetch(`/api/admin/reviews/${id}`, { method: 'DELETE' });
    if (res.ok) {
      notify('ok', 'Review deleted.');
      await onReload();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-semibold text-white">
          Genuine Customer Reviews ({reviews.length})
        </h2>
        <p className="text-xs text-zinc-400">
          Moderate submitted customer feedback or publish authentic verified-client reviews. Product ratings only appear when approved reviews exist.
        </p>
      </div>

      <form
        onSubmit={addVerifiedReview}
        className="mr7-glass space-y-4 rounded-2xl p-5"
      >
        <h3 className="font-display text-base font-semibold text-white">
          Add Verified Client Review
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            value={serviceId}
            onChange={(e) => setServiceId(Number(e.target.value))}
            className="h-10 rounded-xl border border-white/15 bg-[#09090D] px-3 text-xs text-white"
          >
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Client Name"
            className="h-10 rounded-xl border border-white/15 bg-[#09090D] px-3 text-xs text-white"
          />
          <select
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="h-10 rounded-xl border border-white/15 bg-[#09090D] px-3 text-xs text-white"
          >
            <option value={5}>5 Stars</option>
            <option value={4}>4 Stars</option>
            <option value={3}>3 Stars</option>
            <option value={2}>2 Stars</option>
            <option value={1}>1 Star</option>
          </select>
        </div>
        <textarea
          rows={2}
          required
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Verified customer review text..."
          className="w-full rounded-xl border border-white/15 bg-[#09090D] p-3 text-xs text-white"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={verified}
              onChange={(e) => setVerified(e.target.checked)}
            />
            <span>Mark as Verified Purchase</span>
          </label>
          <button
            type="submit"
            className="gold-gradient-btn rounded-xl px-5 py-2 text-xs font-semibold"
          >
            Publish Review
          </button>
        </div>
      </form>

      {reviews.length === 0 ? (
        <p className="rounded-2xl border border-white/10 bg-[#101015] p-8 text-center text-xs text-zinc-500">
          No customer reviews submitted yet.
        </p>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-white/10 bg-[#101015] p-4 text-xs"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-white">{r.customer_name}</span>
                  <span className="text-[#06B6D4]">
                    {serviceNameMap.get(r.service_id) || `Service #${r.service_id}`}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-amber-400">
                    <Star className="h-3 w-3 fill-amber-400" />
                    <span>{r.rating}</span>
                  </span>
                </div>
                <p className="mt-1.5 text-zinc-300">{r.comment}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void toggleApprove(r)}
                  className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-[11px] font-semibold ${
                    r.is_approved
                      ? 'border-emerald-500/40 text-emerald-300'
                      : 'border-amber-500/40 text-amber-300'
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  <span>{r.is_approved ? 'Approved' : 'Pending Approval'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void deleteReview(r.id)}
                  className="rounded border border-rose-500/30 p-1.5 text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
