import mongoose from "mongoose";

const sevenDaysInSeconds = 7 * 24 * 60 * 60;

const sensorReadingSchema = new mongoose.Schema(
  {
    voltage: { type: Number, required: true },
    current: { type: Number, required: true },
    rpm: { type: Number, required: true },
    force: { type: Number, required: true },
    torque: { type: Number, required: true },
    inputPower: { type: Number, required: true },
    outputPower: { type: Number, required: true },
    efficiency: { type: Number, required: true, max: 100 },
    payloadHash: { type: String, required: true, select: false },
    ingestBucket: { type: Number, required: true, select: false },
    timestamp: { type: Date, default: Date.now }
  },
  {
    versionKey: false
  }
);

sensorReadingSchema.index({ timestamp: -1 }, { name: "idx_timestamp_desc" });
sensorReadingSchema.index(
  { timestamp: 1 },
  { expireAfterSeconds: sevenDaysInSeconds, name: "idx_ttl_7d" }
);
sensorReadingSchema.index(
  { payloadHash: 1, ingestBucket: 1 },
  { unique: true, name: "uniq_payload_bucket" }
);

const SensorReading = mongoose.model("SensorReading", sensorReadingSchema);

export default SensorReading;
