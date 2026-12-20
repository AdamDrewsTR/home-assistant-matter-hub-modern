import type express from "express";
import { describe, expect, it, vi } from "vitest";
import { supportProxyPrefix } from "./proxy-support.js";

function request(headers: Record<string, string>, baseUrl = "/", url = "/") {
  return {
    headers,
    baseUrl,
    originalUrl: "/",
    url,
    header(name: string) {
      return headers[name];
    },
  } as unknown as express.Request;
}

describe("proxy support", () => {
  it("prefers x-forwarded-prefix and does not double the ingress prefix", () => {
    const prefix = "/api/hassio_ingress/token";
    const req = request({
      "x-forwarded-prefix": prefix,
      "x-ingress-path": prefix,
    });
    const next = vi.fn();

    supportProxyPrefix(req, {} as express.Response, next);

    expect(next).toHaveBeenCalledOnce();
    expect(req.baseUrl).toBe(prefix);
  });

  it("supports a stripped standalone proxy prefix", () => {
    const req = request({ "x-forwarded-prefix": "/hamh" }, "/", "/api/health");
    const next = vi.fn();

    supportProxyPrefix(req, {} as express.Response, next);

    expect(next).toHaveBeenCalledOnce();
    expect(req.baseUrl).toBe("/hamh");
    expect(req.url).toBe("/api/health");
  });

  it("rejects unsafe proxy prefixes", () => {
    const req = request({ "x-forwarded-prefix": "https://evil.example" });
    const res = {
      status: vi.fn().mockReturnThis(),
      contentType: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis(),
    } as unknown as express.Response;
    const next = vi.fn();

    supportProxyPrefix(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
  });
});
