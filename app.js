const app = document.querySelector("#app");
const toast = document.querySelector("#toast");
const loginModal = document.querySelector("#loginModal");

let properties = [];
let fallbackProperties = [];
let filters = {
  q: "",
  city: "",
  minPrice: "",
  maxPrice: "",
  gender: "",
  propertyType: "",
  sharing: "",
  ac: "",
  food: "",
  furnished: "",
  amenity: "",
  availability: "",
  sort: "recent",
  page: 1
};
let searchMeta = { total: 0, page: 1, perPage: 6, totalPages: 1, locations: [] };
let shortlist = new Set(JSON.parse(localStorage.getItem("roomly-shortlist") || "[]"));
let reactPropertyRoot = null;
let reactPropertyContainer = null;
let usingLocalFallback = false;

async function loadProperties() {
  if (properties.length) return properties;
  try {
    const result = await requestProperties();
    properties = result.items;
    searchMeta = result.meta;
  } catch (error) {
    const response = await fetch("data.json");
    if (!response.ok) throw error;
    const allProperties = await response.json();
    properties = allProperties;
    fallbackProperties = allProperties;
    usingLocalFallback = true;
    searchMeta = {
      total: allProperties.length,
      page: 1,
      perPage: 6,
      totalPages: Math.max(1, Math.ceil(allProperties.length / 6)),
      locations: [...new Set(allProperties.map(property => property.city))]
        .map(city => ({ city, property_count: allProperties.filter(property => property.city === city).length }))
    };
  }
  return properties;
}

async function requestProperties(pageOverride) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== "" && key !== "page") {
      const apiKey = {
        q: "q",
        city: "city",
        minPrice: "min_price",
        maxPrice: "max_price",
        gender: "gender",
        propertyType: "property_type",
        sharing: "sharing",
        ac: "ac",
        food: "food",
        furnished: "furnished",
        availability: "availability",
        sort: "sort"
      }[key];
      if (apiKey) params.set(apiKey, value);
    }
  });
  if (filters.amenity) params.set("amenities[]", filters.amenity);
  params.set("page", String(pageOverride || filters.page));
  params.set("per_page", "6");
  const response = await fetch(`api/properties.php?${params.toString()}`);
  if (!response.ok) throw new Error("Could not load matching properties.");
  const result = await response.json();
  if (!Array.isArray(result.items)) throw new Error("Property search returned an invalid response.");
  return {
    items: result.items.map(property => ({ ...property, id: Number(property.id) })),
    meta: {
      total: Number(result.total) || 0,
      page: Number(result.page) || 1,
      perPage: Number(result.per_page) || 6,
      totalPages: Number(result.total_pages) || 1,
      locations: Array.isArray(result.popular_locations) ? result.popular_locations : []
    }
  };
}

function formatPrice(price) {
  return new Intl.NumberFormat("en-IN").format(price);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2200);
}

function updateShortlistCount() {
  document.querySelector("#shortlistCount").textContent = shortlist.size;
}

function saveShortlist() {
  localStorage.setItem("roomly-shortlist", JSON.stringify([...shortlist]));
  updateShortlistCount();
}

async function syncServerShortlist() {
  try {
    const response = await fetch("api/interest.php");
    if (!response.ok) return;
    const result = await response.json();
    if (Array.isArray(result.properties)) {
      shortlist = new Set(result.properties.map(property => Number(property.id)));
      saveShortlist();
      renderCurrentRoute();
    }
  } catch (error) {
    showToast("Could not sync your saved homes. Check your connection.");
  }
}

function toggleShortlist(id) {
  const property = properties.find(item => Number(item.id) === Number(id));
  const wasSaved = shortlist.has(id);
  const propertyName = property?.name || "Property";
  if (shortlist.has(id)) {
    shortlist.delete(id);
    showToast(`${propertyName} removed from shortlist`);
  } else {
    shortlist.add(id);
    showToast(`${propertyName} saved on this device`);
  }
  saveShortlist();
  const user = JSON.parse(localStorage.getItem("roomly-user") || "null");
  if (user) {
    const requestUrl = wasSaved
      ? `api/interest.php?property_id=${encodeURIComponent(id)}`
      : "api/interest.php";
    fetch(requestUrl, {
      method: wasSaved ? "DELETE" : "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: wasSaved ? undefined : new URLSearchParams({ property_id: String(id) }).toString()
    })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Shortlist update failed");
      })
      .catch(error => showToast(error.message));
  } else {
    showToast("Saved on this device. Log in to sync your shortlist.");
  }
  renderCurrentRoute();
}

