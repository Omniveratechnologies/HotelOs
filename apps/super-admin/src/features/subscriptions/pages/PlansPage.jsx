import { useMemo, useState } from "react";
import { Pencil } from "lucide-react";
import { Button, Header, Input, Modal } from "@hotelos/ui/components";
import {
  useFeatureCatalog,
  usePlanMutations,
  usePlans,
} from "../hooks/useSubscriptions.js";
import { formatDate } from "../utils/subscriptionUi.js";

const money = (value) =>
  value === null || value === undefined
    ? "Unlimited"
    : `₹${Number(value).toLocaleString("en-IN")}`;

const limitText = (value) =>
  value === null || value === undefined ? "Unlimited" : String(value);

export default function PlansPage() {
  const { plans = [], isLoading } = usePlans();
  const { catalog = [] } = useFeatureCatalog();
  const { updatePlan } = usePlanMutations();
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("");

  const labelFor = useMemo(() => {
    const map = {};
    for (const group of catalog) {
      for (const feature of group.features || []) {
        map[feature.key] = feature.label;
      }
    }
    return map;
  }, [catalog]);

  const totalFeatures = catalog.reduce(
    (sum, group) => sum + (group.features?.length || 0),
    0,
  );

  const openEdit = (plan) => {
    setMessage("");
    setFilter("");
    setEditing(plan);
    setForm({
      name: plan.name,
      monthlyPrice: plan.monthlyPrice,
      annualDiscountPercent: plan.annualDiscountPercent,
      graceDays: plan.graceDays ?? 0,
      isActive: plan.isActive,
      isPublic: plan.isPublic,
      maxRooms: plan.limits?.maxRooms ?? "",
      maxOutlets: plan.limits?.maxOutlets ?? "",
      maxUsers: plan.limits?.maxUsers ?? "",
      maxProperties: plan.limits?.maxProperties ?? "",
      features: [...(plan.features || [])],
    });
  };

  const save = async (event) => {
    event.preventDefault();
    try {
      setMessage("");
      const graceDays = Math.min(
        365,
        Math.max(0, Math.round(Number(form.graceDays || 0))),
      );
      await updatePlan.mutateAsync({
        planId: editing._id,
        payload: {
          name: form.name,
          monthlyPrice: Number(form.monthlyPrice || 0),
          annualDiscountPercent: Number(form.annualDiscountPercent || 0),
          graceDays,
          isActive: Boolean(form.isActive),
          isPublic: Boolean(form.isPublic),
          limits: {
            maxRooms: form.maxRooms === "" ? null : Number(form.maxRooms),
            maxOutlets: form.maxOutlets === "" ? null : Number(form.maxOutlets),
            maxUsers: form.maxUsers === "" ? null : Number(form.maxUsers),
            maxProperties:
              form.maxProperties === "" ? null : Number(form.maxProperties),
          },
          features: form.features,
        },
      });
      setMessage(`Saved ${editing.code}.`);
      setEditing(null);
    } catch (err) {
      setMessage(err?.message || "Could not save the plan.");
    }
  };

  const toggleFeature = (key) =>
    setForm((current) => ({
      ...current,
      features: current.features.includes(key)
        ? current.features.filter((item) => item !== key)
        : [...current.features, key],
    }));

  const toggleGroup = (group, enable) => {
    const keys = (group.features || []).map((feature) => feature.key);
    setForm((current) => ({
      ...current,
      features: enable
        ? [...new Set([...current.features, ...keys])]
        : current.features.filter((key) => !keys.includes(key)),
    }));
  };

  const visibleCatalog = useMemo(() => {
    const query = filter.trim().toLowerCase();
    if (!query) return catalog;
    return catalog
      .map((group) => ({
        ...group,
        features: (group.features || []).filter(
          (feature) =>
            feature.key.toLowerCase().includes(query) ||
            feature.label.toLowerCase().includes(query) ||
            feature.description.toLowerCase().includes(query),
        ),
      }))
      .filter((group) => group.features.length > 0);
  }, [catalog, filter]);

  return (
    <div>
      <Header
        pageTitle="Plans & Limits"
        pageDescription="Edit pricing, annual discounts, feature flags and resource limits for every HotelOS and Nexus plan."
      />
      <div className="mx-auto max-w-6xl space-y-4 p-6">
        {message && (
          <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-sky-800">
            {message}
          </div>
        )}
        {isLoading ? (
          <p className="text-sm text-slate-500">Loading plans…</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {plans.map((plan) => (
              <div
                key={plan.code}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {plan.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">{plan.code}</p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      plan.isActive
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    {plan.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  <span className="text-slate-500">Monthly price</span>
                  <span className="font-semibold text-slate-900">
                    {money(plan.monthlyPrice)}
                  </span>
                  <span className="text-slate-500">Annual discount</span>
                  <span className="font-semibold text-slate-900">
                    {plan.annualDiscountPercent}%
                  </span>
                  <span className="text-slate-500">
                    Rooms / Outlets / Users
                  </span>
                  <span className="font-semibold text-slate-900">
                    {limitText(plan.limits?.maxRooms)} /{" "}
                    {limitText(plan.limits?.maxOutlets)} /{" "}
                    {limitText(plan.limits?.maxUsers)}
                  </span>
                  <span className="text-slate-500">Devices</span>
                  <span className="font-semibold text-slate-900">
                    {plan.devicesIncluded ? "Included" : "Not included"}
                  </span>
                  <span className="text-slate-500">Grace after expiry</span>
                  <span className="font-semibold text-slate-900">
                    {Number(plan.graceDays || 0)} day
                    {Number(plan.graceDays || 0) === 1 ? "" : "s"}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  {Number(plan.graceDays || 0) > 0
                    ? `Hotels keep access for ${Number(plan.graceDays)} day${
                        Number(plan.graceDays) === 1 ? "" : "s"
                      } after expiry; access is gated when grace ends.`
                    : "Access is gated immediately when the subscription expires."}
                </p>
                <div className="mt-4 flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-600">
                      Features
                    </p>
                    <span className="text-[11px] text-slate-400">
                      {(plan.features || []).length} / {totalFeatures}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-3 text-xs text-slate-500">
                    {(plan.features || [])
                      .map((key) => labelFor[key] || key)
                      .join(", ") || "—"}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t pt-3">
                  <span className="text-[11px] text-slate-400">
                    Updated {formatDate(plan.updatedAt)}
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={Pencil}
                    onClick={() => openEdit(plan)}
                  >
                    Edit price & limits
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {editing && form && (
        <Modal
          open
          onClose={() => setEditing(null)}
          title={`Edit plan — ${editing.code}`}
          subtitle="Changes apply to all future invoices and entitlements."
          maxWidth="4xl"
        >
          <form onSubmit={save} className="space-y-4">
            {message && (
              <div className="rounded-lg bg-rose-50 p-2 text-xs text-rose-700">
                {message}
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                label="Plan name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <Input
                label="Monthly price (₹)"
                type="number"
                min={0}
                value={form.monthlyPrice}
                onChange={(e) =>
                  setForm({ ...form, monthlyPrice: e.target.value })
                }
              />
              <Input
                label="Annual discount (%)"
                type="number"
                min={0}
                max={100}
                value={form.annualDiscountPercent}
                onChange={(e) =>
                  setForm({ ...form, annualDiscountPercent: e.target.value })
                }
              />
            </div>

            <Input
              label="Grace days after expiry"
              type="number"
              min={0}
              max={365}
              step={1}
              value={form.graceDays}
              onChange={(e) => setForm({ ...form, graceDays: e.target.value })}
              hint="Extra days hotels keep access after the subscription ends (0–365)."
            />

            <div className="grid gap-3 sm:grid-cols-4">
              {[
                ["maxRooms", "Max rooms"],
                ["maxOutlets", "Max outlets"],
                ["maxUsers", "Max users"],
                ["maxProperties", "Max properties"],
              ].map(([key, label]) => (
                <Input
                  key={key}
                  label={label}
                  type="number"
                  min={0}
                  value={form[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  placeholder="Unlimited"
                />
              ))}
            </div>

            <div className="flex gap-6 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm({ ...form, isActive: e.target.checked })
                  }
                />
                Active
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.isPublic}
                  onChange={(e) =>
                    setForm({ ...form, isPublic: e.target.checked })
                  }
                />
                Public on pricing page
              </label>
            </div>

            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Included features
                  </h4>
                  <p className="text-xs text-slate-500">
                    Only these canonical keys are matched by access gates.
                    Unknown values are rejected.
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  {form.features.length} / {totalFeatures} selected
                </span>
              </div>

              <Input
                label="Filter features"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Search by name, key or description…"
              />

              <div className="max-h-[40vh] space-y-3 overflow-y-auto pr-1">
                {visibleCatalog.map((group) => {
                  const keys = (group.features || []).map((f) => f.key);
                  const allSelected =
                    keys.length > 0 &&
                    keys.every((key) => form.features.includes(key));
                  return (
                    <div
                      key={group.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-3"
                    >
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            {group.label}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {group.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleGroup(group, !allSelected)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                        >
                          {allSelected ? "Clear group" : "Select all"}
                        </button>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {(group.features || []).map((feature) => (
                          <label
                            key={feature.key}
                            className="flex cursor-pointer items-start gap-2 rounded-lg bg-white p-2 text-xs"
                          >
                            <input
                              type="checkbox"
                              className="mt-0.5"
                              checked={form.features.includes(feature.key)}
                              onChange={() => toggleFeature(feature.key)}
                            />
                            <span>
                              <span className="block font-semibold text-slate-900">
                                {feature.label}
                              </span>
                              <span className="block text-[11px] text-slate-500">
                                {feature.description}
                              </span>
                              <code className="block text-[10px] text-slate-400">
                                {feature.key}
                              </code>
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {visibleCatalog.length === 0 && (
                  <p className="text-sm text-slate-500">
                    No features match “{filter}”.
                  </p>
                )}
              </div>
            </section>

            <div className="flex justify-end gap-3 border-t pt-4">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setEditing(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={updatePlan.isPending}>
                {updatePlan.isPending ? "Saving…" : "Save plan"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
