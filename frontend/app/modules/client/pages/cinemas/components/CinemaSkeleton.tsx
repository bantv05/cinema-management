"use client";

import { Skeleton } from "@/app/modules/client/components/Loading";

export default function CinemaSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-5 xl:col-span-5 space-y-4">
        <div className="flex items-center justify-between pb-1">
          <Skeleton className="h-7 w-44 rounded-lg" />
          <Skeleton className="h-4 w-20 rounded-md" />
        </div>

        <div className="space-y-3.5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-[#38342e]/60 bg-[#22201c] p-5 space-y-3"
            >
              <div className="flex justify-between items-center">
                <Skeleton className="h-4 w-28 rounded-md" />
                <Skeleton className="h-4 w-16 rounded-md" />
              </div>
              <Skeleton className="h-6 w-3/4 rounded-lg" />
              <Skeleton className="h-4 w-full rounded-md" />
              <div className="pt-2 flex gap-2">
                <Skeleton className="h-9 flex-1 rounded-xl" />
                <Skeleton className="h-9 w-24 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-7 xl:col-span-7 space-y-4">
        <div className="flex items-center justify-between pb-1">
          <Skeleton className="h-7 w-40 rounded-lg" />
          <Skeleton className="h-8 w-32 rounded-xl" />
        </div>

        <div className="h-[480px] sm:h-[540px] lg:h-[580px] w-full rounded-2xl border border-[#38342e]/60 bg-[#22201c] p-4 flex flex-col items-center justify-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#ff7218] border-t-transparent" />
          <Skeleton className="h-4 w-44 rounded-md" />
        </div>

        <div className="rounded-2xl border border-[#38342e]/60 bg-[#22201c] p-5 flex justify-between items-center">
          <div className="space-y-2 flex-1">
            <Skeleton className="h-5 w-48 rounded-md" />
            <Skeleton className="h-4 w-72 rounded-md" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-28 rounded-xl" />
            <Skeleton className="h-9 w-24 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
