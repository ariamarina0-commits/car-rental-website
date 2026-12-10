
export type Transmission = "Manual" | "Automatic";

export type CarCategory = "Economy" | "Compact" | "SUV";

export type CarCategoryKey = "economy" | "compact" | "suv";

export type Car = {
  id: number;
  name: string;
  category: CarCategory;
  categoryKey: CarCategoryKey;
  transmission: Transmission;
  passengers: number;
  luggage: number;
  doors: number;
  airConditioning: boolean;
  image: string;
  pricePerDay: number;
};
