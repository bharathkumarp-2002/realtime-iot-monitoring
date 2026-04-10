import "dotenv/config";
import http from "node:http";
import process from "node:process";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import mongoose from "mongoose";
import sensorRoutes from "./routes/sensorRoutes.js";
import { initSocketServer } from "./sockets/socketManager.js";
import logger, { httpLogger } from "./utils/logger.js";

const app = express();
const server = http.createServer(app);

const port = Number(process.env.PORT ?? 5000);
const allowedOrigins = (process.env.CORS_ORIGIN ?? "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("CORS origin denied."));
    },
    credentials: true
  })
);
app.use(httpLogger);
app.use(express.json({ limit: "32kb" }));

app.use((error, _req, res, next) => {
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    res.status(400).json({
      error: "Malformed JSON payload.",
      details: ["Request body contains invalid JSON syntax."]
    });
    return;
  }

  next(error);
});

app.get("/healthz", (_req, res) => {
  const mongoReadyState = mongoose.connection.readyState;
  const isReady = mongoReadyState === 1;

  res.status(isReady ? 200 : 503).json({
    status: isReady ? "ok" : "degraded",
    mongoReadyState
  });
});

app.use("/api/v1/sensor-data", sensorRoutes);

app.use((_req, res) => {
  res.status(404).json({
    error: "Route not found."
  });
});

const mapErrorToStatus = (error) => {
  if (error?.statusCode) {
    return error.statusCode;
  }

  const errorName = String(error?.name ?? "");
  const message = String(error?.message ?? "").toLowerCase();

  if (errorName.includes("Validation")) {
    return 422;
  }

  if (
    errorName.includes("MongoServerSelection") ||
    message.includes("timed out") ||
    message.includes("topology")
  ) {
    return 503;
  }

  return 500;
};

app.use((error, _req, res, _next) => {
  const statusCode = mapErrorToStatus(error);

  logger.error(
    {
      err: error,
      statusCode
    },
    "Unhandled request error."
  );

  if (statusCode === 500) {
    res.status(500).json({
      error: "Internal server error."
    });
    return;
  }

  const body = {
    error: error.message || "Request failed."
  };

  if (statusCode === 422 && Array.isArray(error?.details)) {
    body.details = error.details;
  }

  res.status(statusCode).json(body);
});

const connectMongo = async () => {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI is required.");
  }

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: Number(
      process.env.MONGODB_SERVER_SELECTION_TIMEOUT_MS ?? 5000
    ),
    socketTimeoutMS: Number(process.env.MONGODB_SOCKET_TIMEOUT_MS ?? 10000),
    maxPoolSize: Number(process.env.MONGODB_MAX_POOL_SIZE ?? 50),
    minPoolSize: Number(process.env.MONGODB_MIN_POOL_SIZE ?? 5)
  });
};

const startServer = async () => {
  await connectMongo();
  initSocketServer(server);

  await new Promise((resolve) => {
    server.listen(port, () => {
      logger.info({ port }, "Industrial IoT backend started.");
      resolve();
    });
  });
};

const shutdown = async (signal) => {
  logger.warn({ signal }, "Shutdown initiated.");

  await new Promise((resolve) => {
    server.close(() => resolve());
  });

  await mongoose.connection.close(false);
  logger.info("Shutdown completed.");
  process.exit(0);
};

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "Unhandled promise rejection.");
});

process.on("uncaughtException", (error) => {
  logger.fatal({ err: error }, "Uncaught exception.");
  void shutdown("uncaughtException");
});

startServer().catch((error) => {
  logger.fatal({ err: error }, "Failed to start backend.");
  process.exit(1);
});
