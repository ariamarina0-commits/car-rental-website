import { useLocation, useNavigate } from "react-router-dom";

import type { AvailabilitySearch } from "../../booking/models/AvailabilitySearch";
import type { VehicleOffer } from "../../booking/models/VehicleOffer";
import type { Extra } from "../../booking/models/Extra";
import type { DriverInfo } from "../../booking/models/DriverInfo";

import styles from "./DriverDetails.module.css";

type DriverDetailsState = {
  search: AvailabilitySearch;
  selectedOffer: VehicleOffer;
  selectedExtras: Extra[];
  grandTotal: number;
  driverInfo?: DriverInfo; // Optional, as it may not be set yet
};

function DriverDetails() {
  const location = useLocation();
  const navigate = useNavigate();

  const booking = location.state as DriverDetailsState | null;

  if (!booking?.search || !booking?.selectedOffer) {
    return (
      <main className="container">
        <h1>Driver details</h1>
        <p>No booking details were provided.</p>

        <button
          type="button"
          onClick={() => navigate("/booking")}
        >
          Back to search
        </button>
      </main>
    );
  }

  const {
    selectedOffer,
    selectedExtras,
    grandTotal,
  } = booking;

  const { vehicle, pricing } = selectedOffer;

  function getExtraPrice(extra: Extra): number {
    return extra.pricingType === "per-day"
      ? extra.price * pricing.rentalDays
      : extra.price;
  }

  return (
    <main className={`container ${styles.page}`}>
      <div className={styles.header}>
        <p className={styles.eyebrow}>Your booking</p>

        <h1>Driver details</h1>

        <p>
          Enter the main driver's information to continue
          your reservation.
        </p>
      </div>

      <div className={styles.layout}>
        <section className={styles.formCard}>
          <h2>Main driver information</h2>

          <p className={styles.formDescription}>
            Please enter your details exactly as they appear
            on your driving licence.
          </p>

          
            <form
                id="driver-form"
                onSubmit={(event) => {
                    event.preventDefault();

                    const formData = new FormData(event.currentTarget);

                    const driverInfo: DriverInfo = {
                        firstName: String(formData.get("firstName") ?? "").trim(),
                        lastName: String(formData.get("lastName") ?? "").trim(),
                        email: String(formData.get("email") ?? "").trim(),
                        phone: String(formData.get("phone") ?? "").trim(),
                    };

                    if (
                        !driverInfo.firstName ||
                        !driverInfo.lastName ||
                        !driverInfo.email ||
                        !driverInfo.phone
                    ) {
                        return;
                    }

                    navigate("/booking/review", {
                        state: {
                            ...booking,
                            driverInfo,
                        },
                    });
                }}  
            >

            <div className={styles.formGrid}>
              <div className={styles.field}>
                <label htmlFor="firstName">
                  First name
                </label>

                <input
                  id="firstName"
                  name="firstName"
                  type="text"
                  autoComplete="given-name"
                  placeholder="Enter your first name"
                  defaultValue={booking.driverInfo?.firstName ?? ""}
                  required
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="lastName">
                  Last name
                </label>

                <input
                  id="lastName"
                  name="lastName"
                  type="text"
                  autoComplete="family-name"
                  placeholder="Enter your last name"
                  defaultValue={booking.driverInfo?.lastName ?? ""}
                  required
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="email">
                  Email address
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="example@email.com"
                  defaultValue={booking.driverInfo?.email ?? ""}
                  required
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="phone">
                  Phone number
                </label>

                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+30 69..."
                  defaultValue={booking.driverInfo?.phone ?? ""}
                  required
                />
              </div>
            </div>
            
            <button
                type="submit"
                className={styles.backButton}
            >
                Continue to booking review
            </button>
          </form>
        </section>

        <aside className={styles.summary}>
          <h2>Booking summary</h2>

          <p className={styles.vehicleName}>
            {vehicle.name}
          </p>

          <div className={styles.priceRow}>
            <span>
              Car rental ({pricing.rentalDays}{" "}
              {pricing.rentalDays === 1 ? "day" : "days"})
            </span>

            <strong>€{pricing.totalPrice}</strong>
          </div>

          {selectedExtras.map((extra) => (
            <div
              key={extra.id}
              className={styles.priceRow}
            >
              <span>{extra.name}</span>

              <strong>
                €{getExtraPrice(extra)}
              </strong>
            </div>
          ))}

          <div className={styles.total}>
            <span>Total</span>

            <strong>€{grandTotal}</strong>
          </div>

          
        <button
            type="button"
            className={styles.backButton}
             
            onClick={() => {
              const form = document.getElementById("driver-form");

              if (!(form instanceof HTMLFormElement)) {
                return;
              }

              const formData = new FormData(form);

              const driverInfo: DriverInfo = {
                firstName: String(formData.get("firstName") ?? "").trim(),
                lastName: String(formData.get("lastName") ?? "").trim(),
                email: String(formData.get("email") ?? "").trim(),
                phone: String(formData.get("phone") ?? "").trim(),
             };

              navigate("/booking/details", {
                state: {
                  search: booking.search,
                  selectedOffer: booking.selectedOffer,
                  selectedExtraIds: booking.selectedExtras.map(
                    (extra) => extra.id
                  ),
                  driverInfo,
                },
              });
            }}
          >
            Back to rental details
        </button>

        </aside>
      </div>
    </main>
  );
}

export default DriverDetails;
