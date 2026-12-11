import { useState } from "react";
import { Modal, Button, Input } from "@hotelos/ui/components";
import { invitationsApi } from "@hotelos/api";

export default function InviteStaffModal({ open, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    role: "KITCHEN",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await invitationsApi.sendStaffInvitation({
        name: form.name.trim(),
        username: form.username.trim().toLowerCase(),
        email: form.email.trim().toLowerCase(),
        role: form.role,
      });
      onSaved?.("Staff invitation sent.");
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to send invitation.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  if (!open) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Invite Staff Member"
      subtitle="Send an invitation to a new staff member."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-600">
              Full Name
            </label>
            <Input
              value={form.name}
              onChange={(e) => handleInputChange("name", e.target.value)}
              placeholder="e.g. Ravi Sharma"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-600">
              Username
            </label>
            <Input
              value={form.username}
              onChange={(e) => handleInputChange("username", e.target.value)}
              placeholder="e.g. ravi.sharma"
              required
            />
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-600">
            Email Address
          </label>
          <Input
            value={form.email}
            onChange={(e) => handleInputChange("email", e.target.value)}
            type="email"
            placeholder="e.g. ravi@hotel.com"
            required
          />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-600">Role</label>
          <select
            value={form.role}
            onChange={(e) => handleInputChange("role", e.target.value)}
            className="focus:border-brand-900 focus:ring-brand-900 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:ring-1"
          >
            <option value="KITCHEN">Kitchen Staff</option>
            <option value="RECEPTIONIST">Receptionist</option>
          </select>
        </div>
        <div className="flex justify-end gap-3 pt-4">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={loading}>
            Send Invitation
          </Button>
        </div>
      </form>
    </Modal>
  );
}
