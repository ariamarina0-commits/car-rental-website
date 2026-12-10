import { useEffect, useState, type FormEvent } from "react";
import {
  CalendarDays,
  CarFront,
  Search,
  Info,
  Mail,
} from "lucide-react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import { bookingService } from "../../booking/bookingService";

import type { Location as RentalLocation } from "../../booking/models/Location";
import type { AvailabilitySearch } from "../../booking/models/AvailabilitySearch";
import type { CarCategoryKey } from "../../types/Car";

import heroImage from "./../../assets/images/hero-image.png";
import styles from "./Hero.module.css";

const isDemoMode =
  import.meta.env.VITE_USE_MOCK_AVAILABILITY === "true";

function isValidCategory(
  value: string | null
): value is CarCategoryKey {
  return (
    value === "economy" ||
    value === "compact" ||
    value === "suv"
  );
}

function Hero() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const categoryParam = searchParams.get("category");

  const categoryKey = isValidCategory(categoryParam)
    ? categoryParam
    : "";

  const [locations, setLocations] = useState<RentalLocation[]>([]);

  const [pickupLocationId, setPickupLocationId] = useState("");
  const [dropoffLocationId, setDropoffLocationId] = useState("");

  const [pickupDate, setPickupDate] = useState("");
  const [pickupTime, setPickupTime] = useState("10:00");

  const [dropoffDate, setDropoffDate] = useState("");
  const [dropoffTime, setDropoffTime] = useState("10:00");

  useEffect(() => {
    if (!isDemoMode) {
      return;
    }

    bookingService
      .getLocations()
      .then(setLocations)
      .catch((error) => {
        console.error("Failed to load locations:", error);
      });
  }, []);

  function handleCategoryChange(value: string) {
    const nextParams = new URLSearchParams(searchParams);

    if (isValidCategory(value)) {
      nextParams.set("category", value);
    } else {
      nextParams.delete("category");
    }

    setSearchParams(nextParams, {
      replace: true,
      preventScrollReset: true,
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isDemoMode) {
      return;
    }

    const search: AvailabilitySearch = {
      pickupLocationId,
      dropoffLocationId,
      pickupDateTime: `${pickupDate}T${pickupTime}`,
      dropoffDateTime: `${dropoffDate}T${dropoffTime}`,
      ...(categoryKey ? { categoryKey } : {}),
    };

    navigate("/booking", {
      state: {
        search,
      },
    });
  }

  return (
    <section
      className={styles.hero}
      style={{ backgroundImage: `url(${heroImage})` }}
    >
      <div className={styles.overlay} />

      <div className={`container ${styles.heroContent}`}>
        <div className={styles.copy}>
          <span className={styles.eyebrow}>
            Car rental in Crete
          </span>

          <h1>
            Explore Crete with
            <span> Freedom and comfort.</span>
          </h1>

          <p>
            Choose the car that fits your trip and discover
            the island at your own pace.
          </p>

          <div className={styles.actions}>
            <a
              href="#booking"
              className={`${styles.cta} ${styles.primaryCta}`}
            >
              <CalendarDays size={19} aria-hidden="true" />
              <span>
                {isDemoMode
                  ? "Explore booking demo"
                  : "Booking information"}
              </span>
            </a>

            <Link
              to="/fleet"
              className={`${styles.cta} ${styles.secondaryCta}`}
            >
              <CarFront size={19} aria-hidden="true" />
              <span>View our fleet</span>
            </Link>
          </div>
        </div>
      </div>

      <div
        id="booking"
        className={`container ${styles.bookingWrapper}`}
      >
        {isDemoMode ? (
          <form
            className={styles.bookingCard}
            onSubmit={handleSubmit}
          >
            <div
              className={styles.demoNotice}
              role="note"
            >
              <Info size={20} aria-hidden="true" />

              <div>
                <strong>Demonstration mode</strong>

                <p>
                  Vehicle availability, locations and prices
                  are illustrative. No real reservations or
                  payments are processed. Please use fictional
                  personal details.
                </p>
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor="pickup-location">
                Pick-up Location
              </label>

              <select
                id="pickup-location"
                value={pickupLocationId}
                onChange={(event) =>
                  setPickupLocationId(event.target.value)
                }
                required
              >
                <option value="" disabled>
                  Select a location
                </option>

                {locations.map((location) => (
                  <option
                    key={location.id}
                    value={location.id}
                  >
                    {location.name}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="dropoff-location">
                Drop-off Location
              </label>

              <select
                id="dropoff-location"
                value={dropoffLocationId}
                onChange={(event) =>
                  setDropoffLocationId(event.target.value)
                }
                required
              >
                <option value="" disabled>
                  Select a location
                </option>

                {locations.map((location) => (
                  <option
                    key={location.id}
                    value={location.id}
                  >
                    {location.name}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="pickup-date">
                Pick-up Date
              </label>

              <input
                type="date"
                id="pickup-date"
                value={pickupDate}
                onChange={(event) =>
                  setPickupDate(event.target.value)
                }
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="pickup-time">
                Pick-up Time
              </label>

              <input
                type="time"
                id="pickup-time"
                value={pickupTime}
                onChange={(event) =>
                  setPickupTime(event.target.value)
                }
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="dropoff-date">
                Drop-off Date
              </label>

              <input
                type="date"
                id="dropoff-date"
                value={dropoffDate}
                onChange={(event) =>
                  setDropoffDate(event.target.value)
                }
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="dropoff-time">
                Drop-off Time
              </label>

              <input
                type="time"
                id="dropoff-time"
                value={dropoffTime}
                onChange={(event) =>
                  setDropoffTime(event.target.value)
                }
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="vehicle-category">
                Vehicle Category
              </label>

              <select
                id="vehicle-category"
                value={categoryKey}
                onChange={(event) =>
                  handleCategoryChange(event.target.value)
                }
              >
                <option value="">All categories</option>
                <option value="economy">Economy</option>
                <option value="compact">Compact</option>
                <option value="suv">SUV</option>
              </select>
            </div>

            <button
              type="submit"
              className={styles.searchButton}
            >
              <Search size={19} aria-hidden="true" />
              <span>Search cars</span>
            </button>
          </form>
        ) : (
          <div className={styles.bookingCard}>
            <div className={styles.bookingUnavailable}>
              <div className={styles.bookingNoticeIcon}>
                <CalendarDays
                  size={28}
                  aria-hidden="true"
                />
              </div>

              <div className={styles.bookingNoticeCopy}>
                <h2>Online booking coming soon</h2>

                <p>
                  Our online reservation system is currently
                  being prepared. Please contact us directly
                  for rental enquiries and availability.
                </p>
              </div>

              <Link
                to="/contact"
                className={`${styles.searchButton} ${styles.contactBookingButton}`}
              >
                <Mail size={19} aria-hidden="true" />
                <span>Contact us</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default Hero;