function renderReactProperties(items) {
  const rootElement = document.querySelector("#reactPropertyGrid");
  if (!rootElement) return;
  if (window.React && window.ReactDOM) {
    const e = React.createElement;
    const PropertyCard = ({ property }) => e("div", {
      dangerouslySetInnerHTML: { __html: cardTemplate(property) }
    });
    const tree = e("div", { className: "property-grid" },
      items.map(property => e(PropertyCard, { key: property.id, property }))
    );
    if (ReactDOM.createRoot) {
      if (reactPropertyContainer !== rootElement) {
        reactPropertyContainer = rootElement;
        reactPropertyRoot = ReactDOM.createRoot(rootElement);
      }
      reactPropertyRoot.render(tree);
    } else {
      ReactDOM.render(tree, rootElement);
    }
  } else {
    rootElement.className = "property-grid";
    rootElement.innerHTML = items.map(cardTemplate).join("");
  }
}

function cardTemplate(property) {
  const saved = shortlist.has(property.id);
  const escape = value => String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[character]));
  return `
    <article class="property-card">
      <div class="card-image-wrap">
        <img class="card-image" src="${escape(property.image)}" alt="${escape(property.name)} accommodation">
        ${property.verification_status === "verified" ? '<span class="verified-badge">Verified</span>' : ""}
        <span class="gender-tag">${escape(property.gender)}</span>
        <button class="heart-button ${saved ? "saved" : ""}" type="button" data-shortlist="${Number(property.id)}" aria-label="${saved ? "Remove" : "Add"} ${escape(property.name)} ${saved ? "from" : "to"} shortlist"></button>
      </div>
      <div class="card-body">
        <p class="card-location">${escape(property.area)}, ${escape(property.city)}</p>
        <div class="card-title-row">
          <h3>${escape(property.name)}</h3>
          <div class="rating">${property.rating ? `<span>★</span> ${escape(property.rating)}` : "Not rated yet"}</div>
        </div>
        <div class="card-meta"><strong>₹${formatPrice(property.starting_room_rent || property.price)}</strong><span>/ month</span></div>
        <a class="card-link" href="#/property/${Number(property.id)}">View property</a>
      </div>
    </article>`;
}

function filteredProperties() {
  const source = usingLocalFallback ? fallbackProperties : properties;
  return source.filter(property => {
    const matchesCity = !filters.city || property.city.toLowerCase().includes(filters.city.toLowerCase()) ||
      (property.area || "").toLowerCase().includes(filters.city.toLowerCase());
    const matchesQuery = !filters.q || `${property.name} ${property.city} ${property.area || ""}`.toLowerCase().includes(filters.q.toLowerCase());
    const matchesGender = !filters.gender || property.gender === filters.gender;
    const matchesMin = !filters.minPrice || Number(property.price) >= Number(filters.minPrice);
    const matchesMax = !filters.maxPrice || Number(property.price) <= Number(filters.maxPrice);
    const matchesType = !filters.propertyType || property.property_type === filters.propertyType;
    const matchesSharing = !filters.sharing || (property.room_options || []).some(room => room.sharing_type === filters.sharing);
    const matchesAC = filters.ac === "" || (filters.ac === "1"
      ? property.amenities?.includes("AC")
      : property.has_ac === false);
    const matchesFood = filters.food === "" || (filters.food === "1"
      ? property.amenities?.includes("Meals")
      : property.food_available === 0);
    const matchesFurnished = !filters.furnished || property.furnished_status === filters.furnished;
    const matchesAvailability = !filters.availability || property.availability_status === filters.availability;
    const matchesAmenity = !filters.amenity || property.amenities?.includes(filters.amenity);
    return matchesCity && matchesQuery && matchesGender && matchesMin && matchesMax &&
      matchesType && matchesSharing && matchesAC && matchesFood && matchesFurnished &&
      matchesAvailability && matchesAmenity;
  });
}

