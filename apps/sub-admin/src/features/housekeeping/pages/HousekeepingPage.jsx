import { useState } from "react";
import { Header } from "@hotelos/ui/components";
import {
  useMutation,
  useQuery,
  useQueryClient,
  queryKeys,
} from "@hotelos/query";
import { roomsApi, serviceRequestsApi } from "@hotelos/api";

const STATUS_BADGE = {
  REQUESTED: "bg-amber-100 text-amber-800",
  ACKNOWLEDGED: "bg-blue-100 text-blue-800",
  IN_PROGRESS: "bg-indigo-100 text-indigo-800",
  COMPLETED: "bg-emerald-100 text-emerald-800",
  CANCELLED: "bg-slate-100 text-slate-600",
};

export default function HousekeepingPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState("ALL");
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({
    roomId: "",
    type: "HOUSEKEEPING",
    description: "",
    priority: "normal",
  });
  const [errorMsg, setErrorMsg] = useState("");

  const { data: requests = [], isLoading } = useQuery({
    queryKey: queryKeys.requests.list("sub-admin"),
    queryFn: () => serviceRequestsApi.getStaffRequests(),
  });

  const { data: rooms = [] } = useQuery({
    queryKey: queryKeys.rooms.all,
    queryFn: () => roomsApi.getRooms(),
  });

  const updateStatusMut = useMutation({
    mutationFn: ({ id, status }) =>
      serviceRequestsApi.updateRequestStatusApi(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.requests.all });
    },
  });

  const createDeskMut = useMutation({
    mutationFn: (payload) => serviceRequestsApi.createDeskRequest(payload),
    onSuccess: () => {
      setShowNew(false);
      setForm({
        roomId: "",
        type: "HOUSEKEEPING",
        description: "",
        priority: "normal",
      });
      setErrorMsg("");
      queryClient.invalidateQueries({ queryKey: queryKeys.requests.all });
    },
    onError: (err) => {
      setErrorMsg(err?.message || "Failed to create housekeeping request.");
    },
  });

  const rows = Array.isArray(requests) ? requests : [];
  const filtered =
    filter === "ALL"
      ? rows
      : rows.filter((r) => String(r.status || "").toUpperCase() === filter);

  return (
    <div className="bg-background-50 flex min-w-0 flex-1 flex-col">
      <Header
        pageTitle="Housekeeping & Service Requests"
        pageDescription="Monitor room cleaning, maintenance, and guest assistance requests across your property."
      >
        <button
          type="button"
          onClick={() => {
            setErrorMsg("");
            setShowNew((v) => !v);
          }}
          className="bg-primary-500 hover:bg-primary-600 cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold text-white transition"
        >
          {showNew ? "Close" : "+ New Task"}
        </button>
      </Header>

      <main className="space-y-5 px-6 py-8 lg:px-10">
        {showNew && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!form.roomId) {
                setErrorMsg("Please select an occupied/checked-in room.");
                return;
              }
              createDeskMut.mutate(form);
            }}
            className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:grid-cols-4"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Room
              </label>
              <select
                value={form.roomId}
                onChange={(e) =>
                  setForm((p) => ({ ...p, roomId: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                required
              >
                <option value="">Select room…</option>
                {(Array.isArray(rooms) ? rooms : []).map((r) => (
                  <option key={r.id || r._id} value={r.id || r._id}>
                    Room {r.roomNumber} ({r.status})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Type
              </label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm((p) => ({ ...p, type: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="HOUSEKEEPING">Housekeeping</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="ROOM_SERVICE">Room Service</option>
                <option value="CONCIERGE">Concierge</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Notes
              </label>
              <input
                type="text"
                value={form.description}
                onChange={(e) =>
                  setForm((p) => ({ ...p, description: e.target.value }))
                }
                placeholder="e.g. Deep clean & fresh towels"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-end gap-2">
              <button
                type="submit"
                disabled={createDeskMut.isPending}
                className="bg-brand-900 hover:bg-brand-800 w-full cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {createDeskMut.isPending ? "Creating…" : "Create Task"}
              </button>
            </div>
            {errorMsg && (
              <p className="col-span-full text-xs font-medium text-rose-600">
                {errorMsg}
              </p>
            )}
          </form>
        )}

        <div className="flex flex-wrap gap-2">
          {[
            "ALL",
            "REQUESTED",
            "ACKNOWLEDGED",
            "IN_PROGRESS",
            "COMPLETED",
            "CANCELLED",
          ].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === st
                  ? "bg-brand-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {st.replace(/_/g, " ")}
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          {isLoading ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Loading housekeeping requests…
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No housekeeping or service requests found.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="px-5 py-3.5">Room</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Details</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((req) => {
                  const st = String(req.status || "REQUESTED").toUpperCase();
                  return (
                    <tr
                      key={req.id || req._id}
                      className="hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-3.5 font-semibold text-slate-900">
                        {req.roomNumber ? `Room ${req.roomNumber}` : "—"}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        {String(req.type || "SERVICE").replace(/_/g, " ")}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {req.description || "—"}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            STATUS_BADGE[st] || "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {st.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <select
                          value={st}
                          onChange={(e) =>
                            updateStatusMut.mutate({
                              id: req.id || req._id,
                              status: e.target.value,
                            })
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
                        >
                          <option value="REQUESTED" disabled>
                            REQUESTED
                          </option>
                          <option value="ACKNOWLEDGED">ACKNOWLEDGED</option>
                          <option value="IN_PROGRESS">IN PROGRESS</option>
                          <option value="COMPLETED">COMPLETED</option>
                          <option value="CANCELLED">CANCELLED</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
