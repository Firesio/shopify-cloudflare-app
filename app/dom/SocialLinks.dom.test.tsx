import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SOCIAL_LINKS, SocialLinks } from "~/routes/public/social-links";

describe("the footer's social links", () => {
  it("lists Firesio's four accounts, once, at their exact addresses", () => {
    expect(SOCIAL_LINKS.map((link) => link.url)).toEqual([
      "https://www.instagram.com/firesio.app",
      "https://www.facebook.com/firesio/",
      "https://www.tiktok.com/@firesio",
      "https://www.youtube.com/@firesio-app",
    ]);
  });

  it("draws each as a labelled link that opens a new tab without the opener, with a decorative icon", () => {
    const page = new DOMParser().parseFromString(renderToStaticMarkup(<SocialLinks />), "text/html");
    const links = [...page.querySelectorAll("a")];
    expect(links.map((link) => link.getAttribute("aria-label"))).toEqual(["Firesio on Instagram", "Firesio on Facebook", "Firesio on TikTok", "Firesio on YouTube"]);
    for (const link of links) {
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer me");
      const icon = link.querySelector("svg");
      expect(icon?.getAttribute("aria-hidden")).toBe("true");
      expect(icon?.getAttribute("focusable")).toBe("false");
      expect(icon?.querySelectorAll("path")).toHaveLength(1);
    }
  });

  it("writes no em or en dash", () => {
    expect(JSON.stringify(SOCIAL_LINKS)).not.toMatch(/[\u2013\u2014]/);
  });
});
