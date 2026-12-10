
import type {
  CarCategory,
  CarCategoryKey,
} from "../../types/Car";

export interface RentalVehicle {
  id: string;

  name: string;
  category: CarCategory;
  categoryKey: CarCategoryKey;

  transmission: "manual" | "automatic";

  fuelType?: string;

  seats: number;
  doors?: number;
  luggage?: number;

  image?: string;
}
