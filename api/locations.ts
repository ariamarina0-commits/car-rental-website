
import { getRentSystToken } from "../server/rentsystAuth";

type RentSystLocation = {
  id: number;
  name: string;
  address?: string;
};

type RentSystSettings = {
  locations?: RentSystLocation[];
};

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "GET") {
      return Response.json(
        { error: "Method not allowed" },
        { status: 405 }
      );
    }

    try {
      // 1. Get a valid OAuth token
      const token = await getRentSystToken();

      // 2. Fetch company settings
      const response = await fetch(
        "https://api.rentsyst.com/v2/company/settings",
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          `RentSyst settings failed: ${response.status}`
        );
      }

      const settings =
        (await response.json()) as RentSystSettings;

      // 3. Map RentSyst locations to our model
      const locations = (settings.locations ?? []).map(
        (location) => ({
          id: String(location.id),
          name: location.name.trim(),
        })
      );

      return Response.json(locations);
    } catch (error) {
      console.error("RentSyst locations error:", error);

      return Response.json(
        { error: "Unable to load locations" },
        { status: 502 }
      );
    }
  },
};
