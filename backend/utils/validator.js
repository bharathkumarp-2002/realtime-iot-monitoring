const REQUIRED_FIELDS = [
  "voltage",
  "current",
  "rpm",
  "force",
  "torque",
  "inputPower",
  "outputPower",
  "efficiency"
];

const buildError = (field, message) => ({ field, message });

export const validateSensorPayload = (payload) => {
  const errors = [];
  const normalized = {};

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {
      valid: false,
      errors: [buildError("payload", "Request body must be a JSON object.")]
    };
  }

  for (const field of REQUIRED_FIELDS) {
    if (!(field in payload)) {
      errors.push(buildError(field, "Field is required."));
      continue;
    }

    const rawValue = payload[field];

    if (rawValue === null || rawValue === undefined || rawValue === "") {
      errors.push(buildError(field, "Field cannot be null, undefined, or empty."));
      continue;
    }

    const numericValue = Number(rawValue);
    if (!Number.isFinite(numericValue)) {
      errors.push(buildError(field, "Field must be a finite number."));
      continue;
    }

    normalized[field] = numericValue;
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  if (normalized.voltage <= 0) {
    errors.push(buildError("voltage", "Voltage must be greater than 0."));
  }

  if (normalized.current < 0) {
    errors.push(buildError("current", "Current must be greater than or equal to 0."));
  }

  if (normalized.rpm < 0) {
    errors.push(buildError("rpm", "RPM must be greater than or equal to 0."));
  }

  if (normalized.efficiency > 100) {
    errors.push(buildError("efficiency", "Efficiency must be less than or equal to 100."));
  }

  return {
    valid: errors.length === 0,
    errors,
    normalized
  };
};

export const schemaFields = REQUIRED_FIELDS;
