"use client";

import { Loader2, Film } from "lucide-react";

interface LoadingProps {
  text?: string;
  fullScreen?: boolean;
  size?: "sm" | "md" | "lg";
}

export function Loading({
  text = "Đang tải dữ liệu...",
  fullScreen = false,
  size = "md",
}: LoadingProps) {
  const sizeMap = {
    sm: "h-5 w-5",
    md: "h-8 w-8",
    lg: "h-12 w-12",
  };

  const content = (
    <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="relative flex items-center justify-center">
        <Loader2 className={`${sizeMap[size]} animate-spin text-[#ff7218]`} />
        <Film className="absolute h-3.5 w-3.5 text-[#ffa43c]" />
      </div>
      {text && <p className="text-xs font-medium text-[#b8b3ab]">{text}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#24221e]/80 backdrop-blur-xs">
        {content}
      </div>
    );
  }

  return content;
}

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = "" }: SkeletonProps) {
  return (
    <div
      className={`animate-pulse rounded-md bg-[#2d2a25] ${className}`}
      aria-hidden="true"
    />
  );
}

export default Loading;
