const app = document.querySelector("#app");
const toast = document.querySelector("#toast");
const loginModal = document.querySelector("#loginModal");

let properties = [];
let filters = { city: "", budget: "", gender: "" };
let shortlist = new Set(JSON.parse(localStorage.getItem("roomly-shortlist") || "[]"));
let reactPropertyRoot = null;
let reactPropertyContainer = null;

async function loadProperties() {
  if (properties.length) return properties;
  try {
    const response = await fetch("api/properties.php");
    if (!response.ok) throw new Error("Database API unavailable");
    properties = await response.json();
  } catch (error) {
    const response = await fetch("data.json");
    if (!response.ok) throw error;
    properties = await response.json();
  }
  return properties;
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
  } catch (error) {}
}

function toggleShortlist(id) {
  const property = properties.find(item => item.id === id);
  const wasSaved = shortlist.has(id);
  if (shortlist.has(id)) {
    shortlist.delete(id);
    showToast(`${property.name} removed from shortlist`);
  } else {
    shortlist.add(id);
    showToast(`${property.name} saved to shortlist`);
  }
  saveShortlist();
  fetch("api/interest.php", {
    method: wasSaved ? "DELETE" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ property_id: id })
  }).catch(() => {});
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
  return `
    <article class="property-card">
      <div class="card-image-wrap">
        <img class="card-image" src="${property.image}" alt="${property.name} accommodation">
        <span class="gender-tag">${property.gender}</span>
        <button class="heart-button ${saved ? "saved" : ""}" type="button" data-shortlist="${property.id}" aria-label="${saved ? "Remove" : "Add"} ${property.name} ${saved ? "from" : "to"} shortlist"></button>
      </div>
      <div class="card-body">
        <p class="card-location">${property.area}, ${property.city}</p>
        <div class="card-title-row">
          <h3>${property.name}</h3>
          <div class="rating"><span>★</span> ${property.rating}</div>
        </div>
        <div class="card-meta"><strong>₹${formatPrice(property.price)}</strong><span>/ month</span></div>
        <a class="card-link" href="#/property/${property.id}">View property</a>
      </div>
    </article>`;
}

function filteredProperties() {
  return properties.filter(property => {
    const matchesCity = !filters.city || property.city === filters.city;
    const matchesGender = !filters.gender || property.gender === filters.gender;
    const matchesBudget = !filters.budget ||
      (filters.budget === "low" && property.price < 9000) ||
      (filters.budget === "mid" && property.price >= 9000 && property.price < 12000) ||
      (filters.budget === "high" && property.price >= 12000);
    return matchesCity && matchesGender && matchesBudget;
  });
}

