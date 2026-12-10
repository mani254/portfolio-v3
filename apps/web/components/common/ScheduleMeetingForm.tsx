"use client";

import { useThemeState } from "@/hooks/useTheme";
import Cal, { getCalApi } from "@calcom/embed-react";
import { useEffect } from "react";

export interface ScheduleMeetingFormProps {
  onSuccess?: () => void;
}

export function ScheduleMeetingForm({ onSuccess: _onSuccess }: ScheduleMeetingFormProps = {}) {
  const { theme } = useThemeState();
  const calTheme = theme === "light" ? "light" : "dark";

  useEffect(() => {
    (async function () {
      const cal = await getCalApi();
      cal("ui", {
        theme: calTheme,
        styles: {
          branding: { brandColor: calTheme === "dark" ? "#5cb2df" : "#2576ad" },
        },
        hideEventTypeDetails: false,
        layout: "month_view",
      });
    })();
  }, [calTheme]);

  return (
    <div
      style={{ colorScheme: calTheme }}
      data-theme={calTheme}
      className="w-full min-h-[580px] bg-card rounded-2xl overflow-hidden border border-border/60"
    >
      <Cal
        key={calTheme}
        calLink="sai-manikanta-mamidi-azzmtf/30min"
        style={{ width: "100%", height: "100%", minHeight: "560px", overflow: "auto" }}
        config={{ layout: "month_view", theme: calTheme }}
      />
    </div>
  );
}
