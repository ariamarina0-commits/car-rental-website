
# Caring Car Rentals

A responsive car rental website with a modular booking
system and a server-side integration layer designed
for the RentSyst API.

## Project Status

The website and demonstration booking flow are
implemented and tested.

Live reservations remain disabled pending RentSyst
account access, fleet configuration and API contract
verification.

## Technology Stack

### Frontend

- React
- TypeScript
- Vite
- React Router
- CSS Modules
- Lucide React

### Backend

- Node.js
- TypeScript
- Vercel Functions
- REST API
- OAuth 2.0 Client Credentials

### Testing and Quality

- Vitest
- ESLint
- TypeScript strict mode
- Unit and integration testing

## Implemented Features

- Responsive website
- Fleet presentation and vehicle details
- Category-based vehicle selection
- Rental date and location selection
- Availability search interface
- Booking details and additional equipment
- Driver information form
- Booking review and pricing summary
- Mock booking provider
- Hybrid booking provider
- Server-side API infrastructure
- Authentication and token caching
- API request handling
- Vehicle mapping and normalization
- Pagination handling
- Availability service
- HTTP request validation and error handling

## Getting Started

### Prerequisites

- Node.js compatible with the installed Vite version
- npm
- Git

### Installation

Clone the repository and install dependencies:

    npm ci

Create a local environment configuration:

    Copy-Item .env.example .env.local

Configure the environment variables as required.

Start the development server:

    npm run dev

## Environment Variables

| Variable | Description |
| --- | --- |
| RENTSYST_CLIENT_ID | Server-side RentSyst client ID |
| RENTSYST_CLIENT_SECRET | Server-side RentSyst secret |
| VITE_USE_MOCK_AVAILABILITY | Enables demonstration mode |

Never commit real credentials to version control.

Variables prefixed with VITE_ are exposed to the
frontend and must not contain secrets.

## Booking Modes

### Demonstration Mode

Set:

    VITE_USE_MOCK_AVAILABILITY=true

This enables the booking flow using synthetic
vehicle, location and pricing data.

No actual reservations or payments are processed.

Use demonstration mode for development, testing
and clearly identified preview deployments only.

### Production Mode

Set:

    VITE_USE_MOCK_AVAILABILITY=false

The public website remains available, but live
booking is disabled until the RentSyst integration
has been completed and verified.

## Project Structure

    api/
        Server-side HTTP endpoints

    server/
        RentSyst authentication
        API client
        Category mapping
        Vehicle mapping
        Pagination
        Availability service
        Fixtures and automated tests

    src/
        assets/
        booking/
            models/
            providers/
        components/
        data/
        pages/
        routes/
        types/

## Architecture

The booking system separates the frontend from
the external rental management provider.

    React Frontend
          |
    Booking Service
          |
    Hybrid Booking Provider
          |
          +-- Mock Booking Provider
          |
          +-- Server-side API
                    |
              Availability Service
                    |
              RentSyst API Client
                    |
              RentSyst API

The provider architecture allows the booking
interface to be developed and tested independently
of external API availability.

The live RentSyst availability service is not
currently connected to the production endpoint.

## Testing

Run automated tests:

    npm run test

Run tests in watch mode:

    npm run test:watch

Run server-side TypeScript validation:

    npx tsc --project tsconfig.server.json --noEmit

Run linting:

    npm run lint

Create a production build:

    npm run build

Preview the production build:

    npm run preview

## Deployment

The application is designed for deployment on Vercel.

- Framework: Vite
- Install command: npm ci
- Build command: npm run build
- Output directory: dist

Configure environment variables through the
Vercel project settings.

Keep demonstration mode disabled on the public
production deployment.

Environment variable changes affecting the
frontend require a new build and deployment.

## Pending RentSyst Integration

The following requirements remain outstanding:

- Active RentSyst API access
- Verification of the current API version
- Fleet configuration and vehicle groups
- Pickup and return location identifiers
- Live availability and pricing verification
- Live vehicle and extras retrieval
- Order creation and management
- Insurance and additional equipment integration
- Booking confirmation
- Payment processing and verification
- Live end-to-end integration testing

The current mapping and pagination implementation
is based on available documentation and synthetic
fixtures. Compatibility with the live API must
be verified before production activation.

## Known Limitations

- Demonstration data does not represent live inventory.
- Real reservations cannot currently be created.
- No payment transactions are processed.
- Live availability is intentionally disabled.
- Production API rate limiting and monitoring
  require further configuration.
- Business information, pricing and legal content
  require final client verification.

## Developer Handover

The next developer should first verify RentSyst
account access and the supported API contract.

The existing authentication, API client, mapper,
pagination and availability service can then be
reviewed and connected to the live endpoints.

All automated tests should pass before enabling
production booking functionality.

## License

Proprietary project.

Usage, redistribution and ownership are subject
to the applicable agreement between the parties.