async function renderHome() {
  app.innerHTML = '<div class="loading" role="status">Finding homes…</div>';
  try {
    await loadProperties();
  } catch (error) {
    app.innerHTML = `<section class="container error-state"><h1>We couldn’t load homes</h1><p>${error.message}</p><button class="primary-button" id="retryProperties" type="button">Try again</button></section>`;
    document.querySelector("#retryProperties").addEventListener("click", renderHome);
    return;
  }
  const allFallbackItems = usingLocalFallback ? filteredProperties() : properties;
  const visible = usingLocalFallback
    ? allFallbackItems.slice((filters.page - 1) * 6, filters.page * 6)
    : properties;
  if (usingLocalFallback) {
    searchMeta.total = allFallbackItems.length;
    searchMeta.totalPages = Math.max(1, Math.ceil(allFallbackItems.length / 6));
  }
  const featured = [...visible].filter(property => property.rating)
    .sort((left, right) => Number(right.rating) - Number(left.rating)).slice(0, 3);
  const recent = [...visible].filter(property => property.created_at)
    .sort((left, right) => new Date(right.created_at) - new Date(left.created_at)).slice(0, 3);
  const locations = searchMeta.locations || [];
  app.innerHTML = `
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">Student-friendly homes</p>
        <h1>Find your space.<br><em>Feel at home.</em></h1>
        <p>Compare student homes, find the essentials that matter, and choose a place that fits your next chapter.</p>
        <div class="search-panel" role="search">
          <div class="search-field">
            <label for="locationSearch">City, locality, landmark or property</label>
            <input id="locationSearch" type="search" value="${escapeHTML(filters.q)}" list="cities" placeholder="Try Pune, Baner or a home name">
            <datalist id="cities">${locations.map(location => `<option value="${location.city}"></option>`).join("")}</datalist>
          </div>
          <div class="search-field">
            <label for="minRent">Min monthly rent</label>
            <input id="minRent" type="number" min="0" step="500" value="${filters.minPrice}" placeholder="₹0">
          </div>
          <div class="search-field">
            <label for="maxRent">Max monthly rent</label>
            <input id="maxRent" type="number" min="0" step="500" value="${filters.maxPrice}" placeholder="No limit">
          </div>
          <button class="search-button" id="applyFilters" type="button" aria-label="Search properties">⌕</button>
          <details class="advanced-filters">
            <summary>More filters</summary>
            <div class="advanced-filter-grid">
              <label>Accommodation<select id="typeFilter"><option value="">Any type</option>${option("pg", "PG")}${option("hostel", "Hostel")}${option("co_living", "Co-living")}</select></label>
              <label>Room sharing<select id="sharingFilter"><option value="">Any sharing</option>${option("single", "Single")}${option("double", "Double sharing")}${option("triple", "Triple sharing")}${option("dormitory", "Dormitory")}</select></label>
              <label>Gender accommodation<select id="genderFilter"><option value="">Everyone</option>${["Boys", "Girls", "Co-living"].map(value => option(value, value)).join("")}</select></label>
              <label>Air conditioning<select id="acFilter"><option value="">Any</option><option value="1">AC</option><option value="0">Non-AC</option></select></label>
              <label>Food<select id="foodFilter"><option value="">Any</option><option value="1">Food available</option><option value="0">No food</option></select></label>
              <label>Furnishing<select id="furnishedFilter"><option value="">Any</option>${option("furnished", "Furnished")}${option("unfurnished", "Unfurnished")}</select></label>
              <label>Availability<select id="availabilityFilter"><option value="">Any status</option>${option("available", "Available")}${option("full", "Full")}</select></label>
              <label>Amenity<select id="amenityFilter"><option value="">Any amenity</option>${["Wi-Fi", "Meals", "AC", "Laundry", "Power backup", "Housekeeping", "Gym", "Study lounge", "CCTV", "Common room"].map(value => option(value, value)).join("")}</select></label>
            </div>
          </details>
        </div>
      </div>
      <div class="hero-image" role="img" aria-label="Student accommodation"></div>
    </section>
    ${usingLocalFallback ? '<p class="container demo-notice" role="status">Showing demo listings because the live database is unavailable.</p>' : ""}
    <section class="section container">
      <div class="section-heading">
        <div><h2>Homes for every chapter</h2><p>Search real listings and compare the details that matter.</p></div>
        <span class="result-count">${searchMeta.total} ${searchMeta.total === 1 ? "property" : "properties"}</span>
      </div>
      <div class="filter-row" aria-label="Quick filters">
        <button class="chip ${!filters.gender ? "active" : ""}" type="button" data-gender="">All homes</button>
        <button class="chip ${filters.gender === "Boys" ? "active" : ""}" type="button" data-gender="Boys">For boys</button>
        <button class="chip ${filters.gender === "Girls" ? "active" : ""}" type="button" data-gender="Girls">For girls</button>
        <button class="chip ${filters.gender === "Co-living" ? "active" : ""}" type="button" data-gender="Co-living">Co-living</button>
        <label class="sort-control">Sort by
          <select id="sortFilter">${option("recent", "Recently added")}${option("price_asc", "Price: low to high")}${option("price_desc", "Price: high to low")}${option("rating", "Top rated")}</select>
        </label>
      </div>
      ${visible.length
        ? '<div id="reactPropertyGrid"></div>'
        : '<div class="empty-state"><h3>No matching homes yet</h3><p>Try widening your budget or removing some filters.</p><button class="secondary-button" id="clearFilters" type="button">Clear filters</button></div>'}
      ${visible.length ? paginationTemplate() : ""}
    </section>
    <section class="section soft-section">
      <div class="container">
        <div class="section-heading"><div><h2>Popular student locations</h2><p>Explore places with Roomly listings.</p></div></div>
        <div class="location-grid">${locations.map(location => `<button class="location-card" type="button" data-location="${escapeHTML(location.city)}"><strong>${escapeHTML(location.city)}</strong><span>${Number(location.property_count)} listed homes</span></button>`).join("")}</div>
      </div>
    </section>
    <section class="section container">
      <div class="section-heading"><div><h2>Top-rated homes</h2><p>Ratings are shown as provided with the current property listings.</p></div></div>
      ${featured.length ? `<div class="property-grid">${featured.map(cardTemplate).join("")}</div>` : '<div class="empty-state"><p>No listing ratings are available yet.</p></div>'}
    </section>
    <section class="section soft-section"><div class="container">
      <div class="section-heading"><div><h2>Recently added</h2><p>New listings will appear here when an owner publishes them.</p></div></div>
      ${recent.length ? `<div class="property-grid">${recent.map(cardTemplate).join("")}</div>` : '<div class="empty-state"><p>There are no dated new listings yet.</p></div>'}
    </div></section>
    <section class="section soft-section"><div class="container value-grid">
      <div><p class="eyebrow">Why Roomly</p><h2>Make a confident move.</h2><p>Compare rent, location and amenities in one place. Verification status is displayed only when a property has completed review.</p></div>
      <div class="value-card"><span>01</span><h3>Search your way</h3><p>Set a location, monthly budget and lifestyle filters.</p></div>
      <div class="value-card"><span>02</span><h3>Compare the details</h3><p>Review property features and shortlist the places you like.</p></div>
      <div class="value-card"><span>03</span><h3>Plan a visit</h3><p>Contact a property to arrange the next step before you decide.</p></div>
    </div></section>
    <section class="section container"><div class="section-heading"><div><h2>Student stories</h2><p>Only reviews from real stays will be shown here.</p></div></div><div class="empty-state"><p>Student testimonials will appear after the verified review workflow is available.</p></div></section>
    <section class="section container owner-cta"><div><p class="eyebrow">For property owners</p><h2>Welcome students to a place that feels like home.</h2><p>Owner tools and verification review are being added in the next Roomly release stage.</p></div><button class="secondary-button" id="ownerEnquiry" type="button">List a property</button></section>
    <footer class="site-footer"><div class="container"><a class="brand" href="#/">roomly</a><p>Find Your Space. Feel at Home.</p><span>Roomly — student accommodation discovery</span></div></footer>`;
  if (visible.length) renderReactProperties(visible);
  restoreFilterValues();

  document.querySelector("#applyFilters").addEventListener("click", () => applySearchFilters());
  document.querySelector("#locationSearch").addEventListener("input", debounce(() => applySearchFilters(), 300));
  document.querySelectorAll(".advanced-filter-grid select, #sortFilter").forEach(control => {
    control.addEventListener("change", () => applySearchFilters());
  });
  document.querySelectorAll("[data-gender]").forEach(button => {
    button.addEventListener("click", () => {
      filters.gender = button.dataset.gender;
      filters.page = 1;
      if (!usingLocalFallback) properties = [];
      renderHome();
    });
  });
  document.querySelectorAll("[data-location]").forEach(button => {
    button.addEventListener("click", () => {
      filters.q = button.dataset.location;
      filters.page = 1;
      if (!usingLocalFallback) properties = [];
      renderHome();
    });
  });
  document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => applySearchFilters(Number(button.dataset.page)));
  });
  document.querySelector("#ownerEnquiry").addEventListener("click", () => showToast("Owner registration will be available in the next release stage."));
  document.querySelector("#clearFilters")?.addEventListener("click", () => {
    filters = { q: "", city: "", minPrice: "", maxPrice: "", gender: "", propertyType: "", sharing: "", ac: "", food: "", furnished: "", amenity: "", availability: "", sort: "recent", page: 1 };
    properties = usingLocalFallback ? properties : [];
    renderHome();
  });
}

