/* ============================================================
   Multi-Location Local SEO & Reputation Intelligence Platform
   Synthetic data layer — seeded so the story is reproducible.
   ============================================================ */

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return function () {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const BRANCH_META = [
  { city: "Delhi",      lat: 28.6139, lng: 77.2090 },
  { city: "Noida",      lat: 28.5355, lng: 77.3910 },
  { city: "Ghaziabad",  lat: 28.6692, lng: 77.4538 },
  { city: "Faridabad",  lat: 28.4089, lng: 77.3178 },
  { city: "Lucknow",    lat: 26.8467, lng: 80.9462 },
  { city: "Jaipur",     lat: 26.9124, lng: 75.7873 },
  { city: "Mumbai",     lat: 19.0760, lng: 72.8777 },
  { city: "Bangalore",  lat: 12.9716, lng: 77.5946 },
  { city: "Chennai",    lat: 13.0827, lng: 80.2707 },
  { city: "Pune",       lat: 18.5204, lng: 73.8567 },
];

const COMPETITOR_META = [
  { key: "apollo",   name: "Apollo Hospitals", isUs: true },
  { key: "fortis",   name: "Fortis" },
  { key: "max",      name: "Max Healthcare" },
  { key: "medanta",  name: "Medanta" },
  { key: "manipal",  name: "Manipal Hospitals" },
];

const REVIEW_SOURCES = ["Google", "Practo", "JustDial", "Facebook"];
const COMPLAINT_CATEGORIES = ["Long Waiting Time", "Billing", "Parking", "Reception", "Doctor Availability"];

const GBP_AUDIT_CHECKS = ["Missing Hours", "Wrong Phone Number", "No Photos", "Missing Reviews", "Low Rating", "Duplicate Listings", "Broken Website"];

function buildDataset() {
  const rand = seededRandom(1337);

  const branches = BRANCH_META.map((b, i) => {
    const photos = Math.round(rand() * 40);
    const reviewCount = Math.round(150 + rand() * 1400);
    const rating = +(3.4 + rand() * 1.4).toFixed(1);
    const hasHours = rand() > 0.25;
    const correctPhone = rand() > 0.15;
    const hasEnoughPhotos = photos >= 10;
    const hasEnoughReviews = reviewCount >= 300;
    const noDuplicates = rand() > 0.2;
    const websiteOk = rand() > 0.1;
    const lowRating = rating < 3.9;

    const flags = [];
    if (!hasHours) flags.push("Missing Hours");
    if (!correctPhone) flags.push("Wrong Phone Number");
    if (!hasEnoughPhotos) flags.push("No Photos");
    if (!hasEnoughReviews) flags.push("Missing Reviews");
    if (lowRating) flags.push("Low Rating");
    if (!noDuplicates) flags.push("Duplicate Listings");
    if (!websiteOk) flags.push("Broken Website");

    const keywordsRanked = Math.round(20 + rand() * 180);
    const backlinks = Math.round(40 + rand() * 900);
    const monthlyTraffic = Math.round(1200 + rand() * 18000);
    const mapPackPosition = Math.round(1 + rand() * 8);

    // composite local SEO score out of 100
    const profileCompleteness = ((hasHours ? 1 : 0) + (correctPhone ? 1 : 0) + (hasEnoughPhotos ? 1 : 0) + (noDuplicates ? 1 : 0) + (websiteOk ? 1 : 0)) / 5;
    const reviewScore = Math.min(1, (rating - 3) / 1.5) * 0.6 + Math.min(1, reviewCount / 1000) * 0.4;
    const rankScore = Math.max(0, 1 - (mapPackPosition - 1) / 8);
    const linkScore = Math.min(1, backlinks / 700);
    const score = Math.round((profileCompleteness * 0.35 + reviewScore * 0.3 + rankScore * 0.2 + linkScore * 0.15) * 100);

    return {
      city: b.city, lat: b.lat, lng: b.lng,
      photos, reviewCount, rating, flags,
      keywordsRanked, backlinks, monthlyTraffic, mapPackPosition,
      score,
    };
  });

  // ---- Review complaints, per branch per category, across 4 sources ----
  const complaints = branches.map((b) => {
    const byCategory = {};
    COMPLAINT_CATEGORIES.forEach((cat) => {
      // branches with lower scores get noisier complaint volume
      const noiseFactor = 1 + (100 - b.score) / 60;
      byCategory[cat] = Math.round((3 + rand() * 22) * noiseFactor);
    });
    return { city: b.city, byCategory };
  });

  const complaintTotals = {};
  COMPLAINT_CATEGORIES.forEach((cat) => {
    complaintTotals[cat] = complaints.reduce((sum, c) => sum + c.byCategory[cat], 0);
  });

  // ---- Competitor benchmark (brand-level aggregates) ----
  const competitors = COMPETITOR_META.map((c) => {
    if (c.isUs) {
      const avgRating = +(branches.reduce((a, b) => a + b.rating, 0) / branches.length).toFixed(2);
      const totalReviews = branches.reduce((a, b) => a + b.reviewCount, 0);
      const avgRankPos = +(branches.reduce((a, b) => a + b.mapPackPosition, 0) / branches.length).toFixed(1);
      const totalKeywords = branches.reduce((a, b) => a + b.keywordsRanked, 0);
      const totalBacklinks = branches.reduce((a, b) => a + b.backlinks, 0);
      const totalTraffic = branches.reduce((a, b) => a + b.monthlyTraffic, 0);
      return { key: c.key, name: c.name, isUs: true, rating: avgRating, reviews: totalReviews, avgRankPos, keywords: totalKeywords, backlinks: totalBacklinks, traffic: totalTraffic };
    }
    const rating = +(3.6 + rand() * 1.1).toFixed(2);
    const reviews = Math.round(4000 + rand() * 9000);
    const avgRankPos = +(1.5 + rand() * 5).toFixed(1);
    const keywords = Math.round(700 + rand() * 900);
    const backlinks = Math.round(2000 + rand() * 5000);
    const traffic = Math.round(60000 + rand() * 140000);
    return { key: c.key, name: c.name, isUs: false, rating, reviews, avgRankPos, keywords, backlinks, traffic };
  });

  return { branches, complaints, complaintTotals, competitors, GBP_AUDIT_CHECKS, COMPLAINT_CATEGORIES, REVIEW_SOURCES };
}

const DATASET = buildDataset();
