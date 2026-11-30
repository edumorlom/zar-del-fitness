"use client";

import type { ComponentProps } from "react";
import { useMotion } from "./MotionProvider";

export function VideoButton({ videoId, cursor, ...rest }: { videoId: string; cursor: string } & ComponentProps<"button">) {
  const { openVideo } = useMotion();
  return <button type="button" data-cursor={cursor} onClick={() => openVideo(videoId)} {...rest} />;
}