async function renderHome() {
  app.innerHTML = '<div class="loading">Loading homes…</div>';
  await loadProperties();
  const cities = [...new Set(properties.map(property => property.city))];
  const visible = filteredProperties();
  app.innerHTML = `
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">Student-friendly homes</p>
        <h1>Find a place that feels like <em>home.</em></h1>
        <p>Verified PGs and co-living spaces near the places that matter to you.</p>
        <div class="search-panel" role="search">
          <div class="search-field">
            <label for="citySearch">Location</label>
            <input id="citySearch" type="search" value="${filters.city}" list="cities" placeholder="Search city">
            <datalist id="cities">${cities.map(city => `<option value="${city}"></option>`).join("")}</datalist>
          </div>
          <div class="search-field">
            <label for="budgetFilter">Budget</label>
            <select id="budgetFilter">
              <option value="">Any budget</option>
              <option value="low" ${filters.budget === "low" ? "selected" : ""}>Below ₹9,000</option>
              <option value="mid" ${filters.budget === "mid" ? "selected" : ""}>₹9,000 – ₹12,000</option>
              <option value="high" ${filters.budget === "high" ? "selected" : ""}>Above ₹12,000</option>
            </select>
          </div>
          <div class="search-field">
            <label for="genderFilter">Looking for</label>
            <select id="genderFilter">
              <option value="">Everyone</option>
              ${["Boys", "Girls", "Co-living"].map(gender => `<option value="${gender}" ${filters.gender === gender ? "selected" : ""}>${gender}</option>`).join("")}
            </select>
          </div>
          <button class="search-button" id="applyFilters" type="button" aria-label="Search properties">⌕</button>
        </div>
      </div>
      <div class="hero-image" role="img" aria-label="Students enjoying a shared accommodation"></div>
    </section>
    <section class="section container">
      <div class="section-heading">
        <div>
          <h2>Homes for every chapter</h2>
          <p>Handpicked spaces with the essentials covered.</p>
        </div>
        <span class="result-count">${visible.length} ${visible.length === 1 ? "property" : "properties"}</span>
      </div>
      <div class="filter-row" aria-label="Quick filters">
        <button class="chip ${!filters.gender ? "active" : ""}" type="button" data-gender="">All homes</button>
        <button class="chip ${filters.gender === "Boys" ? "active" : ""}" type="button" data-gender="Boys">For boys</button>
        <button class="chip ${filters.gender === "Girls" ? "active" : ""}" type="button" data-gender="Girls">For girls</button>
        <button class="chip ${filters.gender === "Co-living" ? "active" : ""}" type="button" data-gender="Co-living">Co-living</button>
      </div>
      <div id="reactPropertyGrid">${visible.length ? '<div class="loading" role="status">Applying filters…</div>' : `<p>No homes match these filters. Try changing your search.</p>`}</div>
    </section>`;
  if (visible.length) renderReactProperties(visible);

  document.querySelector("#applyFilters").addEventListener("click", applySearchFilters);
  document.querySelector("#citySearch").addEventListener("change", applySearchFilters);
  document.querySelector("#budgetFilter").addEventListener("change", applySearchFilters);
  document.querySelector("#genderFilter").addEventListener("change", applySearchFilters);
  document.querySelectorAll("[data-gender]").forEach(button => {
    button.addEventListener("click", () => {
      filters.gender = button.dataset.gender;
      renderHome();
    });
  });
}

async function applySearchFilters() {
  const city = document.querySelector("#citySearch").value.trim();
  const budget = document.querySelector("#budgetFilter").value;
  const gender = document.querySelector("#genderFilter").value;
  filters.city = city;
  filters.budget = budget;
  filters.gender = gender;
  app.innerHTML = '<div class="loading" role="status">Applying filters…</div>';
  const params = new URLSearchParams();
  if (filters.city) params.set("city", filters.city);
  if (filters.budget) params.set("budget", filters.budget);
  if (filters.gender) params.set("gender", filters.gender);
  try {
    const response = await fetch(`api/properties.php?${params.toString()}`);
    if (response.ok) properties = await response.json();
  } catch (error) {}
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
  const saved = shortlist.has(property.id);
  app.innerHTML = `
    <section class="detail container">
      <a class="back-link" href="#/">← Back to homes</a>
      <div class="detail-grid">
        <div>
          <div class="detail-gallery">
            ${property.gallery.map((image, index) => `<img src="${image}" alt="${property.name} view ${index + 1}">`).join("")}
          </div>
          <div class="detail-main">
            <p class="eyebrow">${property.gender} accommodation</p>
            <h1>${property.name}</h1>
            <div class="detail-location">${property.area}, ${property.city} · <span class="rating"><span>★</span> ${property.rating}</span></div>
            <div class="amenities">${property.amenities.map(amenity => `<span class="amenity">✓ ${amenity}</span>`).join("")}</div>
            <h2>About this home</h2>
            <p class="detail-description">${property.description}</p>
          </div>
        </div>
        <aside class="booking-card">
          <div class="booking-price">₹${formatPrice(property.price)} <span>/ month</span></div>
          <hr>
          <button class="primary-button full" id="contactButton" type="button">Request a visit</button>
          <button class="secondary-button ${saved ? "saved" : ""}" id="detailShortlist" type="button">${saved ? "♥ Saved to shortlist" : "♡ Add to shortlist"}</button>
        </aside>
      </div>
    </section>`;
  document.querySelector("#detailShortlist").addEventListener("click", () => toggleShortlist(property.id));
  document.querySelector("#contactButton").addEventListener("click", () => showToast("Visit request sent to the property"));
}

async function renderShortlist() {
  app.innerHTML = '<div class="loading">Loading shortlist…</div>';
  await loadProperties();
  const savedProperties = properties.filter(property => shortlist.has(property.id));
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
  if (detailMatch) await renderDetail(detailMatch[1]);
  else if (hash === "#/shortlist") await renderShortlist();
  else await renderHome();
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
