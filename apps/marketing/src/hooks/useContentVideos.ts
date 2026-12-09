"use client";

import { useEffect, useState } from "react";

export type VideoSlot = "home" | "pms" | "pos" | "fallback";
export type VideoKind = "youtube" | "vimeo" | "mp4";

export interface VideoSource {
  kind: VideoKind | null;
  src: string | null;
}

export type VideoMap = Record<VideoSlot, VideoSource>;

const EMPTY_VIDEO: VideoSource = { kind: null, src: null };
export const EMPTY_VIDEOS: VideoMap = {
  home: EMPTY_VIDEO,
  pms: EMPTY_VIDEO,
  pos: EMPTY_VIDEO,
  fallback: EMPTY_VIDEO,
};

// One request per page load, shared by every hero that asks for a slot.
let sharedRequest: Promise<VideoMap> | null = null;

function requestVideos(): Promise<VideoMap> {
  if (!sharedRequest) {
    sharedRequest = fetch("/api/content/videos", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        const result = { ...EMPTY_VIDEOS };
        const slots = (data?.videos ?? {}) as Record<string, VideoSource>;
        for (const slot of Object.keys(result) as VideoSlot[]) {
          const candidate = slots[slot];
          const src = candidate?.src?.trim();
          result[slot] =
            candidate?.kind && src
              ? { kind: candidate.kind, src }
              : EMPTY_VIDEO;
        }
        return result;
      })
      .catch(() => EMPTY_VIDEOS);
  }
  return sharedRequest;
}

export function useContentVideos() {
  const [videos, setVideos] = useState<VideoMap>(EMPTY_VIDEOS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    requestVideos().then((result) => {
      if (!active) return;
      setVideos(result);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return { videos, loading };
}

/** Returns a playable slot, or null so callers can hide the button entirely. */
export function useSlotVideo(slot: VideoSlot): VideoSource | null {
  const { videos } = useContentVideos();
  const video = videos[slot];
  return video?.kind && video.src ? video : null;
}
