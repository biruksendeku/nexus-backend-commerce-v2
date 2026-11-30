/**
 * Resolve an approximate location from an IP address using ipapi.co.
 * Failures are non-critical: callers get "Unknown" values instead of an
 * exception so password/account flows keep working.
 */
const getLocationFromIP = async (ip) => {
  try {
    if (!ip || ip === "::1" || ip === "127.0.0.1" || ip === "::ffff:127.0.0.1") {
      return {
        city: "Local",
        country: "Local",
        timezone: "Local",
      };
    }

    const response = await fetch(`https://ipapi.co/${ip}/json/`, {
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) throw new Error(`ipapi responded with ${response.status}`);

    const data = await response.json();

    return {
      city: data.city,
      country: data.country_name,
      timezone: data.timezone,
      latitude: data.latitude,
      longitude: data.longitude,
    };
  } catch (error) {
    console.error("Geolocation error:", error.message);

    return {
      city: "Unknown",
      country: "Unknown",
      timezone: "Unknown",
    };
  }
};

export default getLocationFromIP;
