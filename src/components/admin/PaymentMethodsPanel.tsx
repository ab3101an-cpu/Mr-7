import React, { useEffect, useState } from 'react';
import {
  Check,
  CreditCard,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  CustomPaymentMethodConfig,
  PaymentMethodsConfig,
  SiteSettings,
} from '../../shared/types.ts';
import {
  PAYMENT_LOGO_PRESETS,
  PaymentMethodLogo,
} from '../PaymentMethodLogo.tsx';

interface PaymentMethodsPanelProps {
  settings: SiteSettings;
  authFetch: (url: string, opts?: RequestInit) => Promise<Response>;
  uploadMediaFile: (file: File) => Promise<string | null>;
  onReload: () => Promise<void>;
  notify: (t: 'ok' | 'err', m: string) => void;
}

const ACCENT_PRESETS = [
  '#25D366',
  '#EC4899',
  '#06B6D4',
  '#D4AF37',
  '#7C3AED',
  '#2563EB',
  '#F97316',
];

function createEmptyCustomMethod(): CustomPaymentMethodConfig {
  return {
    id: '',
    enabled: true,
    label: '',
    accountNumber: '',
    accountTitle: 'Muhammad Ahmad',
    instructions:
      'Send the total order amount to this account, then enter your Transaction ID or upload the payment screenshot.',
    logoUrl: 'preset:bank',
    accentColor: '#06B6D4',
    requiresProof: true,
  };
}

