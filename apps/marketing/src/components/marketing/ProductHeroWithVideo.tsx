"use client";

import ProductHero, { type ProductHeroProps } from "./ProductHero";
import { useSlotVideo, type VideoSlot } from "@/hooks/useContentVideos";

/** Client bridge: resolves the configured video slot before rendering a hero. */
export default function ProductHeroWithVideo({
  videoSlot = "fallback",
  ...props
}: ProductHeroProps & { videoSlot?: VideoSlot }) {
  const videoUrl = useSlotVideo(videoSlot);
  return <ProductHero {...props} videoUrl={videoUrl} />;
}
