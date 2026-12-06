"use client";

import { toast } from "sonner";

export const notify = {
  success: (message: string, description?: string) => {
    toast.success(message, {
      description,
      duration: 3500,
      className: "border border-[#ff7218]/30 bg-[#24221e] text-[#fefdfc]",
    });
  },

  error: (message: string, description?: string) => {
    toast.error(message, {
      description,
      duration: 4500,
      className: "border border-red-500/30 bg-[#24221e] text-[#fefdfc]",
    });
  },

  info: (message: string, description?: string) => {
    toast.info(message, {
      description,
      duration: 3500,
      className: "border border-sky-500/30 bg-[#24221e] text-[#fefdfc]",
    });
  },

  warning: (message: string, description?: string) => {
    toast.warning(message, {
      description,
      duration: 4000,
      className: "border border-amber-500/30 bg-[#24221e] text-[#fefdfc]",
    });
  },
};

export default notify;
