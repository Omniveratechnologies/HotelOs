import React, { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Header, Button, ConfirmDialog } from "@hotelos/ui/components";
import { useQuery, queryKeys } from "@hotelos/query";
import { subscriptionsApi, invitationsApi } from "@hotelos/api";

import { useStaff, useDeleteStaff } from "../hooks/useStaff.ts";
import { StaffKpiStats } from "../components/StaffKpiStats.tsx";
import { StaffTable } from "../components/StaffTable.tsx";
import { StaffFormModal } from "../components/StaffFormModal.tsx";
import { ResetStaffPasswordModal } from "../components/ResetStaffPasswordModal.tsx";
import InviteStaffModal from "../components/InviteStaffModal.jsx";
import type {
  SubAdminStaff,
  StaffRoleFilter,
  StaffStatusFilter,
  StaffStats,
} from "../types.ts";

export const StaffPage: React.FC = () => {
  // Live subscription check instead of stale localStorage entitlements.
  const { data: subData } = useQuery({
    queryKey: queryKeys.subscriptions.me(),
    queryFn: () => subscriptionsApi.fetchMySubscription(),
    retry: false,
  });
  const liveFeatures = subData?.entitlements?.features || [];

  // POS-only plans have no front-desk team; hide the Receptionist role entirely.
  const canReceptionist = Boolean(liveFeatures.includes("receptionist_access"));
  const [roleFilter, setRoleFilter] = useState<StaffRoleFilter>(() =>
    canReceptionist ? "ALL" : "KITCHEN",
  );
  const [statusFilter, setStatusFilter] = useState<StaffStatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const { staff = [], isLoading: loading } = useStaff(roleFilter) as {
    staff: SubAdminStaff[];
    isLoading: boolean;
  };
  const deleteStaffMut = useDeleteStaff();

  const [pendingInvites, setPendingInvites] = useState<
    Array<{
      _id: string;
      email: string;
      role: string;
      status: string;
      createdAt: string;
      expiresAt: string;
    }>
  >([]);
  const [invitesLoading, setInvitesLoading] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  async function fetchPendingInvites() {
    setInvitesLoading(true);
    try {
      const res = await invitationsApi.getInvitations();
      setPendingInvites(Array.isArray(res) ? res : []);
    } catch {
      setPendingInvites([]);
    } finally {
      setInvitesLoading(false);
    }
  }

  useEffect(() => {
    fetchPendingInvites();
  }, []);

  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  }>({
    message: "",
    type: "success",
  });
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [selectedStaffForEdit, setSelectedStaffForEdit] =
    useState<SubAdminStaff | null>(null);
  const [selectedStaffForReset, setSelectedStaffForReset] =
    useState<SubAdminStaff | null>(null);
  const [staffToDelete, setStaffToDelete] = useState<SubAdminStaff | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);

  // Filter out any GUEST or SUB_ADMIN accounts for defense-in-depth
  const operationalStaff = useMemo(() => {
    return staff.filter((s) => s.role !== "GUEST" && s.role !== "SUB_ADMIN");
  }, [staff]);

  // Filter staff in-memory for instant feedback
  const filteredStaff = useMemo(() => {
    return operationalStaff.filter((member) => {
      // Role filter
      if (roleFilter !== "ALL" && member.role !== roleFilter) {
        return false;
      }
      // Status filter
      if (statusFilter === "ACTIVE" && !member.isActive) {
        return false;
      }
      if (statusFilter === "INACTIVE" && member.isActive) {
        return false;
      }
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const name = (member.name || "").toLowerCase();
        const username = (member.username || "").toLowerCase();
        const email = (member.email || "").toLowerCase();
        return name.includes(q) || username.includes(q) || email.includes(q);
      }
      return true;
    });
  }, [operationalStaff, roleFilter, statusFilter, searchQuery]);

  // Compute staff KPIs
  const stats: StaffStats = useMemo(() => {
    return {
      total: operationalStaff.length,
      receptionists: operationalStaff.filter((m) => m.role === "RECEPTIONIST")
        .length,
      kitchen: operationalStaff.filter((m) => m.role === "KITCHEN").length,
      active: operationalStaff.filter((m) => m.isActive).length,
    };
  }, [operationalStaff]);

  function showToast(message: string, type: "success" | "error" = "success") {
    setToast({ message, type });
    setTimeout(() => {
      setToast({ message: "", type: "success" });
    }, 4000);
  }

  // Handle staff deletion
  const handleDeleteConfirm = async () => {
    if (!staffToDelete) return;
    const staffId = staffToDelete.id || staffToDelete._id;
    if (!staffId) return;

    try {
      setDeleting(true);
      await deleteStaffMut.mutateAsync(staffId);
      showToast(
        `${staffToDelete.name || "Staff member"}'s account deleted successfully.`,
      );
      setStaffToDelete(null);
    } catch (err: unknown) {
      console.error("Delete staff error:", err);
      const errMessage =
        err instanceof Error ? err.message : "Failed to delete account.";
      showToast(errMessage, "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="bg-background-50 min-h-screen">
      <Header
        pageTitle="Hotel Staff Management"
        pageDescription="Create, update, and manage hotel operational staff accounts and credentials."
      >
        <Button
          icon={Plus}
          onClick={() => {
            setSelectedStaffForEdit(null);
            setFormModalOpen(true);
          }}
        >
          Add Staff Member
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setSelectedStaffForEdit(null);
            setInviteModalOpen(true);
          }}
        >
          Invite Staff
        </Button>
      </Header>

      <main className="px-6 py-8 lg:px-10">
        {/* TOAST NOTIFICATION */}
        {toast.message && (
          <div
            className={`mb-6 flex items-center justify-between rounded-xl border p-4 text-sm font-medium shadow-sm transition-all ${
              toast.type === "error"
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast({ message: "", type: "success" })}
              className="text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          </div>
        )}

        {/* KPI STATS ROW */}
        <StaffKpiStats stats={stats} canReceptionist={canReceptionist} />

        {/* STAFF TABLE & FILTERS */}
        <StaffTable
          staff={filteredStaff}
          loading={loading}
          roleFilter={roleFilter}
          canReceptionist={canReceptionist}
          statusFilter={statusFilter}
          searchQuery={searchQuery}
          onRoleFilterChange={setRoleFilter}
          onStatusFilterChange={setStatusFilter}
          onSearchQueryChange={setSearchQuery}
          onAddStaff={() => {
            setSelectedStaffForEdit(null);
            setFormModalOpen(true);
          }}
          onEditStaff={(item) => {
            setSelectedStaffForEdit(item);
            setFormModalOpen(true);
          }}
          onResetPassword={(item) => {
            setSelectedStaffForReset(item);
          }}
          onDeleteStaff={(item) => {
            setStaffToDelete(item);
          }}
        />
      </main>

      {/* CREATE / EDIT STAFF MODAL */}
      <StaffFormModal
        open={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setSelectedStaffForEdit(null);
        }}
        staff={selectedStaffForEdit}
        canReceptionist={canReceptionist}
        onSaved={(msg) => showToast(msg)}
      />

      {/* RESET PASSWORD MODAL */}
      {selectedStaffForReset && (
        <ResetStaffPasswordModal
          open={!!selectedStaffForReset}
          onClose={() => setSelectedStaffForReset(null)}
          staff={selectedStaffForReset}
          onResetSuccess={(msg) => showToast(msg)}
        />
      )}

      {/* DELETE CONFIRM DIALOG */}
      <ConfirmDialog
        open={!!staffToDelete}
        onClose={() => setStaffToDelete(null)}
        title="Delete Staff Member Account?"
        message={
          <>
            Are you sure you want to delete the account for{" "}
            <strong>{staffToDelete?.name || staffToDelete?.username}</strong>?
            They will immediately lose access to their dashboard.
          </>
        }
        confirmLabel="Delete Account"
        cancelLabel="Cancel"
        tone="danger"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
      />

      {/* PENDING INVITES */}
      <section className="mt-12">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          Pending Invitations
        </h2>
        {invitesLoading ? (
          <p className="text-sm text-gray-500">Loading invitations…</p>
        ) : pendingInvites.length === 0 ? (
          <p className="text-sm text-gray-500">No pending invitations.</p>
        ) : (
          <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="px-4 py-3 text-left font-medium text-gray-600">
                    Email
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">
                    Role
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">
                    Expires
                  </th>
                </tr>
              </thead>
              <tbody>
                {pendingInvites.map((invite) => (
                  <tr key={invite._id} className="border-b border-gray-50">
                    <td className="px-4 py-3 text-gray-700">{invite.email}</td>
                    <td className="px-4 py-3 text-gray-700">{invite.role}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                          invite.status === "PENDING"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {invite.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {new Date(invite.expiresAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* INVITE STAFF MODAL */}
      <InviteStaffModal
        open={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        onSaved={() => {
          setInviteModalOpen(false);
          fetchPendingInvites();
          showToast("Invitation sent successfully.");
        }}
      />
    </div>
  );
};

export default StaffPage;
