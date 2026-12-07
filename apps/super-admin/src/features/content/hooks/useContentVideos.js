import { contentApi } from "@hotelos/api";
import { useMutation, useQuery, useQueryClient } from "@hotelos/query";

// Local key: packages/query is shared, so the content key lives in this app.
export const CONTENT_VIDEOS_KEY = ["super-admin", "content-videos"];

export function useContentVideos() {
  const query = useQuery({
    queryKey: CONTENT_VIDEOS_KEY,
    queryFn: contentApi.fetchVideoSettings,
    staleTime: 30_000,
  });

  return {
    ...query,
    settings: query.data || {},
    error: query.error?.message || null,
  };
}

export function useContentVideoMutations() {
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: CONTENT_VIDEOS_KEY });

  const saveLink = useMutation({
    mutationFn: ({ slot, linkUrl }) =>
      contentApi.saveVideoSlot(slot, {
        mode: "LINK",
        linkUrl: linkUrl || null,
      }),
    onSuccess: invalidate,
  });
  const setMode = useMutation({
    // Keep the saved link in the payload so a mode-only change never clears it.
    mutationFn: ({ slot, mode, linkUrl }) =>
      contentApi.saveVideoSlot(
        slot,
        linkUrl != null ? { mode, linkUrl } : { mode },
      ),
    onSuccess: invalidate,
  });
  const requestUploadUrl = useMutation({
    mutationFn: contentApi.createVideoUploadUrl,
  });
  const confirmUpload = useMutation({
    mutationFn: ({ slot, key, fileName, contentType, size }) =>
      contentApi.confirmVideoUpload(slot, { key, fileName, contentType, size }),
    onSuccess: invalidate,
  });
  const deleteUpload = useMutation({
    mutationFn: contentApi.deleteVideoUpload,
    onSuccess: invalidate,
  });

  return { saveLink, setMode, requestUploadUrl, confirmUpload, deleteUpload };
}
