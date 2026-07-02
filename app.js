/* ============================================================
   App render layer
   ============================================================ */

const PLOTLY_DARK_LAYOUT = {
  paper_bgcolor: "rgba(0,0,0,0)",
  plot_bgcolor: "rgba(0,0,0,0)",
  font: { family: "Inter, sans-serif", color: "#8592AD", size: 11 },
  margin: { l: 44, r: 16, t: 10, b: 36 },
  legend: { orientation: "h", y: -0.25, font: { size: 10 } },
  xaxis: { gridcolor: "#223049", zerolinecolor: "#223049" },
  yaxis: { gridcolor: "#223049", zerolinecolor: "#223049" },
};

function scoreColor(score) {
  if (score >= 80) return "#2DD4BF";
  if (score >= 60) return "#F5A623";
  return "#FB7185";
}
function scoreClass(score) {
  if (score >= 80) return "high";
  if (score >= 60) return "mid";
  return "low";
}

/* ---------- Hero: Leaflet branch map ---------- */
let map, markerLayer;
function renderMap() {
  map = L.map("branchMap", { scrollWheelZoom: false }).setView([24.5, 79.5], 5);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors",
    className: "map-tiles",
  }).addTo(map);

  markerLayer = L.layerGroup().addTo(map);
  DATASET.branches.forEach((b) => {
    const marker = L.circleMarker([b.lat, b.lng], {
      radius: 10 + (b.score / 100) * 8,
      color: scoreColor(b.score),
      fillColor: scoreColor(b.score),
      fillOpacity: 0.55,
      weight: 2,
    }).addTo(markerLayer);
    marker.bindPopup(`
      <div class="map-popup-title">${b.city}</div>
      <div class="map-popup-score">Score: ${b.score}/100 · ${b.rating}★ · ${b.flags.length} flag${b.flags.length === 1 ? "" : "s"}</div>
    `);
  });

  const rankList = document.getElementById("branchRankList");
  const sorted = [...DATASET.branches].sort((a, b) => b.score - a.score);
  rankList.innerHTML = sorted
    .map((b) => `
      <div class="branch-rank-item" data-city="${b.city}">
        <span>${b.city}</span>
        <span class="branch-rank-score" style="color:${scoreColor(b.score)}">${b.score}</span>
      </div>`)
    .join("");
  rankList.querySelectorAll(".branch-rank-item").forEach((item) => {
    item.addEventListener("click", () => {
      const b = DATASET.branches.find((x) => x.city === item.dataset.city);
      map.flyTo([b.lat, b.lng], 8, { duration: 0.8 });
      markerLayer.eachLayer((m) => {
        if (Math.abs(m.getLatLng().lat - b.lat) < 0.001) m.openPopup();
      });
    });
  });
}

/* ---------- KPI cards ---------- */
function renderKpis() {
  const grid = document.getElementById("kpiGrid");
  const { branches, competitors } = DATASET;
  const avgScore = Math.round(branches.reduce((a, b) => a + b.score, 0) / branches.length);
  const avgRating = (branches.reduce((a, b) => a + b.rating, 0) / branches.length).toFixed(2);
  const totalFlags = branches.reduce((a, b) => a + b.flags.length, 0);
  const totalReviews = branches.reduce((a, b) => a + b.reviewCount, 0);
  const us = competitors.find((c) => c.isUs);
  const rank = [...competitors].sort((a, b) => b.rating - a.rating).findIndex((c) => c.isUs) + 1;

  const cards = [
    { label: "Avg. Local SEO Score", value: avgScore + "/100" },
    { label: "Avg. Rating", value: avgRating + "★" },
    { label: "Open Audit Flags", value: totalFlags },
    { label: "Total Reviews", value: totalReviews.toLocaleString("en-IN") },
    { label: "Branches Tracked", value: branches.length },
    { label: "Competitor Rank (Rating)", value: "#" + rank + " of " + competitors.length },
    { label: "Total Backlinks", value: us.backlinks.toLocaleString("en-IN") },
    { label: "Monthly Organic Traffic", value: branches.reduce((a, b) => a + b.monthlyTraffic, 0).toLocaleString("en-IN") },
  ];
  grid.innerHTML = cards.map((c) => `
    <div class="kpi-card">
      <div class="kpi-label">${c.label}</div>
      <div class="kpi-value">${c.value}</div>
    </div>`).join("");
}

