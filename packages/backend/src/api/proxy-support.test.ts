import type express from "express";
import { describe, expect, it, vi } from "vitest";
import { supportIngress, supportProxyLocation } from "./proxy-support.js";

function request(headers: Record<string, string>, baseUrl = "/") {
  return {
    headers,
    baseUrl,
    originalUrl: "/",
    url: "/",
    header(name: string) {
      return headers[name];
    },
  } as unknown as express.Request;
}

describe("proxy support", () => {
  it("does not apply x-forwarded-prefix twice after Home Assistant ingress", () => {
    const ingress = "/api/hassio_ingress/token";
    const req = request({
      "x-ingress-path": ingress,
      "x-forwarded-prefix": ingress,
    });
    const next = vi.fn();

    supportIngress(req, {} as express.Response, next);
    expect(next).toHaveBeenCalledOnce();
    expect(req.baseUrl).toBe(`${ingress}/`);

    const proxyNext = vi.fn();
    supportProxyLocation(req, {} as express.Response, proxyNext);

    expect(proxyNext).toHaveBeenCalledOnce();
    expect(req.baseUrl).toBe(`${ingress}/`);
  });

  it("supports x-forwarded-prefix for a standalone reverse proxy", () => {
    const req = request({ "x-forwarded-prefix": "/hamh" }, "/");
    const next = vi.fn();
    const res = {
      status: vi.fn().mockReturnThis(),
      contentType: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis(),
    } as unknown as express.Response;
    req.url = "/hamh/api/health";

    supportProxyLocation(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(req.baseUrl).toBe("/hamh");
    expect(req.url).toBe("/api/health");
  });
});