function option(value, label) {
  return `<option value="${escapeHTML(value)}" ${filters.propertyType === value || filters.sharing === value || filters.gender === value || filters.furnished === value || filters.availability === value || filters.sort === value ? "selected" : ""}>${escapeHTML(label)}</option>`;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[character]));
}

function formatPropertyType(value) {
  const labels = { pg: "PG", hostel: "Hostel", co_living: "Co-living" };
  return labels[value] || "Not specified";
}

function debounce(callback, delay) {
  let timeout;
  return (...args) => {
    window.clearTimeout(timeout);
    timeout = window.setTimeout(() => callback(...args), delay);
  };
}

function restoreFilterValues() {
  const values = {
    typeFilter: filters.propertyType,
    sharingFilter: filters.sharing,
    genderFilter: filters.gender,
    acFilter: filters.ac,
    foodFilter: filters.food,
    furnishedFilter: filters.furnished,
    availabilityFilter: filters.availability,
    amenityFilter: filters.amenity,
    sortFilter: filters.sort
  };
  Object.entries(values).forEach(([id, value]) => {
    const control = document.querySelector(`#${id}`);
    if (control) control.value = value;
  });
}

function paginationTemplate() {
  if (searchMeta.totalPages <= 1) return "";
  return `<nav class="pagination" aria-label="Property result pages">
    <button class="secondary-button" type="button" data-page="${Math.max(1, searchMeta.page - 1)}" ${searchMeta.page <= 1 ? "disabled" : ""}>Previous</button>
    <span>Page ${searchMeta.page} of ${searchMeta.totalPages}</span>
    <button class="secondary-button" type="button" data-page="${Math.min(searchMeta.totalPages, searchMeta.page + 1)}" ${searchMeta.page >= searchMeta.totalPages ? "disabled" : ""}>Next</button>
  </nav>`;
}

