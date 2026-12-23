# Roomly — Student Accommodation Website

A responsive full-stack project for discovering, filtering and shortlisting student PG and co-living properties.

## Run locally

For the frontend-only fallback:

```powershell
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Included

- Responsive property listing and property detail views
- City, budget and gender filters
- Dynamic shortlist stored in browser storage
- Login account simulation
- AJAX-style loading and instant UI updates
- Database-backed PHP API
- PHP session authentication
- React property-card component
- MySQL schema in `schema.sql`
- PHP API starter in `api/`

## Database setup

Import `schema.sql` in phpMyAdmin or MySQL:

```sql
mysql -u root -p < schema.sql
```

For the PHP and MySQL version, place the project in the XAMPP `htdocs` directory,
start Apache and MySQL, import `schema.sql`, then open:

```text
http://localhost/Internshala_Project/
```

The XAMPP MariaDB setup used here runs on port `3307`. Update `api/db.php`
if MySQL uses different host, port or credentials.

## InfinityFree deployment

1. Create a MySQL database in the InfinityFree control panel.
2. Import `schema.sql` in phpMyAdmin.
3. Copy `api/config.example.php` to `api/config.php`.
4. Enter the hosting database host, port, database name, username and password.
5. Upload the project files to `htdocs`.
6. Open `https://YOUR-SUBDOMAIN.infinityfreeapp.com/`.
