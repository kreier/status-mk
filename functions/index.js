const { onRequest } = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");

initializeApp();
const db = getFirestore();

const DEFAULT_VM_IP = "35.212.217.31";
const CACHE_TTL_MS = 60_000;
const UPSTREAM_TIMEOUT_MS = 15_000;
const FIRESTORE_PATHS = ["status/vm", "config/vm"];

let cachedVmIp = null;
let cacheExpiresAt = 0;

/**
 * Resolve the VM's current external IP from Firestore, caching for 60 seconds
 * and falling back to DEFAULT_VM_IP if not found or on error.
 */
async function resolveVmIp() {
  const now = Date.now();
  if (cachedVmIp && now < cacheExpiresAt) {
    return cachedVmIp;
  }

  let resolvedIp = DEFAULT_VM_IP;

  try {
    for (const docPath of FIRESTORE_PATHS) {
      const snap = await db.doc(docPath).get();
      if (!snap.exists) continue;

      const data = snap.data() || {};
      const candidate = data.ip || data.externalIp;
      if (typeof candidate === "string" && candidate.trim().length > 0) {
        resolvedIp = candidate.trim();
        break;
      }
    }
  } catch (err) {
    logger.warn("Failed to read VM IP from Firestore; using fallback", {
      error: err.message,
      fallback: DEFAULT_VM_IP,
    });
  }

  cachedVmIp = resolvedIp;
  cacheExpiresAt = now + CACHE_TTL_MS;
  return resolvedIp;
}

/**
 * Build forwarded headers for the upstream VM request.
 */
function buildForwardHeaders(req) {
  const headers = {};
  const forwardKeys = [
    "accept",
    "accept-language",
    "content-type",
    "user-agent",
  ];

  for (const key of forwardKeys) {
    const value = req.get(key);
    if (value) {
      headers[key] = value;
    }
  }

  const forwardedHost = req.get("x-forwarded-host") || req.get("host");
  if (forwardedHost) {
    headers["x-forwarded-host"] = forwardedHost;
  }

  return headers;
}

/**
 * Extract raw request body for methods that carry a payload.
 */
function getRequestBody(req) {
  if (req.method === "GET" || req.method === "HEAD") {
    return undefined;
  }
  if (Buffer.isBuffer(req.rawBody) && req.rawBody.length > 0) {
    return req.rawBody;
  }
  if (Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === "string") {
    return req.body;
  }
  if (req.body && typeof req.body === "object" && Object.keys(req.body).length > 0) {
    return JSON.stringify(req.body);
  }
  return undefined;
}

exports.vmProxy = onRequest({ region: "us-west1" }, async (req, res) => {
  const vmIp = await resolveVmIp();
  const upstreamOrigin = `https://${vmIp}.sslip.io`;
  const targetUrl = `${upstreamOrigin}${req.originalUrl}`;

  try {
    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers: buildForwardHeaders(req),
      body: getRequestBody(req),
      redirect: "manual",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });

    const contentType = upstream.headers.get("content-type");
    if (contentType) {
      res.set("Content-Type", contentType);
    }

    const cacheControl = upstream.headers.get("cache-control");
    if (cacheControl) {
      res.set("Cache-Control", cacheControl);
    }

    const location = upstream.headers.get("location");
    if (location) {
      res.set(
        "Location",
        location.startsWith(upstreamOrigin)
          ? location.slice(upstreamOrigin.length) || "/"
          : location
      );
    }

    const bodyBuffer = Buffer.from(await upstream.arrayBuffer());
    res.status(upstream.status).send(bodyBuffer);
  } catch (err) {
    logger.error("Upstream VM request failed", {
      targetUrl,
      method: req.method,
      error: err.message,
    });
    res.status(502).json({
      error: "Bad Gateway",
      message: "Upstream VM is unreachable or stopped.",
    });
  }
});
