# Roomly Project Report

## Overview

Roomly is a responsive student accommodation platform for browsing PG and co-living
properties. It provides property search, filters, detail pages, shortlisting, and user
authentication.

## Approach

The frontend is built with HTML, CSS and JavaScript. PHP APIs connect the browser to
MySQL for property and user data. JavaScript Fetch requests provide AJAX-style updates
without reloading the page. React 18 renders the property-listing card feature as a
component. The browser stores a shortlist fallback, while authenticated PHP sessions
and the `interested_users` table provide server-side shortlist persistence.

## Database

The normalized schema includes users, properties, amenities, property_amenities,
property_gallery and interested_users. Foreign keys and junction-table primary keys
prevent duplicate or orphaned relationships.

## Features

- Responsive listing and detail layouts
- City, budget and gender filters
- Property galleries and amenity lists
- Sign-up and login through PHP sessions
- Add/remove shortlist actions through AJAX
- Loading and success/error feedback

## Run Instructions

1. Start Apache and MySQL.
2. Import `schema.sql`.
3. Place the project in the web server document root.
4. Update `api/db.php` for local database credentials.
5. Open the project URL.