export const PaymentMethodsPanel: React.FC<PaymentMethodsPanelProps> = ({
  settings,
  authFetch,
  uploadMediaFile,
  onReload,
  notify,
}) => {
  const [payCfg, setPayCfg] = useState<PaymentMethodsConfig>(() => ({
    ...settings.paymentConfig,
    customMethods: settings.paymentConfig.customMethods || [],
  }));
  const [saving, setSaving] = useState(false);
  const [newMethod, setNewMethod] = useState<CustomPaymentMethodConfig>(
    createEmptyCustomMethod
  );

  useEffect(() => {
    setPayCfg({
      ...settings.paymentConfig,
      customMethods: settings.paymentConfig.customMethods || [],
    });
  }, [settings]);

  const persistPaymentConfig = async (
    nextConfig: PaymentMethodsConfig,
    successMsg = 'Payment methods & logos saved to database.'
  ) => {
    setSaving(true);
    try {
      const res = await authFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ paymentConfig: nextConfig }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        notify('err', data?.error || 'Failed to save payment methods.');
        return false;
      }
      notify('ok', successMsg);
      await onReload();
      return true;
    } catch {
      notify('err', 'Network error saving payment methods.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistPaymentConfig(payCfg);
  };

  const handleAddCustomMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = newMethod.label.trim();
    const accountNumber = newMethod.accountNumber.trim();
    if (!label) {
      notify('err', 'Please enter a payment method name (e.g. SadaPay, Meezan Bank).');
      return;
    }
    if (!accountNumber && newMethod.requiresProof) {
      notify('err', 'Please enter an account number, IBAN, or wallet ID.');
      return;
    }

    const slug = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 24);
    const id = `${slug || 'method'}_${Date.now().toString(36).slice(-4)}`;

    const added: CustomPaymentMethodConfig = {
      ...newMethod,
      id,
      label,
      accountNumber,
      accountTitle: newMethod.accountTitle.trim() || 'Muhammad Ahmad',
      instructions: newMethod.instructions.trim(),
      logoUrl: newMethod.logoUrl.trim() || 'preset:bank',
    };

    const nextConfig: PaymentMethodsConfig = {
      ...payCfg,
      customMethods: [...(payCfg.customMethods || []), added],
    };
    setPayCfg(nextConfig);
    const ok = await persistPaymentConfig(
      nextConfig,
      `${added.label} added to Checkout payment methods!`
    );
    if (ok) {
      setNewMethod(createEmptyCustomMethod());
    }
  };

  const handleDeleteCustomMethod = async (id: string, label: string) => {
    const nextConfig: PaymentMethodsConfig = {
      ...payCfg,
      customMethods: (payCfg.customMethods || []).filter((m) => m.id !== id),
    };
    setPayCfg(nextConfig);
    await persistPaymentConfig(nextConfig, `${label} removed from payment methods.`);
  };

  const updateCustomMethodField = (
    id: string,
    patch: Partial<CustomPaymentMethodConfig>
  ) => {
    setPayCfg((prev) => ({
      ...prev,
      customMethods: (prev.customMethods || []).map((m) =>
        m.id === id ? { ...m, ...patch } : m
      ),
    }));
  };

  const customMethods = payCfg.customMethods || [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#25D366]/30 bg-[#101015] p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-[#18140C] text-[#D4AF37]">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Payment Methods, Wallets &amp; Logos Manager
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Add new payment methods, edit account numbers/titles, upload custom logos, or enable/disable methods live on Checkout &amp; WhatsApp tickets.
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() => void persistPaymentConfig(payCfg)}
          className="gold-gradient-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold disabled:opacity-60"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? 'Saving...' : 'Save All Payment Changes'}</span>
        </button>
      </div>

      {/* ADD NEW CUSTOM PAYMENT METHOD */}
      <form
        onSubmit={handleAddCustomMethod}
        className="space-y-5 rounded-xl border border-[#06B6D4]/35 bg-[#101015] p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <PaymentMethodLogo
              logoUrl={newMethod.logoUrl}
              label={newMethod.label || 'New Method'}
              accentColor={newMethod.accentColor}
              sizeClass="h-9 w-9"
            />
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Add New Payment Method
              </h3>
              <p className="text-[11px] text-zinc-400">
                e.g. SadaPay, NayaPay, Meezan Bank, Raast ID, HBL, JazzCash Business, or Binance Pay
              </p>
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#06B6D4] px-4 py-2 text-xs font-bold text-zinc-950 hover:opacity-90 disabled:opacity-60"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Payment Method</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-[11px] text-zinc-400">Method Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. SadaPay / Meezan Bank"
              value={newMethod.label}
              onChange={(e) => setNewMethod({ ...newMethod, label: e.target.value })}
              className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-400">Account Number / IBAN *</label>
            <input
              type="text"
              placeholder="03001234567 or PK..."
              value={newMethod.accountNumber}
              onChange={(e) =>
                setNewMethod({ ...newMethod, accountNumber: e.target.value })
              }
              className="font-mono-tabular mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-[#F3E5AB]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-400">Account Holder Title</label>
            <input
              type="text"
              placeholder="Muhammad Ahmad"
              value={newMethod.accountTitle}
              onChange={(e) =>
                setNewMethod({ ...newMethod, accountTitle: e.target.value })
              }
              className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <label className="block text-[11px] text-zinc-400">
              Payment Logo (Upload Custom Image, URL, or Choose Preset)
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                placeholder="preset:bank or /uploads/... or https://..."
                value={newMethod.logoUrl}
                onChange={(e) =>
                  setNewMethod({ ...newMethod, logoUrl: e.target.value })
                }
                className="h-10 flex-1 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
              />
              <label className="flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#17130A] px-3 text-xs font-medium text-[#F3E5AB] hover:bg-[#D4AF37]/15">
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Logo</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await uploadMediaFile(f);
                    if (url) setNewMethod((prev) => ({ ...prev, logoUrl: url }));
                  }}
                />
              </label>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PAYMENT_LOGO_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() =>
                    setNewMethod((prev) => ({
                      ...prev,
                      logoUrl: preset.value,
                      accentColor: preset.accent,
                    }))
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] transition-colors ${
                    newMethod.logoUrl === preset.value
                      ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3E5AB]'
                      : 'border-white/10 bg-[#09090D] text-zinc-400 hover:text-white'
                  }`}
                >
                  <PaymentMethodLogo
                    logoUrl={preset.value}
                    label={preset.label}
                    sizeClass="h-4 w-4"
                  />
                  <span>{preset.label.replace(' Logo', '')}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <div>
              <label className="block text-[11px] text-zinc-400">
                Customer Checkout Instructions
              </label>
              <input
                type="text"
                value={newMethod.instructions}
                onChange={(e) =>
                  setNewMethod({ ...newMethod, instructions: e.target.value })
                }
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-zinc-400">Card Accent:</span>
                {ACCENT_PRESETS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`Select color ${color}`}
                    onClick={() => setNewMethod({ ...newMethod, accentColor: color })}
                    style={{ backgroundColor: color }}
                    className={`h-5 w-5 rounded-full border-2 ${
                      newMethod.accentColor === color ? 'border-white scale-110' : 'border-transparent'
                    }`}
                  />
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs text-zinc-200">
                <input
                  type="checkbox"
                  checked={newMethod.requiresProof}
                  onChange={(e) =>
                    setNewMethod({ ...newMethod, requiresProof: e.target.checked })
                  }
                />
                <span>Require TID / Screenshot</span>
              </label>
            </div>
          </div>
        </div>
      </form>

      {/* EXISTING & CUSTOM PAYMENT METHODS EDITOR */}
      <form onSubmit={handleSaveAll} className="space-y-5">
        {/* CUSTOM METHODS LIST */}
        {customMethods.length > 0 && (
          <div className="space-y-4 rounded-xl border border-white/10 bg-[#101015] p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-white">
                Custom Added Payment Methods ({customMethods.length})
              </h3>
              <span className="text-[11px] text-zinc-400">
                Edit any field or upload a new logo, then click Save
              </span>
            </div>

            <div className="space-y-4">
              {customMethods.map((method) => (
                <div
                  key={method.id}
                  className="rounded-xl border border-white/10 bg-[#09090D] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                    <div className="flex items-center gap-2.5">
                      <PaymentMethodLogo
                        logoUrl={method.logoUrl}
                        label={method.label}
                        accentColor={method.accentColor}
                        sizeClass="h-9 w-9"
                      />
                      <div>
                        <p className="text-xs font-bold text-white">{method.label}</p>
                        <p className="font-mono-tabular text-[11px] text-zinc-500">
                          ID: {method.id}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-1.5 text-xs text-zinc-200">
                        <input
                          type="checkbox"
                          checked={method.enabled}
                          onChange={(e) =>
                            updateCustomMethodField(method.id, { enabled: e.target.checked })
                          }
                        />
                        <span>Enabled</span>
                      </label>
                      <label className="flex items-center gap-1.5 text-xs text-zinc-200">
                        <input
                          type="checkbox"
                          checked={method.requiresProof}
                          onChange={(e) =>
                            updateCustomMethodField(method.id, {
                              requiresProof: e.target.checked,
                            })
                          }
                        />
                        <span>Require Proof</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => void handleDeleteCustomMethod(method.id, method.label)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 px-2.5 py-1.5 text-[11px] text-rose-300 hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-[11px] text-zinc-400">Display Name</label>
                      <input
                        type="text"
                        value={method.label}
                        onChange={(e) =>
                          updateCustomMethodField(method.id, { label: e.target.value })
                        }
                        className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#12121A] px-3 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400">
                        Account Number / IBAN
                      </label>
                      <input
                        type="text"
                        value={method.accountNumber}
                        onChange={(e) =>
                          updateCustomMethodField(method.id, {
                            accountNumber: e.target.value,
                          })
                        }
                        className="font-mono-tabular mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#12121A] px-3 text-xs text-[#F3E5AB]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400">
                        Account Holder Name
                      </label>
                      <input
                        type="text"
                        value={method.accountTitle}
                        onChange={(e) =>
                          updateCustomMethodField(method.id, {
                            accountTitle: e.target.value,
                          })
                        }
                        className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#12121A] px-3 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-6">
                      <label className="block text-[11px] text-zinc-400">
                        Logo Image / Preset
                      </label>
                      <div className="mt-1 flex gap-2">
                        <input
                          type="text"
                          value={method.logoUrl}
                          onChange={(e) =>
                            updateCustomMethodField(method.id, { logoUrl: e.target.value })
                          }
                          className="h-9 flex-1 rounded-lg border border-white/15 bg-[#12121A] px-3 text-xs text-white"
                        />
                        <label className="flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-[#D4AF37]/40 px-2.5 text-[11px] text-[#F3E5AB] hover:bg-[#D4AF37]/10">
                          <Upload className="h-3.5 w-3.5" />
                          <span>Upload</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const url = await uploadMediaFile(f);
                              if (url) updateCustomMethodField(method.id, { logoUrl: url });
                            }}
                          />
                        </label>
                      </div>
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] text-zinc-400">Instructions</label>
                      <input
                        type="text"
                        value={method.instructions}
                        onChange={(e) =>
                          updateCustomMethodField(method.id, {
                            instructions: e.target.value,
                          })
                        }
                        className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#12121A] px-3 text-xs text-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] text-zinc-400">Accent Color</label>
                      <div className="mt-1 flex h-9 items-center gap-2 rounded-lg border border-white/15 bg-[#12121A] px-2">
                        <input
                          type="color"
                          value={method.accentColor || '#06B6D4'}
                          onChange={(e) =>
                            updateCustomMethodField(method.id, {
                              accentColor: e.target.value,
                            })
                          }
                          className="h-6 w-6 cursor-pointer border-0 bg-transparent"
                        />
                        <span className="font-mono-tabular text-[10px] text-zinc-300">
                          {method.accentColor || '#06B6D4'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CORE BUILT-IN PAYMENT METHODS */}
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#101015] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <h3 className="font-display text-base font-semibold text-white">
              Core Built-In Methods (Cash on WhatsApp, EasyPaisa &amp; JazzCash)
            </h3>
            <button
              type="submit"
              disabled={saving}
              className="gold-gradient-btn inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold disabled:opacity-60"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{saving ? 'Saving...' : 'Save Built-In Methods'}</span>
            </button>
          </div>

          {/* 1. Cash on WhatsApp */}
          <div className="rounded-xl border border-white/10 bg-[#09090D] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <PaymentMethodLogo
                  logoUrl={payCfg.cashOnWhatsapp.logoUrl || 'preset:whatsapp'}
                  label={payCfg.cashOnWhatsapp.label}
                  accentColor="#25D366"
                  sizeClass="h-8 w-8"
                />
                <span className="text-xs font-bold text-[#25D366]">
                  1. Cash on WhatsApp
                </span>
              </div>
              <label className="flex items-center gap-2 text-xs text-zinc-200">
                <input
                  type="checkbox"
                  checked={payCfg.cashOnWhatsapp.enabled}
                  onChange={(e) =>
                    setPayCfg({
                      ...payCfg,
                      cashOnWhatsapp: {
                        ...payCfg.cashOnWhatsapp,
                        enabled: e.target.checked,
                      },
                    })
                  }
                />
                <span>Enabled at Checkout</span>
              </label>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] text-zinc-400">Method Label</label>
                <input
                  type="text"
                  value={payCfg.cashOnWhatsapp.label}
                  onChange={(e) =>
                    setPayCfg({
                      ...payCfg,
                      cashOnWhatsapp: {
                        ...payCfg.cashOnWhatsapp,
                        label: e.target.value,
                      },
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#12121A] px-3 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400">Logo Image / Preset</label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    value={payCfg.cashOnWhatsapp.logoUrl || 'preset:whatsapp'}
                    onChange={(e) =>
                      setPayCfg({
                        ...payCfg,
                        cashOnWhatsapp: {
                          ...payCfg.cashOnWhatsapp,
                          logoUrl: e.target.value,
                        },
                      })
                    }
                    className="h-9 flex-1 rounded-lg border border-white/15 bg-[#12121A] px-3 text-xs text-white"
                  />
                  <label className="flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-[#D4AF37]/40 px-2.5 text-[11px] text-[#F3E5AB] hover:bg-[#D4AF37]/10">
                    <Upload className="h-3.5 w-3.5" />
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = await uploadMediaFile(f);
                        if (url) {
                          setPayCfg((prev) => ({
                            ...prev,
                            cashOnWhatsapp: { ...prev.cashOnWhatsapp, logoUrl: url },
                          }));
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400">
                  Checkout Instructions
                </label>
                <input
                  type="text"
                  value={payCfg.cashOnWhatsapp.instructions}
                  onChange={(e) =>
                    setPayCfg({
                      ...payCfg,
                      cashOnWhatsapp: {
                        ...payCfg.cashOnWhatsapp,
                        instructions: e.target.value,
                      },
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#12121A] px-3 text-xs text-white"
                />
              </div>
            </div>
          </div>

          {/* 2. EasyPaisa & 3. JazzCash */}
          {(
            [
              {
                key: 'easypaisa',
                title: '2. EasyPaisa Account',
                accent: 'text-[#25D366]',
                defaultLogo: 'preset:easypaisa',
              },
              {
                key: 'jazzcash',
                title: '3. JazzCash Account',
                accent: 'text-[#EC4899]',
                defaultLogo: 'preset:jazzcash',
              },
            ] as const
          ).map((wallet) => {
            const cfg = payCfg[wallet.key];
            return (
              <div
                key={wallet.key}
                className="rounded-xl border border-white/10 bg-[#09090D] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <PaymentMethodLogo
                      logoUrl={cfg.logoUrl || wallet.defaultLogo}
                      label={cfg.label}
                      sizeClass="h-8 w-8"
                    />
                    <span className={`text-xs font-bold ${wallet.accent}`}>
                      {wallet.title}
                    </span>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-zinc-200">
                    <input
                      type="checkbox"
                      checked={cfg.enabled}
                      onChange={(e) =>
                        setPayCfg({
                          ...payCfg,
                          [wallet.key]: { ...cfg, enabled: e.target.checked },
                        })
                      }
                    />
                    <span>Enabled at Checkout</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <div>
                    <label className="block text-[11px] text-zinc-400">Display Name</label>
                    <input
                      type="text"
                      value={cfg.label}
                      onChange={(e) =>
                        setPayCfg({
                          ...payCfg,
                          [wallet.key]: { ...cfg, label: e.target.value },
                        })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#12121A] px-3 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400">Account Number</label>
                    <input
                      type="text"
                      value={cfg.accountNumber}
                      onChange={(e) =>
                        setPayCfg({
                          ...payCfg,
                          [wallet.key]: { ...cfg, accountNumber: e.target.value },
                        })
                      }
                      className="font-mono-tabular mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#12121A] px-3 text-xs text-[#F3E5AB]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400">
                      Account Holder Name
                    </label>
                    <input
                      type="text"
                      value={cfg.accountTitle}
                      onChange={(e) =>
                        setPayCfg({
                          ...payCfg,
                          [wallet.key]: { ...cfg, accountTitle: e.target.value },
                        })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#12121A] px-3 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400">Logo Image / Preset</label>
                    <div className="mt-1 flex gap-2">
                      <input
                        type="text"
                        value={cfg.logoUrl || wallet.defaultLogo}
                        onChange={(e) =>
                          setPayCfg({
                            ...payCfg,
                            [wallet.key]: { ...cfg, logoUrl: e.target.value },
                          })
                        }
                        className="h-9 flex-1 rounded-lg border border-white/15 bg-[#12121A] px-2.5 text-xs text-white"
                      />
                      <label className="flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-[#D4AF37]/40 px-2.5 text-[11px] text-[#F3E5AB] hover:bg-[#D4AF37]/10">
                        <Upload className="h-3.5 w-3.5" />
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const url = await uploadMediaFile(f);
                            if (url) {
                              setPayCfg((prev) => ({
                                ...prev,
                                [wallet.key]: { ...prev[wallet.key], logoUrl: url },
                              }));
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400">
                    Checkout Instructions
                  </label>
                  <input
                    type="text"
                    value={cfg.instructions}
                    onChange={(e) =>
                      setPayCfg({
                        ...payCfg,
                        [wallet.key]: { ...cfg, instructions: e.target.value },
                      })
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#12121A] px-3 text-xs text-white"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </form>
    </div>
  );
};
