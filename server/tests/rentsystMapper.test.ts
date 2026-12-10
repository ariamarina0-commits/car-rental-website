
import { describe, expect, it } from "vitest";

import {
  mapRentSystVehicle,
  mapRentSystAvailability,
} from "../rentsystMapper";

import {
  rentSystAvailabilityFixture,
  rentSystEmptyAvailabilityFixture,
} from "../fixtures/rentsystAvailability.fixture";

const economyVehicle = rentSystAvailabilityFixture.vehicles[0];
const suvVehicle = rentSystAvailabilityFixture.vehicles[2];

// ========================================
// INDIVIDUAL VEHICLE MAPPING
// ========================================

describe("mapRentSystVehicle", () => {
  it("maps a valid RentSyst vehicle", () => {
    const offer = mapRentSystVehicle(economyVehicle);

    expect(offer).not.toBeNull();

    expect(offer?.vehicle).toMatchObject({
      id: "1001",
      name: "Toyota Aygo",
      category: "Economy",
      categoryKey: "economy",
      transmission: "manual",
      fuelType: "Petrol",
      seats: 4,
      doors: 5,
      luggage: 2,
    });

    expect(offer?.available).toBe(true);
  });

  it("maps rental pricing correctly", () => {
    const offer = mapRentSystVehicle(economyVehicle);

    expect(offer?.pricing).toEqual({
      rentalDays: 3,
      basePrice: 35,
      totalPrice: 95,
      currency: "EUR",
    });
  });

  it("preserves discounted total prices", () => {
    const offer = mapRentSystVehicle(economyVehicle);

    expect(offer?.pricing.totalPrice).toBe(95);
    expect(offer?.pricing.totalPrice).not.toBe(105);
  });

  it("normalizes manual transmission", () => {
    const offer = mapRentSystVehicle(economyVehicle);

    expect(offer?.vehicle.transmission).toBe("manual");
  });

  it("normalizes automatic transmission", () => {
    const offer = mapRentSystVehicle(suvVehicle);

    expect(offer?.vehicle.transmission).toBe("automatic");
  });

  it.each(["EUR", "€", "eur"])(
    "normalizes currency %s to EUR",
    (currency) => {
      const offer = mapRentSystVehicle({
        ...economyVehicle,
        currency,
      });

      expect(offer?.pricing.currency).toBe("EUR");
    }
  );

  it("rejects unsupported currencies", () => {
    expect(
      mapRentSystVehicle({
        ...economyVehicle,
        currency: "USD",
      })
    ).toBeNull();
  });

  it("rejects unknown categories", () => {
    expect(
      mapRentSystVehicle({
        ...economyVehicle,
        group: "Business cars",
      })
    ).toBeNull();
  });

  it("rejects unknown transmission types", () => {
    expect(
      mapRentSystVehicle({
        ...economyVehicle,
        transmission: "Unknown",
      })
    ).toBeNull();
  });

  it.each(["invalid", "-35.00", "", "NaN", "Infinity"])(
    "rejects invalid price %s",
    (price) => {
      expect(
        mapRentSystVehicle({
          ...economyVehicle,
          price,
        })
      ).toBeNull();
    }
  );

  it("rejects invalid total prices", () => {
    expect(
      mapRentSystVehicle({
        ...economyVehicle,
        total_price: "-95.00",
      })
    ).toBeNull();
  });

  it("rejects zero rental days", () => {
    expect(
      mapRentSystVehicle({
        ...economyVehicle,
        count_days: 0,
      })
    ).toBeNull();
  });

  it("rejects fractional rental days", () => {
    expect(
      mapRentSystVehicle({
        ...economyVehicle,
        count_days: 2.5,
      })
    ).toBeNull();
  });

  it("rejects invalid seat counts", () => {
    expect(
      mapRentSystVehicle({
        ...economyVehicle,
        number_seats: -1,
      })
    ).toBeNull();
  });

  it("rejects missing vehicle IDs", () => {
    expect(
      mapRentSystVehicle({
        ...economyVehicle,
        id: "",
      })
    ).toBeNull();
  });

  it("allows missing images", () => {
    const offer = mapRentSystVehicle(economyVehicle);

    expect(offer).not.toBeNull();
    expect(offer?.vehicle.image).toBeUndefined();
  });

  it("accepts HTTPS image URLs", () => {
    const image = "https://example.com/aygo.png";

    const offer = mapRentSystVehicle({
      ...economyVehicle,
      thumbnail: image,
    });

    expect(offer?.vehicle.image).toBe(image);
  });

  it("rejects insecure image URLs", () => {
    const offer = mapRentSystVehicle({
      ...economyVehicle,
      thumbnail: "http://example.com/aygo.png",
    });

    expect(offer).not.toBeNull();
    expect(offer?.vehicle.image).toBeUndefined();
  });

  it.each([null, undefined, "invalid", 123, [], {}])(
    "rejects malformed vehicle input: %j",
    (input) => {
      expect(mapRentSystVehicle(input)).toBeNull();
    }
  );
});

// ========================================
// AVAILABILITY MAPPING
// ========================================

describe("mapRentSystAvailability", () => {
  it("maps all available vehicles", () => {
    const offers = mapRentSystAvailability(
      rentSystAvailabilityFixture
    );

    expect(offers).toHaveLength(3);
  });

  it("filters Economy vehicles", () => {
    const offers = mapRentSystAvailability(
      rentSystAvailabilityFixture,
      "economy"
    );

    expect(offers).toHaveLength(1);
    expect(offers[0]?.vehicle.id).toBe("1001");
  });

  it("filters Compact vehicles", () => {
    const offers = mapRentSystAvailability(
      rentSystAvailabilityFixture,
      "compact"
    );

    expect(offers).toHaveLength(1);
    expect(offers[0]?.vehicle.id).toBe("1002");
  });

  it("filters SUV vehicles", () => {
    const offers = mapRentSystAvailability(
      rentSystAvailabilityFixture,
      "suv"
    );

    expect(offers).toHaveLength(1);
    expect(offers[0]?.vehicle.id).toBe("1003");
  });

  it("returns an empty array when no vehicles are available", () => {
    const offers = mapRentSystAvailability(
      rentSystEmptyAvailabilityFixture
    );

    expect(offers).toEqual([]);
  });

  it("returns an empty array when no category matches", () => {
    const offers = mapRentSystAvailability(
      {
        vehicles: [economyVehicle],
      },
      "suv"
    );

    expect(offers).toEqual([]);
  });

  it("throws when a vehicle cannot be mapped", () => {
    expect(() =>
      mapRentSystAvailability({
        vehicles: [
          economyVehicle,
          {
            ...suvVehicle,
            group: "Unknown category",
          },
        ],
      })
    ).toThrow("Unable to map RentSyst vehicle");
  });

  it.each([
    null,
    undefined,
    {},
    "invalid",
    { vehicles: null },
    { vehicles: "invalid" },
    { vehicles: {} },
  ])("rejects malformed availability response: %j", (input) => {
    expect(() =>
      mapRentSystAvailability(input)
    ).toThrow("Invalid RentSyst availability response");
  });
});
