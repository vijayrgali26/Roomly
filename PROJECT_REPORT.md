# Roomly 2.0 Project Report

## Introduction

Roomly helps students discover student-friendly PG and co-living accommodation
by searching real property records, comparing available details and saving
places they may want to consider.

## Implemented foundation

The existing HTML, CSS, JavaScript, PHP and MySQL application has been extended
instead of replaced. Property search now supports text across property name,
city, locality, landmark and address; rent range; accommodation and gender
filters; room options; AC and food availability; furnishing; amenities;
availability; sorting; and pagination. All result filters query MySQL through
prepared PHP statements.

The additive search migration adds property details, room-option metadata and
user role assignments without deleting existing property/gallery data.
Unprovided fields stay unknown. Verification labels appear only for a property
whose database status is `verified`.

## Existing features retained

- Responsive property listings and detail pages
- Property image galleries and amenities
- City/gender/budget filtering, expanded by the search API
- Shortlist and PHP password-hash authentication
- React-rendered property cards and Fetch-based updates

## Technology

HTML, CSS, JavaScript, React, PHP REST-style endpoints, PDO and MySQL/MariaDB.

## Remaining release stages

Booking and visits, reviews, cost calculator, role-protected student/owner/admin
dashboards, roommate matching and messaging, property verification workflows,
Leaflet/OpenStreetMap nearby places, and database-grounded assistant
recommendations remain future work. The InfinityFree package is prepared, but a
live hosting account/database and public project URL have not been configured.
