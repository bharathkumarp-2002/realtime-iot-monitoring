import {
  fetchLatestSensorReading,
  fetchSensorHistory,
  ingestSensorReading
} from "../services/sensorService.js";
import { emitSensorUpdate } from "../sockets/socketManager.js";
import { validateSensorPayload } from "../utils/validator.js";

const parseLimit = (rawLimit) => {
  if (rawLimit === undefined) {
    return 100;
  }

  const parsed = Number(rawLimit);
  if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 500) {
    return null;
  }

  return parsed;
};

export const ingestSensorData = async (req, res, next) => {
  try {
    const validation = validateSensorPayload(req.body);

    if (!validation.valid) {
      return res.status(422).json({
        error: "Sensor payload validation failed.",
        details: validation.errors
      });
    }

    const result = await ingestSensorReading(validation.normalized);

    if (result.inserted) {
      emitSensorUpdate(result.reading);
    }

    return res.status(result.inserted ? 201 : 200).json({
      data: result.reading,
      meta: {
        duplicate: result.duplicate
      }
    });
  } catch (error) {
    return next(error);
  }
};

export const getLatestSensorData = async (_req, res, next) => {
  try {
    const latestReading = await fetchLatestSensorReading();

    if (!latestReading) {
      return res.status(404).json({
        error: "No sensor readings found."
      });
    }

    return res.status(200).json({
      data: latestReading
    });
  } catch (error) {
    return next(error);
  }
};

export const getSensorHistory = async (req, res, next) => {
  try {
    const limit = parseLimit(req.query.limit);
    if (!limit) {
      return res.status(422).json({
        error: "Query parameter 'limit' must be an integer between 1 and 500."
      });
    }

    let before;
    if (req.query.before) {
      before = new Date(req.query.before);
      if (Number.isNaN(before.getTime())) {
        return res.status(422).json({
          error: "Query parameter 'before' must be a valid ISO-8601 timestamp."
        });
      }
    }

    const history = await fetchSensorHistory({ limit, before });

    return res.status(200).json({
      data: history,
      meta: {
        count: history.length,
        limit,
        before: before ? before.toISOString() : null
      }
    });
  } catch (error) {
    return next(error);
  }
};
