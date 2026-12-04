import { useState } from "react";
import { Plus } from "lucide-react";
import { Button, Header, Input, Modal } from "@hotelos/ui/components";
import { useOfferMutations, useOffers } from "../hooks/useSubscriptions.js";
import { formatDate, statusVariant } from "../utils/subscriptionUi.js";
import Badge from "../../../components/ui/Badge.jsx";

const EMPTY = {
  code: "",
  name: "",
  discountType: "PERCENT",
  discountValue: 10,
  validUntil: "",
  maxRedemptions: "",
};

export default function OffersPage() {
  const { offers = [], isLoading } = useOffers();
  const { createOffer, updateOffer, deleteOffer } = useOfferMutations();
  const [show, setShow] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");

  const create = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await createOffer.mutateAsync({
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        validUntil: form.validUntil || null,
        maxRedemptions: form.maxRedemptions
          ? Number(form.maxRedemptions)
          : null,
        isActive: true,
      });
      setShow(false);
      setForm(EMPTY);
    } catch (err) {
      setError(err?.message || "Could not create the offer.");
    }
  };

  return (
    <div>
      <Header
        pageTitle="Offers & Promo Codes"
        pageDescription="Create and manage discount codes that Sub-Admins can apply at Cashfree checkout."
      />
      <div className="mx-auto max-w-6xl space-y-4 p-6">
        <div className="flex justify-end">
          <Button icon={Plus} onClick={() => setShow(true)}>
            Create offer
          </Button>
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
              <tr>
                <th className="p-3">Code</th>
                <th className="p-3">Name</th>
                <th className="p-3">Discount</th>
                <th className="p-3">Redemptions</th>
                <th className="p-3">Valid until</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {offers.map((offer) => (
                <tr key={offer._id} className="border-t border-slate-100">
                  <td className="p-3 font-semibold text-slate-900">
                    {offer.code}
                  </td>
                  <td className="p-3 text-slate-600">{offer.name}</td>
                  <td className="p-3 text-slate-600">
                    {offer.discountType === "PERCENT"
                      ? `${offer.discountValue}%`
                      : `₹${offer.discountValue}`}
                  </td>
                  <td className="p-3 text-slate-600">
                    {offer.usedCount || 0} / {offer.maxRedemptions ?? "∞"}
                  </td>
                  <td className="p-3 text-slate-600">
                    {formatDate(offer.validUntil)}
                  </td>
                  <td className="p-3">
                    <Badge
                      status={statusVariant(
                        offer.isActive ? "ACTIVE" : "EXPIRED",
                      )}
                    >
                      {offer.isActive ? "Active" : "Disabled"}
                    </Badge>
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          updateOffer.mutateAsync({
                            offerId: offer._id,
                            payload: { isActive: !offer.isActive },
                          })
                        }
                      >
                        {offer.isActive ? "Disable" : "Enable"}
                      </Button>
                      <Button
                        size="sm"
                        variant="dangerGhost"
                        onClick={() => deleteOffer.mutate(offer._id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {!isLoading && offers.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-slate-500">
                    No offers yet. Create one to give Sub-Admins a promo code.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {show && (
        <Modal
          open
          onClose={() => setShow(false)}
          title="Create promo offer"
          maxWidth="lg"
        >
          <form onSubmit={create} className="space-y-4">
            {error && (
              <div className="rounded-lg bg-rose-50 p-2 text-xs text-rose-700">
                {error}
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Promo code"
                required
                value={form.code}
                onChange={(e) =>
                  setForm({ ...form, code: e.target.value.toUpperCase() })
                }
                placeholder="TEST20"
              />
              <Input
                label="Display name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <label className="text-xs font-semibold text-slate-700">
                Discount type
                <select
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  value={form.discountType}
                  onChange={(e) =>
                    setForm({ ...form, discountType: e.target.value })
                  }
                >
                  <option value="PERCENT">Percentage (%)</option>
                  <option value="FLAT">Flat amount (₹)</option>
                </select>
              </label>
              <Input
                label="Discount value"
                type="number"
                min={0}
                value={form.discountValue}
                onChange={(e) =>
                  setForm({ ...form, discountValue: e.target.value })
                }
              />
              <Input
                label="Valid until"
                type="date"
                value={form.validUntil}
                onChange={(e) =>
                  setForm({ ...form, validUntil: e.target.value })
                }
              />
              <Input
                label="Max redemptions (blank = unlimited)"
                type="number"
                min={1}
                value={form.maxRedemptions}
                onChange={(e) =>
                  setForm({ ...form, maxRedemptions: e.target.value })
                }
              />
            </div>
            <div className="flex justify-end gap-3 border-t pt-4">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShow(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={createOffer.isPending}>
                {createOffer.isPending ? "Creating…" : "Create offer"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
