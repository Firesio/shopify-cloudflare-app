import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { setupTestDatabase } from "~/test/database";

setupTestDatabase();

/**
 * Insights' door, through the real Worker: `firesio.fetch` answers `POST /_firesio/insights` BEFORE React Router, so the app has no route, no route-config line and no
 * prop for it. The 405 and 401 below can only come from the door: the router has nothing at that address and would answer the page's 404.
 */
const DOOR = "https://example.test/_firesio/insights";
const encoder = new TextEncoder();

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

/** A Shopify session token as App Bridge's `shopify.idToken()` gives one: HS256, `aud` the app's client id (`SHOPIFY_API_KEY` of `vitest.config.ts`), 60 seconds to live. */
async function sessionToken(secret: string, shop: string): Promise<string> {
  const seconds = Math.floor(Date.now() / 1000);
  const claims = { iss: `https://${shop}/admin`, dest: `https://${shop}`, aud: "test-api-key", sub: "42", exp: seconds + 60, nbf: seconds - 5, iat: seconds, jti: "jti-1", sid: "sid-1" };
  const body = `${base64Url(encoder.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })))}.${base64Url(encoder.encode(JSON.stringify(claims)))}`;
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return `${body}.${base64Url(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(body))))}`;
}

const post = (headers: Record<string, string>, body: unknown = { events: [] }) =>
  exports.default.fetch(new Request(DOOR, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) }));

describe("POST /_firesio/insights, through the real Worker", () => {
  it("is the Worker's own door: a GET is a 405 that names POST, not the router's page 404", async () => {
    const response = await exports.default.fetch(new Request(DOOR));
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("POST");
  });

  it("refuses a batch with no session token, or one signed with another secret, with 401 (the collector stops)", async () => {
    expect((await post({})).status).toBe(401);
    expect((await post({ authorization: `Bearer ${await sessionToken("not-the-apps-secret", "door-shop.myshopify.com")}` })).status).toBe(401);
  });

  it("takes a batch with the app's session token as a bodyless 204 that carries the remote switch, whatever the batch held", async () => {
    const token = await sessionToken("test-api-secret", "door-shop.myshopify.com");
    const batch = { events: [{ id: "00000000-0000-4000-8000-000000000001", name: "$pageview", at: Date.now(), route: "/app" }] };
    const response = await post({ authorization: `Bearer ${token}` }, batch);
    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
    expect(JSON.parse(response.headers.get("x-insights-config") ?? "null")).toEqual({ enabled: true, sampleRate: 1, disabled: [] });
  });
});
