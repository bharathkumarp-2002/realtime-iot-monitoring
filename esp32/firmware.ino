#if defined(ESP8266)
#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClientSecure.h>
#elif defined(ESP32)
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#else
#error "Unsupported board. Use ESP8266 or ESP32."
#endif
#include <math.h>

const char* WIFI_SSID = "iotlab";
const char* WIFI_PASSWORD = "password";
const char* API_ENDPOINT = "http://192.168.219.114:5000/api/v1/sensor-data";
const uint32_t POST_INTERVAL_MS = 1000;
const uint32_t WIFI_RETRY_INTERVAL_MS = 5000;
const uint16_t HTTP_TIMEOUT_MS = 3000;
const uint8_t MAX_POST_RETRIES = 3;
const float SHAFT_RADIUS_M = 0.5f;

unsigned long lastPostAtMs = 0;
unsigned long lastWiFiAttemptAtMs = 0;
bool wasWiFiConnected = false;
uint32_t cycleNumber = 0;
float simulationPhase = 0.0f;

struct SensorPayload {
  float voltage;
  float current;
  float rpm;
  float force;
  float torque;
  float inputPower;
  float outputPower;
  float efficiency;
};

void logEvent(const char* level, const char* event, uint8_t attempt, int statusCode, unsigned long latencyMs, const String& detail) {
  Serial.printf(
    "{\"level\":\"%s\",\"event\":\"%s\",\"cycle\":%lu,\"attempt\":%u,\"statusCode\":%d,\"latencyMs\":%lu,\"wifi\":\"%s\",\"detail\":\"%s\"}\n",
    level,
    event,
    static_cast<unsigned long>(cycleNumber),
    attempt,
    statusCode,
    latencyMs,
    WiFi.status() == WL_CONNECTED ? "connected" : "disconnected",
    detail.c_str()
  );
}

String buildPayloadJson(const SensorPayload& payload) {
  String json = "{";
  json += "\"voltage\":" + String(payload.voltage, 2) + ",";
  json += "\"current\":" + String(payload.current, 2) + ",";
  json += "\"rpm\":" + String(payload.rpm, 2) + ",";
  json += "\"force\":" + String(payload.force, 2) + ",";
  json += "\"torque\":" + String(payload.torque, 2) + ",";
  json += "\"inputPower\":" + String(payload.inputPower, 2) + ",";
  json += "\"outputPower\":" + String(payload.outputPower, 2) + ",";
  json += "\"efficiency\":" + String(payload.efficiency, 2);
  json += "}";
  return json;
}

SensorPayload generatePayload() {
  simulationPhase += 0.09f;
  if (simulationPhase > (2.0f * PI)) {
    simulationPhase = 0.0f;
  }

  SensorPayload payload{};
  payload.voltage = 220.0f + (3.2f * sinf(simulationPhase));
  payload.current = 2.5f + (0.20f * cosf(simulationPhase * 1.12f));
  payload.rpm = 1480.0f + (55.0f * sinf(simulationPhase * 0.76f));
  payload.torque = 4.8f + (0.45f * cosf(simulationPhase * 0.64f));
  payload.force = payload.torque / SHAFT_RADIUS_M;
  payload.inputPower = payload.voltage * payload.current;
  payload.outputPower = (2.0f * PI * payload.rpm * payload.torque) / 60.0f;

  if (payload.inputPower <= 0.0f) {
    payload.efficiency = 0.0f;
  } else {
    payload.efficiency = (payload.outputPower / payload.inputPower) * 100.0f;
  }

  if (payload.efficiency > 98.8f) {
    payload.efficiency = 98.8f;
  }

  if (payload.efficiency < 0.0f) {
    payload.efficiency = 0.0f;
  }

  return payload;
}

bool isHttpsEndpoint(const char* url) {
  if (url == nullptr) {
    return false;
  }

  String endpoint(url);
  return endpoint.startsWith("https://");
}

void ensureWiFiConnected() {
  if (WiFi.status() == WL_CONNECTED) {
    return;
  }

  unsigned long now = millis();
  if ((now - lastWiFiAttemptAtMs) < WIFI_RETRY_INTERVAL_MS) {
    return;
  }

  lastWiFiAttemptAtMs = now;
  WiFi.disconnect();
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  logEvent("INFO", "wifi-retry", 0, 0, 0, "Initiated WiFi reconnect attempt");
}

bool postPayloadToBackend(const String& jsonPayload, uint8_t attempt) {
  HTTPClient http;
  http.setTimeout(HTTP_TIMEOUT_MS);

  bool beginOk = false;

  if (isHttpsEndpoint(API_ENDPOINT)) {
    WiFiClientSecure secureClient;
    secureClient.setInsecure();
    beginOk = http.begin(secureClient, API_ENDPOINT);
  } else {
    WiFiClient plainClient;
    beginOk = http.begin(plainClient, API_ENDPOINT);
  }

  if (!beginOk) {
    logEvent("ERROR", "http-begin-failed", attempt, 0, 0, "Unable to initialize HTTP client");
    return false;
  }

  http.addHeader("Content-Type", "application/json");

  unsigned long startedAt = millis();
  int statusCode = http.POST(jsonPayload);
  unsigned long latencyMs = millis() - startedAt;

  bool success = statusCode >= 200 && statusCode < 300;

  if (success) {
    logEvent("INFO", "post-success", attempt, statusCode, latencyMs, "Telemetry accepted by backend");
  } else {
    String responseBody = statusCode > 0 ? http.getString() : "no-response";
    logEvent("WARN", "post-failed", attempt, statusCode, latencyMs, responseBody);
  }

  http.end();
  return success;
}

void runPostCycle() {
  cycleNumber++;

  if (WiFi.status() != WL_CONNECTED) {
    logEvent("WARN", "cycle-skipped", 0, 0, 0, "WiFi disconnected, cycle skipped");
    return;
  }

  SensorPayload payload = generatePayload();
  String jsonPayload = buildPayloadJson(payload);

  for (uint8_t attempt = 1; attempt <= MAX_POST_RETRIES; attempt++) {
    if (postPayloadToBackend(jsonPayload, attempt)) {
      return;
    }
  }

  logEvent("ERROR", "cycle-failed", MAX_POST_RETRIES, 0, 0, "Exceeded retry limit, dropping cycle");
}

void setup() {
  Serial.begin(115200);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  logEvent("INFO", "boot", 0, 0, 0, "Device boot complete, WiFi connect started");
}

void loop() {
  ensureWiFiConnected();

  bool isConnected = WiFi.status() == WL_CONNECTED;
  if (isConnected && !wasWiFiConnected) {
    logEvent("INFO", "wifi-connected", 0, 0, 0, WiFi.localIP().toString());
  }

  if (!isConnected && wasWiFiConnected) {
    logEvent("WARN", "wifi-lost", 0, 0, 0, "Connection dropped, entering reconnect mode");
  }

  wasWiFiConnected = isConnected;

  unsigned long now = millis();
  if ((now - lastPostAtMs) >= POST_INTERVAL_MS) {
    lastPostAtMs = now;
    runPostCycle();
  }
}
