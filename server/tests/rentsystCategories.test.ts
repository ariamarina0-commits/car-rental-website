
import { describe, expect, it } from "vitest";

import {
  mapRentSystGroup,
  getCategoryLabel,
  matchesRentSystCategory,
} from "../rentsystCategories";

describe("RentSyst category mapper", () => {
  describe("mapRentSystGroup", () => {
    it("maps Economy to economy", () => {
      expect(mapRentSystGroup("Economy")).toBe("economy");
    });

    it("maps Compact to compact", () => {
      expect(mapRentSystGroup("Compact")).toBe("compact");
    });

    it("maps SUV to suv", () => {
      expect(mapRentSystGroup("SUV")).toBe("suv");
    });

    it("handles uppercase group names", () => {
      expect(mapRentSystGroup("ECONOMY")).toBe("economy");
    });

    it("handles lowercase group names", () => {
      expect(mapRentSystGroup("compact")).toBe("compact");
    });

    it("removes surrounding whitespace", () => {
      expect(mapRentSystGroup("  Economy  ")).toBe("economy");
    });

    it("returns null for unknown groups", () => {
      expect(mapRentSystGroup("Business cars")).toBeNull();
    });

    it("returns null for an empty string", () => {
      expect(mapRentSystGroup("")).toBeNull();
    });

    it("returns null for whitespace-only strings", () => {
      expect(mapRentSystGroup("   ")).toBeNull();
    });

    it("returns null for null values", () => {
      expect(mapRentSystGroup(null)).toBeNull();
    });

    it("returns null for undefined values", () => {
      expect(mapRentSystGroup(undefined)).toBeNull();
    });

    it("returns null for numeric values", () => {
      expect(mapRentSystGroup(123)).toBeNull();
    });

    it("returns null for objects", () => {
      expect(
        mapRentSystGroup({ group: "Economy" })
      ).toBeNull();
    });
  });

  describe("getCategoryLabel", () => {
    it("returns the Economy label", () => {
      expect(getCategoryLabel("economy")).toBe("Economy");
    });

    it("returns the Compact label", () => {
      expect(getCategoryLabel("compact")).toBe("Compact");
    });

    it("returns the SUV label", () => {
      expect(getCategoryLabel("suv")).toBe("SUV");
    });
  });

  describe("matchesRentSystCategory", () => {
    it("returns true for a matching category", () => {
      expect(
        matchesRentSystCategory("Economy", "economy")
      ).toBe(true);
    });

    it("returns false for a different category", () => {
      expect(
        matchesRentSystCategory("Compact", "economy")
      ).toBe(false);
    });

    it("returns false for unknown groups", () => {
      expect(
        matchesRentSystCategory("Business cars", "suv")
      ).toBe(false);
    });

    it("handles normalized group names", () => {
      expect(
        matchesRentSystCategory("  SUV  ", "suv")
      ).toBe(true);
    });
  });
});
