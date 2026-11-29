"use client";

import type { ComponentProps } from "react";
import { useMotion } from "./MotionProvider";

export function VideoButton({ videoId, ...rest }: { videoId: string } & ComponentProps<"button">) {
  const { openVideo } = useMotion();
  return <button type="button" onClick={() => openVideo(videoId)} {...rest} />;
}
