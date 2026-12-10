
import { useLocation, useNavigate } from "react-router-dom";

import { useEffect, useState } from "react";
import { bookingService } from "../../booking/bookingService";
import type { Location } from "../../booking/models/Location";

import type { AvailabilitySearch } from "../../booking/models/AvailabilitySearch";
import type { VehicleOffer } from "../../booking/models/VehicleOffer";
import type { Extra } from "../../booking/models/Extra";
import type { DriverInfo } from "../../booking/models/DriverInfo";

import styles from "./BookingReview.module.css";

type BookingReviewState = {
  search: AvailabilitySearch;
  selectedOffer: VehicleOffer;
  selectedExtras: Extra[];
  grandTotal: number;
  driverInfo: DriverInfo;
};

function BookingReview() {
  const location = useLocation();
  const navigate = useNavigate();
  const [locations, setLocations] = useState<Location[] | null>(null);

    useEffect(() => {
        let active = true;

        bookingService
            .getLocations()
            .then((data) => {
            if (active) {
                setLocations(data);
            }
        })
        .catch((error) => {
            console.error("Failed to load locations:", error);

            if (active) {
                setLocations([]);
            }
        });

        return () => {
            active = false;
        };
    }, []);


  const booking = location.state as BookingReviewState | null;

  if (
    !booking?.search ||
    !booking?.selectedOffer ||
    !booking?.driverInfo
  ) {
    return (
      <main className="container">
        <h1>Booking review</h1>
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
    search,
    selectedOffer,
    selectedExtras,
    grandTotal,
    driverInfo,
  } = booking;

  const { vehicle, pricing } = selectedOffer;

  function formatDate(value: string) {
    return new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  }

  function getExtraPrice(extra: Extra): number {
    return extra.pricingType === "per-day"
      ? extra.price * pricing.rentalDays
      : extra.price;
  }

  function formatPrice(amount: number) {
    return `€${amount.toFixed(2)}`;
  }

  function getLocationName(locationId: string): string{
    if(locations===null){
        return "Loading location...";
    }
    return(
        locations.find((location)=> location.id===locationId)?.name ??
        "Location unavailable"
    );
  }

  return (
    <main className={`container ${styles.page}`}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>
          Your booking
        </p>

        <h1>Review your booking</h1>

        <p>
          Please check your rental and driver details
          before continuing.
        </p>
      </header>

      <div className={styles.layout}>
        <div className={styles.mainContent}>
          {/* Rental details */}

          <section className={styles.card}>
            <h2>Rental details</h2>

            <div className={styles.detailsGrid}>
              <div className={styles.detail}>
                <span className={styles.label}>
                  Selected vehicle
                </span>

                <strong className={styles.value}>
                  {vehicle.name}
                </strong>
              </div>

              <div className={styles.detail}>
                <span className={styles.label}>
                  Rental duration
                </span>

                <strong className={styles.value}>
                  {pricing.rentalDays}{" "}
                  {pricing.rentalDays === 1
                    ? "day"
                    : "days"}
                </strong>
              </div>

              <div className={styles.detail}>
                <span className={styles.label}>
                  Pick-up date
                </span>

                <strong className={styles.value}>
                  {formatDate(search.pickupDateTime)}
                </strong>
              </div>

              <div className={styles.detail}>
                <span className={styles.label}>
                  Drop-off date
                </span>

                <strong className={styles.value}>
                  {formatDate(search.dropoffDateTime)}
                </strong>
              </div>
            
                <div className={styles.detail}>
                    <span className={styles.label}>
                        Pick-up location
                    </span>

                    <strong className={styles.value}>
                        {getLocationName(search.pickupLocationId)}
                    </strong>
                </div>

                <div className={styles.detail}>
                    <span className={styles.label}>
                        Drop-off location
                    </span>

                    <strong className={styles.value}>
                        {getLocationName(search.dropoffLocationId)}
                    </strong>
                </div>
            </div>
          </section>

          {/* Driver information */}

          <section className={styles.card}>
            <h2>Main driver</h2>

            <div className={styles.detailsGrid}>
              <div className={styles.detail}>
                <span className={styles.label}>
                  Full name
                </span>

                <strong className={styles.value}>
                  {driverInfo.firstName}{" "}
                  {driverInfo.lastName}
                </strong>
              </div>

              <div className={styles.detail}>
                <span className={styles.label}>
                  Email address
                </span>

                <strong className={styles.value}>
                  {driverInfo.email}
                </strong>
              </div>

              <div className={styles.detail}>
                <span className={styles.label}>
                  Phone number
                </span>

                <strong className={styles.value}>
                  {driverInfo.phone}
                </strong>
              </div>
            </div>
          </section>

          {/* Selected extras */}

          <section className={styles.card}>
            <h2>Selected extras</h2>

            {selectedExtras.length === 0 ? (
              <p className={styles.emptyText}>
                No extras selected.
              </p>
            ) : (
              <div className={styles.extrasList}>
                {selectedExtras.map((extra) => (
                  <div
                    key={extra.id}
                    className={styles.detail}
                  >
                    <span className={styles.value}>
                      {extra.name}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Price summary */}

        <aside className={styles.summary}>
          <h2>Price summary</h2>

          <div className={styles.priceRow}>
            <span>
              Car rental ({pricing.rentalDays}{" "}
              {pricing.rentalDays === 1
                ? "day"
                : "days"})
            </span>

            <strong>
              {formatPrice(pricing.totalPrice)}
            </strong>
          </div>

          {selectedExtras.map((extra) => (
            <div
              key={extra.id}
              className={styles.priceRow}
            >
              <span>{extra.name}</span>

              <strong>
                {formatPrice(getExtraPrice(extra))}
              </strong>
            </div>
          ))}

          <div className={styles.total}>
            <span>Estimated total</span>

            <strong>
              {formatPrice(grandTotal)}
            </strong>
          </div>

          <p className={styles.notice}>
            This is a demo booking preview.
            No reservation has been created.
          </p>

          <button
            type="button"
            className={styles.backButton}
            onClick={() => navigate("/booking/driver", {
                state: booking,
            })}
          >
            Back to driver details
          </button>
        </aside>
      </div>
    </main>
  );
}

export default BookingReview;
