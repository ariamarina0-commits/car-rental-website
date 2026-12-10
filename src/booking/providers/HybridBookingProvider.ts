
import type { BookingProvider } from "./BookingProvider";
import { MockBookingProvider } from "./mock/MockBookingProvider";

import type { Location } from "../models/Location";
import type { RentalVehicle } from "../models/RentalVehicle";
import type { AvailabilitySearch } from "../models/AvailabilitySearch";
import type { VehicleOffer } from "../models/VehicleOffer";
import type { Extra } from "../models/Extra";

type AvailabilityResponse = {
  offers: VehicleOffer[];
};

export class HybridBookingProvider implements BookingProvider {
  private readonly mockProvider =
    new MockBookingProvider();

  private get useMockAvailability(): boolean {
    return (
      import.meta.env.VITE_USE_MOCK_AVAILABILITY === "true"
    );
  }

  async getLocations(): Promise<Location[]> {
    if (this.useMockAvailability) {
      return this.mockProvider.getLocations();
    }

    throw new Error(
      "Live booking is temporarily unavailable."
    );
  }

  async getVehicle(
    id: string
  ): Promise<RentalVehicle | null> {
    if (this.useMockAvailability) {
      return this.mockProvider.getVehicle(id);
    }

    throw new Error(
      "Live vehicle details are not configured."
    );
  }

  async searchAvailability(
    search: AvailabilitySearch
  ): Promise<VehicleOffer[]> {
    if (this.useMockAvailability) {
      return this.mockProvider.searchAvailability(search);
    }

    const response = await fetch("/api/availability", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(search),
    });

    if (response.status === 503) {
      throw new Error(
        "Online booking is temporarily unavailable."
      );
    }

    if (!response.ok) {
      throw new Error(
        "Failed to search available cars."
      );
    }

    const data: unknown = await response.json();

    if (
      typeof data !== "object" ||
      data === null ||
      !("offers" in data) ||
      !Array.isArray(data.offers)
    ) {
      throw new Error(
        "Invalid availability response."
      );
    }

    return (data as AvailabilityResponse).offers;
  }

  async getExtras(): Promise<Extra[]> {
    if (this.useMockAvailability) {
      return this.mockProvider.getExtras();
    }

    throw new Error(
      "Live booking extras are not configured."
    );
  }
}
