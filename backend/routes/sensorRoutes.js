import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  getLatestSensorData,
  getSensorHistory,
  ingestSensorData
} from "../controllers/sensorController.js";

const router = Router();

const ingestLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Rate limit exceeded. Maximum 60 ingestion requests per minute per IP."
  }
});

router.post("/", ingestLimiter, ingestSensorData);
router.get("/latest", getLatestSensorData);
router.get("/history", getSensorHistory);

export default router;
