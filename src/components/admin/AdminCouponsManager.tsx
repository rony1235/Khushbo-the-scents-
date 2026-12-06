import React, { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Plus,
  Save,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type { Coupon, CouponDiscountType } from '../../types/khushboo.ts';

interface AdminCouponsManagerProps {
  coupons: Coupon[];
  adminToken: string;
  onSaved: () => Promise<void> | void;
}

interface CouponFormState {
  code: string;
  discountType: CouponDiscountType;
  discountValue: string;
  maxDiscountAmount: string;
  minOrderAmount: string;
  expiryDate: string;
  maxUses: string;
  active: boolean;
}

const EMPTY_FORM: CouponFormState = {
  code: '',
  discountType: 'percent',
  discountValue: '10',
  maxDiscountAmount: '',
  minOrderAmount: '500',
  expiryDate: '',
  maxUses: '',
  active: true,
};

function getDhakaToday(): string {
  return new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
}

export const AdminCouponsManager: React.FC<AdminCouponsManagerProps> = ({
  coupons,
  adminToken,
  onSaved,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CouponFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const todayDhaka = getDhakaToday();

  const startEdit = (c: Coupon) => {
    setEditingId(c.id);
    setForm({
      code: c.code,
      discountType: c.discountType,
      discountValue: String(c.discountValue),
      maxDiscountAmount:
        typeof c.maxDiscountAmount === 'number' && c.maxDiscountAmount > 0
          ? String(c.maxDiscountAmount)
          : '',
      minOrderAmount: String(c.minOrderAmount ?? 0),
      expiryDate: c.expiryDate || '',
      maxUses:
        typeof c.maxUses === 'number' && c.maxUses > 0 ? String(c.maxUses) : '',
      active: c.active,
    });
    setError('');
    setMessage('');
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');

    const payload = {
      code: form.code.trim().toUpperCase(),
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      maxDiscountAmount:
        form.discountType === 'percent' && form.maxDiscountAmount.trim() !== ''
          ? Number(form.maxDiscountAmount)
          : null,
      minOrderAmount:
        form.minOrderAmount.trim() === '' ? 0 : Number(form.minOrderAmount),
      expiryDate: form.expiryDate.trim() || null,
      maxUses: form.maxUses.trim() === '' ? null : Number(form.maxUses),
      active: form.active,
    };

    try {
      const url = editingId
        ? `/api/admin/coupons/${encodeURIComponent(editingId)}`
        : '/api/admin/coupons';
      const res = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { coupon?: Coupon; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not save coupon.');
        return;
      }
      setMessage(
        editingId
          ? `Coupon ${data.coupon?.code || payload.code} updated.`
          : `Coupon ${data.coupon?.code || payload.code} created.`
      );
      resetForm();
      await onSaved();
    } catch {
      setError('Network error while saving coupon.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (c: Coupon) => {
    setTogglingId(c.id);
    setError('');
    setMessage('');
    try {
      const res = await fetch(
        `/api/admin/coupons/${encodeURIComponent(c.id)}/toggle`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ active: !c.active }),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not toggle coupon status.');
        return;
      }
      await onSaved();
    } catch {
      setError('Network error while updating coupon status.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setError('');
    setMessage('');
    try {
      const res = await fetch(`/api/admin/coupons/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not delete coupon.');
        return;
      }
      if (editingId === id) {
        resetForm();
      }
      setConfirmDeleteId(null);
      setMessage('Coupon deleted.');
      await onSaved();
    } catch {
      setError('Network error while deleting coupon.');
    }
  };

  const activeCount = coupons.filter((c) => c.active).length;

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#13171D] border border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Tag className="w-4 h-4 text-[#C8A464]" />
            <span>Promo &amp; Coupon Code Manager</span>
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Create percentage or flat BDT promo codes with minimum spend, optional discount cap, expiry date, and usage limits.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-white/8 text-xs text-slate-200 tabular-nums">
          {activeCount} active · {coupons.length} total
        </span>
      </div>

      {/* Create / Edit Coupon Form */}
      <form
        onSubmit={handleSubmit}
        className="p-5 sm:p-6 rounded-2xl bg-[#13171D] border border-white/10 space-y-5"
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-white">
            {editingId ? `Edit Coupon (${form.code})` : 'Create New Promo Code'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-xs text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel Edit</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
              Coupon Code *
            </label>
            <input
              type="text"
              required
              value={form.code}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  code: e.target.value.toUpperCase().replace(/\s+/g, ''),
                }))
              }
              placeholder="e.g. KHUSHBOO10"
              className="w-full h-10 px-3 rounded-xl bg-[#0B0E11] border border-white/15 text-xs font-mono font-semibold uppercase tracking-wider text-white focus:outline-none focus:border-[#C8A464]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
              Discount Type *
            </label>
            <select
              value={form.discountType}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  discountType: e.target.value === 'flat' ? 'flat' : 'percent',
                }))
              }
              className="w-full h-10 px-3 rounded-xl bg-[#0B0E11] border border-white/15 text-xs text-white focus:outline-none focus:border-[#C8A464]"
            >
              <option value="percent">Percentage (%)</option>
              <option value="flat">Flat Amount (BDT ৳)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
              {form.discountType === 'percent'
                ? 'Discount Value (%) *'
                : 'Discount Value (BDT ৳) *'}
            </label>
            <input
              type="number"
              required
              min={1}
              max={form.discountType === 'percent' ? 100 : undefined}
              step={form.discountType === 'percent' ? '0.5' : '1'}
              value={form.discountValue}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, discountValue: e.target.value }))
              }
              placeholder={form.discountType === 'percent' ? '10' : '100'}
              className="w-full h-10 px-3 rounded-xl bg-[#0B0E11] border border-white/15 text-xs text-white tabular-nums focus:outline-none focus:border-[#C8A464]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
              {form.discountType === 'percent'
                ? 'Max Discount Cap (৳ Optional)'
                : 'Max Discount Cap (N/A for Flat)'}
            </label>
            <input
              type="number"
              min={1}
              disabled={form.discountType !== 'percent'}
              value={form.discountType === 'percent' ? form.maxDiscountAmount : ''}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  maxDiscountAmount: e.target.value,
                }))
              }
              placeholder={form.discountType === 'percent' ? 'e.g. 500 (optional)' : 'Flat discount'}
              className="w-full h-10 px-3 rounded-xl bg-[#0B0E11] border border-white/15 text-xs text-white tabular-nums focus:outline-none focus:border-[#C8A464] disabled:opacity-45"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
              Minimum Order Amount (৳)
            </label>
            <input
              type="number"
              min={0}
              value={form.minOrderAmount}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, minOrderAmount: e.target.value }))
              }
              placeholder="0"
              className="w-full h-10 px-3 rounded-xl bg-[#0B0E11] border border-white/15 text-xs text-white tabular-nums focus:outline-none focus:border-[#C8A464]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
              Expiry Date (Optional)
            </label>
            <input
              type="date"
              value={form.expiryDate}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, expiryDate: e.target.value }))
              }
              className="w-full h-10 px-3 rounded-xl bg-[#0B0E11] border border-white/15 text-xs text-white tabular-nums focus:outline-none focus:border-[#C8A464]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
              Usage Limit (Blank = Unlimited)
            </label>
            <input
              type="number"
              min={1}
              value={form.maxUses}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, maxUses: e.target.value }))
              }
              placeholder="Unlimited"
              className="w-full h-10 px-3 rounded-xl bg-[#0B0E11] border border-white/15 text-xs text-white tabular-nums focus:outline-none focus:border-[#C8A464]"
            />
          </div>

          <div className="flex flex-col justify-end">
            <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
              Active Status
            </label>
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({ ...prev, active: !prev.active }))
              }
              className={`h-10 px-4 rounded-xl border text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                form.active
                  ? 'bg-[#0D2B22] border-[#C8A464]/50 text-[#EAD8C8]'
                  : 'bg-[#0B0E11] border-white/15 text-slate-400'
              }`}
            >
              <span>{form.active ? 'ON · Active' : 'OFF · Paused'}</span>
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  form.active ? 'bg-emerald-400' : 'bg-slate-600'
                }`}
              />
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
            {error}
          </div>
        )}

        {message && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="h-10 px-5 rounded-xl bg-[#C8A464] hover:bg-[#d8b678] text-[#121212] text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            {editingId ? <Save className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>
              {saving
                ? 'Saving...'
                : editingId
                ? 'Save Coupon Changes'
                : 'Create Promo Code'}
            </span>
          </button>
        </div>
      </form>

      {/* Coupons Table */}
      <div className="rounded-2xl bg-[#13171D] border border-white/10 overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">All Coupons &amp; Offers</h3>
          <span className="text-[11px] text-slate-400">
            Customers apply these codes in Cart Drawer &amp; COD Checkout
          </span>
        </div>

        {coupons.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            No promo codes configured yet. Create your first coupon above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[10.5px] uppercase tracking-wider text-slate-400 bg-[#0B0E11]/60">
                  <th className="py-3 px-4 font-semibold">Code</th>
                  <th className="py-3 px-4 font-semibold">Discount</th>
                  <th className="py-3 px-4 font-semibold">Min Spend</th>
                  <th className="py-3 px-4 font-semibold">Usage</th>
                  <th className="py-3 px-4 font-semibold">Expiry Date</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {coupons.map((coupon) => {
                  const isExpired = Boolean(
                    coupon.expiryDate && todayDhaka > coupon.expiryDate
                  );
                  const isExhausted = Boolean(
                    typeof coupon.maxUses === 'number' &&
                      coupon.maxUses > 0 &&
                      coupon.usedCount >= coupon.maxUses
                  );

                  return (
                    <tr key={coupon.id} className="hover:bg-white/3 transition-colors">
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#0B0E11] border border-[#C8A464]/35 font-mono font-bold text-[#C8A464] tracking-wider">
                          {coupon.code}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 tabular-nums">
                        <p className="font-semibold text-white">
                          {coupon.discountType === 'percent'
                            ? `${coupon.discountValue}% OFF`
                            : `৳${coupon.discountValue.toLocaleString('en-US')} OFF`}
                        </p>
                        {coupon.discountType === 'percent' &&
                          typeof coupon.maxDiscountAmount === 'number' &&
                          coupon.maxDiscountAmount > 0 && (
                            <p className="text-[10.5px] text-slate-400">
                              Max cap ৳{coupon.maxDiscountAmount.toLocaleString('en-US')}
                            </p>
                          )}
                      </td>

                      <td className="py-3.5 px-4 text-slate-200 tabular-nums">
                        {coupon.minOrderAmount > 0
                          ? `৳${coupon.minOrderAmount.toLocaleString('en-US')}`
                          : 'No min'}
                      </td>

                      <td className="py-3.5 px-4 tabular-nums">
                        <span
                          className={`font-semibold ${
                            isExhausted ? 'text-amber-300' : 'text-slate-200'
                          }`}
                        >
                          {coupon.usedCount} /{' '}
                          {typeof coupon.maxUses === 'number' && coupon.maxUses > 0
                            ? coupon.maxUses
                            : '∞'}
                        </span>
                        {isExhausted && (
                          <span className="block text-[10px] text-amber-400">
                            Limit reached
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 tabular-nums">
                        {coupon.expiryDate ? (
                          <span
                            className={
                              isExpired ? 'text-red-300 font-medium' : 'text-slate-200'
                            }
                          >
                            {coupon.expiryDate}
                            {isExpired && ' (Expired)'}
                          </span>
                        ) : (
                          <span className="text-slate-400">No expiry</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          disabled={togglingId === coupon.id}
                          onClick={() => handleToggleActive(coupon)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition-colors ${
                            coupon.active
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30 hover:bg-emerald-500/25'
                              : 'bg-white/5 text-slate-400 border-white/15 hover:bg-white/10'
                          }`}
                        >
                          {coupon.active ? 'ON' : 'OFF'}
                        </button>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {confirmDeleteId === coupon.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleDelete(coupon.id)}
                                className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[11px] font-semibold cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded-lg bg-white/10 text-slate-300 text-[11px] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => startEdit(coupon)}
                                className="px-2.5 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-slate-100 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(coupon.id)}
                                aria-label={`Delete coupon ${coupon.code}`}
                                className="w-7 h-7 rounded-lg hover:bg-red-500/15 text-slate-400 hover:text-red-400 flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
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
    </div>
  );
};
