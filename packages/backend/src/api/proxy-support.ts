import path from "node:path";
import type express from "express";

const forwardedPrefix = "x-forwarded-prefix";
const ingressPath = "x-ingress-path";

export const supportProxyPrefix: express.RequestHandler = (req, res, next) => {
  const forwarded = req.header(forwardedPrefix);
  const prefix = forwarded || req.header(ingressPath);
  if (!prefix) {
    return next();
  }
  if (!isPlainPath(prefix)) {
    res
      .status(400)
      .contentType("text/plain")
      .send(
        "X-Forwarded-Prefix or X-Ingress-Path must be a plain path like /hamh",
      );
    return;
  }

  const baseUrl = path.posix.join("/", prefix, req.baseUrl).replace(/\/$/, "");
  let url = req.url.replace(/^\/+/, "/");
  if (forwarded && baseUrl && url.startsWith(`${baseUrl}/`)) {
    url = url.slice(baseUrl.length);
  }
  req.baseUrl = baseUrl;
  req.originalUrl = `${baseUrl}${url}`;
  req.url = url;
  next();
};

function isPlainPath(prefix: string): boolean {
  if (!/^[\w.~%/-]+$/.test(prefix)) {
    return false;
  }
  try {
    decodeURI(prefix);
    return true;
  } catch {
    return false;
  }
}
