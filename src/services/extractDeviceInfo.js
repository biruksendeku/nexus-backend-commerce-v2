import DeviceDetector from "device-detector-js";
import { getClientIp } from "../lib/http.js";

const deviceDetector = new DeviceDetector();

/**
 * Extract device, browser and IP information from a Fetch API Request.
 */
const extractDeviceInfo = (request) => {
  const ip = getClientIp(request);
  const userAgent = request.headers.get("user-agent") || "";
  const device = deviceDetector.parse(userAgent);

  return {
    ip,
    browser: {
      name: device.client?.name || "Unknown",
      version: device.client?.version || "",
      major: (device.client?.version || "").split(".")[0],
    },
    os: {
      name: device.os?.name || "Unknown",
      version: device.os?.version || "",
      platform: device.os?.platform || "",
    },
    device: {
      type: device.device?.type || "desktop",
      brand: device.device?.brand,
      model: device.device?.model,
      isMobile: device.device?.type === "mobile",
      isTablet: device.device?.type === "tablet",
      isBot: Boolean(device.bot),
    },
    location: {
      city: null,
      country: null,
      timezone: null,
    },
    timestamp: new Date().toISOString(),
  };
};

export default extractDeviceInfo;
