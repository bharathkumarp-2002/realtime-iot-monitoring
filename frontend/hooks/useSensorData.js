import { useCallback, useMemo, useState } from "react";

const METRIC_FIELDS = [
  "voltage",
  "current",
  "rpm",
  "force",
  "torque",
  "inputPower",
  "outputPower",
  "efficiency"
];

const normalizeReading = (reading) => {
  if (!reading || typeof reading !== "object") {
    return null;
  }

  const normalized = {};
  for (const field of METRIC_FIELDS) {
    const value = Number(reading[field]);
    if (!Number.isFinite(value)) {
      return null;
    }
    normalized[field] = value;
  }

  const timestamp = new Date(reading.timestamp ?? Date.now());
  if (Number.isNaN(timestamp.getTime())) {
    return null;
  }

  return {
    _id: reading._id ?? null,
    ...normalized,
    timestamp: timestamp.toISOString()
  };
};

const dedupeAndSort = (readings, bufferSize) => {
  const deduped = new Map();

  for (const reading of readings) {
    const key = reading._id ?? reading.timestamp;
    deduped.set(key, reading);
  }

  const sorted = Array.from(deduped.values()).sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  return sorted.slice(-bufferSize);
};

const useSensorData = (bufferSize = 100) => {
  const [readings, setReadings] = useState([]);

  const setInitialHistory = useCallback(
    (history) => {
      if (!Array.isArray(history)) {
        return;
      }

      const normalizedHistory = history
        .map((reading) => normalizeReading(reading))
        .filter(Boolean);

      setReadings(dedupeAndSort(normalizedHistory, bufferSize));
    },
    [bufferSize]
  );

  const appendReading = useCallback(
    (reading) => {
      const normalized = normalizeReading(reading);
      if (!normalized) {
        return;
      }

      setReadings((previousReadings) => {
        const previousLast = previousReadings[previousReadings.length - 1];
        const previousKey = previousLast
          ? previousLast._id ?? previousLast.timestamp
          : null;
        const nextKey = normalized._id ?? normalized.timestamp;

        if (previousKey && previousKey === nextKey) {
          return previousReadings;
        }

        const next = [...previousReadings, normalized];
        if (next.length <= bufferSize) {
          return next;
        }

        return next.slice(next.length - bufferSize);
      });
    },
    [bufferSize]
  );

  const latestReading = useMemo(() => {
    if (readings.length === 0) {
      return null;
    }

    return readings[readings.length - 1];
  }, [readings]);

  return {
    readings,
    latestReading,
    setInitialHistory,
    appendReading
  };
};

export default useSensorData;
