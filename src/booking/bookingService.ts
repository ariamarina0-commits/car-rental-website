
import { BookingService } from "./services/BookingService";
import { HybridBookingProvider } from "./providers/HybridBookingProvider";

const bookingProvider = new HybridBookingProvider();

export const bookingService = new BookingService(bookingProvider);
