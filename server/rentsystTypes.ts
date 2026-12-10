// RentSyst Reservation API v1
// Types based on documented example responses.

// ========================================
// AVAILABILITY
// ========================================

export interface RentSystVehicle {
  id: string;
  brand: string;
  mark: string;
  group: string;

  number_seats: number;
  number_doors: number;
  large_bags: number;
  small_bags: number;

  fuel: string;
  transmission: string;

  thumbnail?: string;

  refill?: string;
  mileage_limit?: string;

  price: string;
  min_price?: string;
  total_price: string;
  currency: string;
  count_days: number;
}

export interface RentSystPagination {
  total_count: number;
  per_page: number;
  page: number;
  count_pages: number;
  begin: number;
  end: number;
}

export interface RentSystAvailabilityResponse {
  vehicles: RentSystVehicle[];
  pagination: RentSystPagination;
}

// ========================================
// EXTRAS
// ========================================

export interface RentSystOption {
  id: number;
  title: string;
  icon: string;

  price_day: string;
  max_quantity: number | null;
  quantity: number;

  type: string;
  price: string;
}

// ========================================
// INSURANCE
// ========================================

export interface RentSystInsurance {
  id: number;
  title: string;
  value: string;
  price: string;
  icon: string;

  deposit: number;
  deposit_price: string;

  damage: number;
  damage_access: string;

  checked: boolean;
}

// ========================================
// TAXES
// ========================================

export interface RentSystTax {
  name: string;
  price: string;
  netPrice: number;
}

export interface RentSystTaxes {
  vehicle?: Record<string, RentSystTax>;

  return_delivery?: Record<
    string,
    RentSystTax
  >;

  return_delivery_from_other_location?: Record<
    string,
    RentSystTax
  >;

  taxesTotal: string;
}

// ========================================
// DELIVERY
// ========================================

export interface RentSystDeliveryTax {
  title: string;
  price: string;
}

export interface RentSystDeliveryCharge {
  title: string;
  price: string;
  type: string;

  tax?: Record<string, RentSystDeliveryTax>;
}

// ========================================
// BOOKING ORDER
// ========================================

export interface RentSystOrderResponse {
  order_id: number;
  vehicle_id: string | null;

  options: RentSystOption[];
  insurances: RentSystInsurance[];

  taxes: RentSystTaxes;
  delivery_data: RentSystDeliveryCharge[];

  total_price: string;
  status: string;
}

// ========================================
// ORDER CONFIRMATION
// ========================================

export interface RentSystConfirmationResponse {
  payment_link: string;
  payment_id: string;
  status: string;
}