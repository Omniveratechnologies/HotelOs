"use client";

import Hero from "./Hero";
import { useSlotVideo } from "@/hooks/useContentVideos";

/** Client bridge for the server-rendered home hero's "home" video slot. */
export default function HeroWithVideo({
  images,
}: {
  images: { background?: string; mockup?: string };
}) {
  const videoUrl = useSlotVideo("home");
  return <Hero images={images} videoUrl={videoUrl} />;
}
