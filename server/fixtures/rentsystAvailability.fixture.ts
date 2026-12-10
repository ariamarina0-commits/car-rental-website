
import type {
  RentSystAvailabilityResponse,
} from "../rentsystTypes";

// Synthetic API response for offline testing.
// Not actual fleet or pricing data.

export const rentSystAvailabilityFixture:
  RentSystAvailabilityResponse = {
    vehicles: [
      {
        id: "1001",
        brand: "Toyota",
        mark: "Aygo",
        group: "Economy",

        number_seats: 4,
        number_doors: 5,
        large_bags: 2,
        small_bags: 1,

        fuel: "Petrol",
        transmission: "Manual Transmission (MT)",

        refill: "Full to Full",
        mileage_limit: "Unlimited",

        price: "35.00",
        total_price: "95.00",
        currency: "€",
        count_days: 3,
      },
      {
        id: "1002",
        brand: "Volkswagen",
        mark: "Polo",
        group: "Compact",

        number_seats: 5,
        number_doors: 5,
        large_bags: 2,
        small_bags: 2,

        fuel: "Petrol",
        transmission: "Manual Transmission (MT)",

        refill: "Full to Full",
        mileage_limit: "Unlimited",

        price: "45.00",
        total_price: "135.00",
        currency: "EUR",
        count_days: 3,
      },
      {
        id: "1003",
        brand: "Peugeot",
        mark: "2008",
        group: "SUV",

        number_seats: 5,
        number_doors: 5,
        large_bags: 3,
        small_bags: 2,

        fuel: "Petrol",
        transmission: "Automatic Transmission (AT)",

        refill: "Full to Full",
        mileage_limit: "Unlimited",

        price: "65.00",
        total_price: "195.00",
        currency: "€",
        count_days: 3,
      },
    ],

    pagination: {
      total_count: 3,
      per_page: 50,
      page: 1,
      count_pages: 1,
      begin: 1,
      end: 3,
    },
  };

// Valid response with no available vehicles.

export const rentSystEmptyAvailabilityFixture:
  RentSystAvailabilityResponse = {
    vehicles: [],

    pagination: {
      total_count: 0,
      per_page: 50,
      page: 1,
      count_pages: 0,
      begin: 0,
      end: 0,
    },
  };
