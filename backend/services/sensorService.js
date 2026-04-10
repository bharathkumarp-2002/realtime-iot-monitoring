import { createHash } from "node:crypto";
import mongoose from "mongoose";
import SensorReading from "../models/SensorReading.js";
import { schemaFields } from "../utils/validator.js";

const dedupWindowSeconds = Number(process.env.DEDUP_WINDOW_SECONDS ?? 1);

const toPublicReading = (reading) => {
  if (!reading) {
    return null;
  }

  const source = typeof reading.toObject === "function" ? reading.toObject() : reading;

  return {
    _id: source._id,
    voltage: source.voltage,
    current: source.current,
    rpm: source.rpm,
    force: source.force,
    torque: source.torque,
    inputPower: source.inputPower,
    outputPower: source.outputPower,
    efficiency: source.efficiency,
    timestamp: source.timestamp
  };
};

const isDatabaseTimeoutError = (error) => {
  const message = String(error?.message ?? "").toLowerCase();

  return (
    message.includes("timed out") ||
    message.includes("buffering timed out") ||
    error?.name === "MongoServerSelectionError" ||
    error?.name === "MongooseServerSelectionError"
  );
};

const createServiceError = (statusCode, message, details) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  if (details) {
    error.details = details;
  }
  return error;
};

const createPayloadHash = (payload) => {
  const canonicalPayload = schemaFields
    .map((field) => `${field}:${Number(payload[field]).toFixed(6)}`)
    .join("|");

  return createHash("sha256").update(canonicalPayload).digest("hex");
};

const assertDbAvailable = () => {
  if (mongoose.connection.readyState !== 1) {
    throw createServiceError(503, "Database is unavailable.");
  }
};

export const ingestSensorReading = async (payload) => {
  assertDbAvailable();

  const timestamp = new Date();
  const ingestBucket = Math.floor(timestamp.getTime() / (dedupWindowSeconds * 1000));
  const payloadHash = createPayloadHash(payload);

  try {
    const created = await SensorReading.create({
      ...payload,
      payloadHash,
      ingestBucket,
      timestamp
    });

    return {
      inserted: true,
      duplicate: false,
      reading: toPublicReading(created)
    };
  } catch (error) {
    if (error?.code === 11000) {
      const existing = await SensorReading.findOne({ payloadHash, ingestBucket }).lean();

      return {
        inserted: false,
        duplicate: true,
        reading: toPublicReading(existing)
      };
    }

    if (isDatabaseTimeoutError(error)) {
      throw createServiceError(503, "Database operation timed out.");
    }

    throw error;
  }
};

export const fetchLatestSensorReading = async () => {
  assertDbAvailable();

  try {
    const latest = await SensorReading.findOne().sort({ timestamp: -1 }).lean();
    return toPublicReading(latest);
  } catch (error) {
    if (isDatabaseTimeoutError(error)) {
      throw createServiceError(503, "Database operation timed out.");
    }

    throw error;
  }
};

export const fetchSensorHistory = async ({ limit, before }) => {
  assertDbAvailable();

  const query = {};
  if (before instanceof Date) {
    query.timestamp = { $lt: before };
  }

  try {
    const history = await SensorReading.find(query)
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    return history.map((reading) => toPublicReading(reading));
  } catch (error) {
    if (isDatabaseTimeoutError(error)) {
      throw createServiceError(503, "Database operation timed out.");
    }

    throw error;
  }
};
