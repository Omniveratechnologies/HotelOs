import { useState } from "react";
import { Plus, Store, Trash2 } from "lucide-react";
import { outletsApi, subscriptionsApi } from "@hotelos/api";
import {
  useMutation,
  useQuery,
  useQueryClient,
  queryKeys,
} from "@hotelos/query";
import { Header } from "@hotelos/ui/components";

export default function OutletsPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [type, setType] = useState("RESTAURANT");
  const [errorMsg, setErrorMsg] = useState("");

  const {
    data: outlets = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: queryKeys.outlets.list(),
    queryFn: () => outletsApi.fetchOutlets(),
    retry: false,
  });

  const { data: subData } = useQuery({
    queryKey: queryKeys.subscriptions.me(),
    queryFn: () => subscriptionsApi.fetchMySubscription(),
  });

  const maxOutlets = subData?.entitlements?.limits?.maxOutlets;

  const createMutation = useMutation({
    mutationFn: (payload) => outletsApi.createOutlet(payload),
    onSuccess: () => {
      setName("");
      setErrorMsg("");
      queryClient.invalidateQueries({ queryKey: queryKeys.outlets.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions.me() });
    },
    onError: (err) => {
      setErrorMsg(err?.message || "Could not create outlet");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => outletsApi.deleteOutlet(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.outlets.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions.me() });
    },
  });

  const handleCreate = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    createMutation.mutate({ name: name.trim(), type });
  };

  return (
    <div className="bg-background-50 flex min-w-0 flex-1 flex-col">
      <Header
        pageTitle="Restaurant & POS Outlets"
        pageDescription="Configure the outlets that can use POS and restaurant features."
      >
        <span className="text-xs font-semibold text-slate-500">
          Active outlets: {outlets.length} /{" "}
          {maxOutlets === null || maxOutlets === undefined
            ? "Unlimited"
            : maxOutlets}
        </span>
      </Header>
      <div className="mx-auto w-full max-w-4xl space-y-6 p-6">
        {(errorMsg || error) && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {errorMsg || error?.message || "Could not load outlets"}
          </div>
        )}

        <form
          onSubmit={handleCreate}
          className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
        >
          <div className="min-w-[200px] flex-1">
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Outlet Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Rooftop Café"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="RESTAURANT">Restaurant</option>
              <option value="CAFE">Café</option>
              <option value="BAR">Bar</option>
              <option value="ROOM_SERVICE">Room Service</option>
              <option value="KITCHEN">Cloud Kitchen</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <Plus size={16} /> Add Outlet
          </button>
        </form>

        <div className="grid gap-4 sm:grid-cols-2">
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading outlets...</p>
          ) : outlets.length === 0 ? (
            <p className="text-sm text-slate-500">No outlets configured yet.</p>
          ) : (
            outlets.map((outlet) => (
              <div
                key={outlet._id}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-slate-100 p-2.5 text-slate-700">
                    <Store size={18} />
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900">
                      {outlet.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {outlet.code} • {outlet.type}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteMutation.mutate(outlet._id)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