async function applySearchFilters(page) {
  filters.q = document.querySelector("#locationSearch")?.value.trim() || "";
  filters.minPrice = document.querySelector("#minRent")?.value || "";
  filters.maxPrice = document.querySelector("#maxRent")?.value || "";
  filters.propertyType = document.querySelector("#typeFilter")?.value || "";
  filters.sharing = document.querySelector("#sharingFilter")?.value || "";
  filters.gender = document.querySelector("#genderFilter")?.value || filters.gender;
  filters.ac = document.querySelector("#acFilter")?.value || "";
  filters.food = document.querySelector("#foodFilter")?.value || "";
  filters.furnished = document.querySelector("#furnishedFilter")?.value || "";
  filters.availability = document.querySelector("#availabilityFilter")?.value || "";
  filters.amenity = document.querySelector("#amenityFilter")?.value || "";
  filters.sort = document.querySelector("#sortFilter")?.value || "recent";
  filters.page = page || 1;
  app.innerHTML = '<div class="loading" role="status">Applying filters…</div>';
  try {
    if (usingLocalFallback) {
      const all = filteredProperties();
      const order = { price_asc: (a, b) => a.price - b.price, price_desc: (a, b) => b.price - a.price, rating: (a, b) => b.rating - a.rating, recent: (a, b) => b.id - a.id };
      all.sort(order[filters.sort] || order.recent);
      searchMeta = { ...searchMeta, total: all.length, totalPages: Math.max(1, Math.ceil(all.length / 6)), page: filters.page };
      properties = all.slice((filters.page - 1) * 6, filters.page * 6);
      renderHome();
      return;
    }
    const result = await requestProperties(filters.page);
    properties = result.items;
    searchMeta = result.meta;
  } catch (error) {
    app.innerHTML = `<section class="container error-state"><h2>Search couldn’t be completed</h2><p>${escapeHTML(error.message)}</p><button class="secondary-button" id="retrySearch" type="button">Try again</button></section>`;
    document.querySelector("#retrySearch").addEventListener("click", () => applySearchFilters(filters.page));
    return;
  }
  renderHome();
}

