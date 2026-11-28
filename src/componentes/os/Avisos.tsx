"use client";
import { Toaster } from "sonner";

/** Avisos breves abajo a la derecha: vidrio, apilados, con respiración sutil. */
export function Avisos() {
  return (
    <Toaster
      position="bottom-right"
      visibleToasts={4}
      gap={10}
      offset={{ bottom: 104, right: 24 }}
      mobileOffset={{ bottom: 84, left: 16, right: 16 }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "aviso flotante flex items-start gap-3 w-[min(360px,calc(100vw-32px))] rounded-[16px] px-4 py-3.5 text-[13.5px] text-texto",
          title: "font-medium",
          description: "text-[12.5px] text-texto-2 mt-0.5",
          actionButton: "boton !min-h-8 !h-8 !px-3 text-[12px] ml-auto shrink-0",
          success: "[&_[data-icon]]:text-bien",
          error: "[&_[data-icon]]:text-alerta",
          icon: "mt-0.5",
        },
      }}
    />
  );
}
