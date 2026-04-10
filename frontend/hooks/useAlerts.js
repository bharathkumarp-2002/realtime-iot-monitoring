import { useMemo } from "react";

const useAlerts = (latestReading, safeCurrentLimit) => {
  return useMemo(() => {
    const alerts = [];

    if (!latestReading) {
      return alerts;
    }

    if (latestReading.efficiency < 60) {
      alerts.push({
        id: "efficiency-low",
        severity: "warning",
        label: "Efficiency Warning",
        message: `Efficiency dropped to ${latestReading.efficiency.toFixed(1)}%.`
      });
    }

    if (latestReading.current > safeCurrentLimit) {
      alerts.push({
        id: "current-high",
        severity: "danger",
        label: "Current Alert",
        message: `Current exceeded safe limit (${safeCurrentLimit.toFixed(1)} A).`
      });
    }

    return alerts;
  }, [latestReading, safeCurrentLimit]);
};

export default useAlerts;