async function renderDetail(id) {
  app.innerHTML = '<div class="loading">Loading property…</div>';
  await loadProperties();
  let property = properties.find(item => item.id === Number(id));
  try {
    const response = await fetch(`api/property.php?id=${encodeURIComponent(id)}`);
    if (response.ok) property = await response.json();
  } catch (error) {}
  if (!property) {
    app.innerHTML = '<section class="container shortlist-empty"><div><h1>Property not found</h1><a class="card-link" href="#/">Back to explore</a></div></section>';
    return;
  }
  property.id = Number(property.id);
  const saved = shortlist.has(property.id);
  app.innerHTML = `
    <section class="detail container">
      <a class="back-link" href="#/">← Back to homes</a>
      <div class="detail-grid">
        <div>
          <div class="detail-gallery">
            ${(property.gallery || [property.image]).map((image, index) => `<img src="${escapeHTML(image)}" alt="${escapeHTML(property.name)} view ${index + 1}">`).join("")}
          </div>
          <div class="detail-main">
            <p class="eyebrow">${escapeHTML(property.gender)} accommodation</p>
            <h1>${escapeHTML(property.name)} ${property.verification_status === "verified" ? '<span class="verified-badge detail-verified">Verified</span>' : ""}</h1>
            <div class="detail-location">${escapeHTML(property.full_address || [property.area, property.city].filter(Boolean).join(", "))}${property.landmark ? ` · Near ${escapeHTML(property.landmark)}` : ""} · <span class="rating">${property.rating ? `<span>★</span> ${escapeHTML(property.rating)}` : "Not rated yet"}</span></div>
            <p class="availability-note">${property.availability_status === "available" ? "Availability confirmed" : property.availability_status === "full" ? "Currently full" : "Availability not yet confirmed"}</p>
            <div class="detail-facts">
              <span>Type: ${formatPropertyType(property.property_type)}</span>
              <span>Deposit: ${property.security_deposit === null || property.security_deposit === undefined ? "Not provided" : `₹${formatPrice(property.security_deposit)}`}</span>
              <span>Food: ${property.food_available === null || property.food_available === undefined ? "Not specified" : property.food_available ? "Available" : "Not available"}</span>
              <span>AC: ${property.ac_available === null || property.ac_available === undefined ? "Not specified" : property.ac_available ? "Available" : "Not available"}</span>
            </div>
            ${(property.room_options || []).length ? `<h2>Room options</h2><div class="amenities">${property.room_options.map(room => `<span class="amenity">${escapeHTML(room.sharing_type)} · ${room.monthly_rent ? `₹${formatPrice(room.monthly_rent)}/month` : "Price not provided"} · ${Number(room.available_beds)} beds</span>`).join("")}</div>` : ""}
            <div class="amenities">${(property.amenities || []).map(amenity => `<span class="amenity">✓ ${escapeHTML(amenity)}</span>`).join("")}</div>
            <h2>About this home</h2>
            <p class="detail-description">${escapeHTML(property.description)}</p>
          </div>
        </div>
        <aside class="booking-card">
          <div class="booking-price">₹${formatPrice(property.price)} <span>/ month</span></div>
          <p>Security deposit: ${property.security_deposit === null || property.security_deposit === undefined ? "Not provided" : `₹${formatPrice(property.security_deposit)}`}</p>
          <hr>
          <button class="primary-button full" id="contactButton" type="button">Request a visit</button>
          <button class="secondary-button ${saved ? "saved" : ""}" id="detailShortlist" type="button">${saved ? "♥ Saved to shortlist" : "♡ Add to shortlist"}</button>
        </aside>
      </div>
    </section>`;
  document.querySelector("#detailShortlist").addEventListener("click", () => toggleShortlist(property.id));
  document.querySelector("#contactButton").addEventListener("click", () => showToast("Visit scheduling will be available in the next Roomly release stage."));
}

