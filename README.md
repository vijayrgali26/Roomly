# Roomly 2.0 - Find Your Space. Feel at Home.

Roomly is a student accommodation discovery platform. Its first upgrade stage
adds database-backed search, expanded property metadata, pagination and a more
complete responsive landing page while retaining the existing property records.

## Current features

- Search by property name, city, locality, landmark and address
- Filter monthly rent, gender accommodation, property type and room sharing
- Filter AC, food, furnishing, available/full status and amenities
- Sort by rent, rating or dated listings; paginate results
- Open property details, galleries, facilities and explicit unknown-information states
- See popular locations derived from actual property records
- Save shortlist items locally or to MySQL for authenticated users via their PHP session
- Responsive landing page with top-rated homes, owner CTA and honest empty states
- PHP sessions use HttpOnly and SameSite=Lax cookies; passwords use password_hash()
- Prepared statements and validated search parameters

Property fields without source data remain unspecified. The system does not mark
properties verified or available, or invent deposits, room options, reviews or
testimonials.

## Local XAMPP setup

1. Start Apache and MariaDB.
2. Import `schema.sql` for a fresh database.
3. For an existing Roomly database, run migrations in order:
   `database/migrations/001_roomly_search.sql`, then
   `database/migrations/002_roomly_search_flags.sql`.
4. Configure `api/config.php` with the local database connection.
5. Place the project under XAMPP `htdocs` and open
   `http://localhost/Internshala_Project/`.

The development MariaDB instance used during implementation runs on port `3307`.
Never commit database credentials; `api/config.php` is ignored by Git.

## Search API

`GET api/properties.php` supports `q`, `city`, `gender`, `property_type`,
`sharing`, `min_price`, `max_price`, `ac`, `food`, `furnished`, `availability`,
`amenities[]`, `sort`, `page` and `per_page`.

Property types and room options are searchable when those details have been
entered for a property. Existing records keep unknown data as unknown until an
owner supplies it.

## Next implementation stages

Booking and visit management; reviews; expense calculator; student, owner and
admin dashboards with role-based access; roommate matching and messaging;
property verification; map-based nearby places; and database-grounded Roomly
Assistant recommendations. These workflows are not complete yet.

## InfinityFree deployment

1. Create a MySQL database in the InfinityFree control panel.
2. Import `schema.sql` in phpMyAdmin.
3. Copy `api/config.example.php` to `api/config.php` and enter the hosting
   database details.
4. Upload the project files to `htdocs`.
5. Open the assigned subdomain. A live hosting URL still needs to be configured.
