
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { bookingService } from "../../booking/bookingService";
import type { AvailabilitySearch } from "../../booking/models/AvailabilitySearch";
import type { VehicleOffer } from "../../booking/models/VehicleOffer";

import BookingCarCard from "./BookingCarCard/BookingCarCard";
import styles from "./Booking.module.css";

function Booking() {
  const location = useLocation();
  const navigate = useNavigate();

  const search = location.state?.search as
    | AvailabilitySearch
    | undefined;

  const [offers, setOffers] = useState<VehicleOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function handleSelectCar(offer: VehicleOffer) {
    navigate("/booking/details", {
      state: {
        search,
        selectedOffer: offer,
      },
    });
  }

  useEffect(() => {
    if (!search) {
      return;
    }

    let active = true;

    bookingService
      .searchAvailability(search)
      .then((results) => {
        if (active) {
          setOffers(results);
        }
      })
      .catch((error) => {
        if (!active) return;

        console.error(error);

        setError(
          error instanceof Error
            ? error.message
            : "Something went wrong while searching for cars."
        );
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [search]);

  if (!search) {
    return (
      <section className="container">
        <h1>Booking</h1>

        <p>No booking search was provided.</p>

        <button
          type="button"
          onClick={() => navigate("/")}
        >
          Back to search
        </button>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="container">
        <h1>Searching available cars...</h1>
      </section>
    );
  }

  if (error) {
    return (
      <section className="container">
        <h1>Booking</h1>

        <p>{error}</p>

        <button
          type="button"
          onClick={() => navigate("/")}
        >
          Back to search
        </button>
      </section>
    );
  }

  return (
    <section className={`container ${styles.page}`}>
      <div className={styles.header}>
        <h1>Available cars</h1>

        <p className={styles.searchSummary}>
          {search.pickupDateTime} →{" "}
          {search.dropoffDateTime}
        </p>
      </div>

      <div className={styles.results}>
        {offers.length === 0 ? (
          <div>
            <h2>No available cars found</h2>

            <p>
              We couldn't find any available cars for
              your selected dates. Please try a
              different search.
            </p>

            <button
              type="button"
              onClick={() => navigate("/")}
            >
              Change search
            </button>
          </div>
        ) : (
          offers.map((offer) => (
            <BookingCarCard
              key={offer.vehicle.id}
              offer={offer}
              onSelect={handleSelectCar}
            />
          ))
        )}
      </div>
    </section>
  );
}

export default Booking;