/* ---------- Competitor benchmark chart ---------- */
function renderCompetitorChart() {
  const { competitors } = DATASET;
  Plotly.newPlot("competitorChart", [{
    x: competitors.map((c) => c.name),
    y: competitors.map((c) => c.rating),
    type: "bar",
    marker: { color: competitors.map((c) => (c.isUs ? "#2DD4BF" : "#3ba9ff")) },
    text: competitors.map((c) => c.rating + "★"),
    textposition: "outside",
    textfont: { color: "#E8ECF4", size: 11 },
  }], {
    ...PLOTLY_DARK_LAYOUT,
    height: 280,
    yaxis: { ...PLOTLY_DARK_LAYOUT.yaxis, range: [3, 5], title: "Avg. Rating" },
  }, { displayModeBar: false, responsive: true });
}

/* ---------- Complaint breakdown chart ---------- */
function renderComplaintChart() {
  const { complaintTotals } = DATASET;
  const entries = Object.entries(complaintTotals).sort((a, b) => b[1] - a[1]);
  Plotly.newPlot("complaintChart", [{
    x: entries.map((e) => e[1]),
    y: entries.map((e) => e[0]),
    type: "bar",
    orientation: "h",
    marker: { color: "#F5A623" },
  }], {
    ...PLOTLY_DARK_LAYOUT,
    height: 280,
    margin: { l: 130, r: 20, t: 10, b: 36 },
    xaxis: { ...PLOTLY_DARK_LAYOUT.xaxis, title: "Flagged mentions" },
  }, { displayModeBar: false, responsive: true });
}

/* ---------- GBP audit table ---------- */
function renderAuditTable() {
  const tbody = document.getElementById("auditTableBody");
  const sorted = [...DATASET.branches].sort((a, b) => a.score - b.score);
  tbody.innerHTML = sorted.map((b) => `
    <tr>
      <td class="name-cell">${b.city}</td>
      <td><span class="score-pill ${scoreClass(b.score)}">${b.score}</span></td>
      <td>${b.rating}★</td>
      <td>${b.reviewCount.toLocaleString("en-IN")}</td>
      <td>#${b.mapPackPosition}</td>
      <td>${b.flags.length ? b.flags.map((f) => `<span class="flag-chip">${f}</span>`).join("") : `<span class="flag-chip none">Clean</span>`}</td>
    </tr>`).join("");
}

/* ---------- Insight feed ---------- */
function renderInsights() {
  const feed = document.getElementById("insightFeed");
  const icons = { good: "▲", warn: "⚠", neutral: "●" };
  feed.innerHTML = generateInsights().map((ins) => `
    <div class="insight-item ${ins.tone}">
      <span class="insight-icon">${icons[ins.tone]}</span>
      <span>${ins.text}</span>
    </div>`).join("");
}

/* ---------- Ask the data ---------- */
function setupAskPanel() {
  const input = document.getElementById("askInput");
  const answerBox = document.getElementById("askAnswer");
  const submit = document.getElementById("askSubmit");
  const samples = document.querySelectorAll(".ask-samples .chip");

  function ask(q) {
    if (!q.trim()) return;
    const answer = answerQuestion(q);
    answerBox.querySelector(".q").textContent = "You asked: " + q;
    answerBox.querySelector(".a").textContent = answer;
    answerBox.classList.add("visible");
  }
  submit.addEventListener("click", () => ask(input.value));
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") ask(input.value); });
  samples.forEach((btn) => btn.addEventListener("click", () => { input.value = btn.textContent; ask(btn.textContent); }));
}

function init() {
  renderMap();
  renderKpis();
  renderCompetitorChart();
  renderComplaintChart();
  renderAuditTable();
  renderInsights();
  setupAskPanel();
}

document.addEventListener("DOMContentLoaded", init);