async function renderShortlist() {
  app.innerHTML = '<div class="loading">Loading shortlist…</div>';
  let savedProperties = [];
  const savedUser = JSON.parse(localStorage.getItem("roomly-user") || "null");
  if (savedUser) {
    const response = await fetch("api/interest.php");
    if (!response.ok) throw new Error("Could not load your saved homes.");
    const result = await response.json();
    savedProperties = (result.properties || []).map(property => ({ ...property, id: Number(property.id) }));
  } else if (usingLocalFallback) {
    savedProperties = fallbackProperties.filter(property => shortlist.has(Number(property.id)));
  } else {
    const response = await fetch("api/properties.php?per_page=24");
    if (!response.ok) throw new Error("Could not load properties for your shortlist.");
    const result = await response.json();
    savedProperties = (result.items || []).filter(property => shortlist.has(Number(property.id)))
      .map(property => ({ ...property, id: Number(property.id) }));
  }
  if (!savedProperties.length) {
    app.innerHTML = `
      <section class="container shortlist-empty">
        <div>
          <div class="brand-mark small" style="margin:auto"></div>
          <h1>Your shortlist is empty</h1>
          <p>Save homes you like and they’ll appear here.</p>
          <a class="primary-button" style="display:inline-grid;place-items:center;padding:0 20px;text-decoration:none;margin-top:10px" href="#/">Explore homes</a>
        </div>
      </section>`;
    return;
  }
  app.innerHTML = `
    <section class="section container">
      <div class="section-heading">
        <div><h2>Your shortlist</h2><p>${savedProperties.length} saved ${savedProperties.length === 1 ? "home" : "homes"}</p></div>
      </div>
      <div class="property-grid">${savedProperties.map(cardTemplate).join("")}</div>
    </section>`;
}

async function renderCurrentRoute() {
  const hash = window.location.hash || "#/";
  const detailMatch = hash.match(/^#\/property\/(\d+)$/);
  try {
    if (detailMatch) await renderDetail(detailMatch[1]);
    else if (hash === "#/shortlist") await renderShortlist();
    else await renderHome();
  } catch (error) {
    app.innerHTML = `<section class="container error-state"><h1>We couldn’t load this page</h1><p>${escapeHTML(error.message)}</p><a class="card-link" href="#/">Back to explore</a></section>`;
  }
  document.querySelectorAll("[data-shortlist]").forEach(button => {
    button.addEventListener("click", event => {
      event.preventDefault();
      toggleShortlist(Number(button.dataset.shortlist));
    });
  });
  document.querySelectorAll(".nav-links a").forEach(link => link.classList.remove("active"));
  const activeLink = hash === "#/shortlist"
    ? document.querySelector('.nav-links a[href="#/shortlist"]')
    : document.querySelector('.nav-links a[href="#/"]');
  activeLink?.classList.add("active");
}

document.querySelector("#loginButton").addEventListener("click", () => {
  loginModal.hidden = false;
  document.querySelector("#authEmail").focus();
});
document.querySelector("#modalClose").addEventListener("click", () => { loginModal.hidden = true; });
loginModal.addEventListener("click", event => {
  if (event.target === loginModal) loginModal.hidden = true;
});
document.querySelector("#authForm").addEventListener("submit", event => {
  event.preventDefault();
  const name = document.querySelector("#authName").value.trim();
  const email = document.querySelector("#authEmail").value.trim();
  const password = document.querySelector("#authPassword").value;
  if (!email || password.length < 6) return;
  fetch("api/auth.php", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      action: name ? "signup" : "login",
      name,
      email,
      password
    }).toString()
  })
    .then(async response => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Authentication failed");
      localStorage.setItem("roomly-user", JSON.stringify(result.user));
      document.querySelector("#loginButton").textContent = `Hi, ${result.user.name.split(" ")[0]}`;
      loginModal.hidden = true;
      showToast(name ? "Account created" : "You’re logged in");
      syncServerShortlist();
    })
    .catch(error => showToast(error.message));
});

document.querySelector("#menuButton").addEventListener("click", event => {
  const open = document.querySelector("#navLinks").classList.toggle("open");
  event.currentTarget.setAttribute("aria-expanded", String(open));
});

window.addEventListener("hashchange", renderCurrentRoute);
updateShortlistCount();

const savedUser = JSON.parse(localStorage.getItem("roomly-user") || "null");
if (savedUser) document.querySelector("#loginButton").textContent = savedUser.name ? `Hi, ${savedUser.name.split(" ")[0]}` : "My account";
syncServerShortlist();
renderCurrentRoute();
