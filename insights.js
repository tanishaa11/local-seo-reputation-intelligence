/* ============================================================
   Insight Engine — same design philosophy as the Growth Analytics
   project: deterministic, rule-based narrative generation over the
   live dataset. No hosted LLM, no backend, fully transparent.
   ============================================================ */

function generateInsights() {
  const { branches, complaintTotals, competitors, COMPLAINT_CATEGORIES } = DATASET;
  const insights = [];

  const best = [...branches].sort((a, b) => b.score - a.score)[0];
  const worst = [...branches].sort((a, b) => a.score - b.score)[0];

  insights.push({
    tone: "good",
    text: `${best.city} leads all branches with a Local SEO score of ${best.score}/100${best.flags.length === 0 ? " and zero audit flags." : `, with only ${best.flags.length} flag${best.flags.length > 1 ? "s" : ""} outstanding.`}`,
  });

  insights.push({
    tone: "warn",
    text: `${worst.city} has the lowest Local SEO score at ${worst.score}/100, driven mainly by: ${worst.flags.slice(0, 3).join(", ") || "review volume and ranking position"}.`,
  });

  const topComplaint = Object.entries(complaintTotals).sort((a, b) => b[1] - a[1])[0];
  const totalComplaints = Object.values(complaintTotals).reduce((a, b) => a + b, 0);
  const topPct = ((topComplaint[1] / totalComplaints) * 100).toFixed(0);
  insights.push({
    tone: "neutral",
    text: `"${topComplaint[0]}" is the most common patient complaint across all branches (${topPct}% of flagged reviews) — worth prioritizing in the next ops review.`,
  });

  const us = competitors.find((c) => c.isUs);
  const rankedByRating = [...competitors].sort((a, b) => b.rating - a.rating);
  const usRank = rankedByRating.findIndex((c) => c.isUs) + 1;
  const better = rankedByRating.filter((c) => c.rating > us.rating).map((c) => c.name);
  insights.push({
    tone: usRank === 1 ? "good" : "warn",
    text: `Apollo's average rating (${us.rating}) ranks #${usRank} of ${competitors.length} against local competitors${better.length ? `, trailing ${better.join(" and ")}` : ", ahead of every competitor tracked"}.`,
  });

  const missingPhotos = branches.filter((b) => b.flags.includes("No Photos"));
  if (missingPhotos.length) {
    insights.push({
      tone: "warn",
      text: `${missingPhotos.length} branch${missingPhotos.length > 1 ? "es" : ""} (${missingPhotos.map((b) => b.city).join(", ")}) ${missingPhotos.length > 1 ? "are" : "is"} missing enough Google Business Profile photos — a same-day fix that typically lifts click-through on Maps listings.`,
    });
  }

  const bestBacklinks = [...branches].sort((a, b) => b.backlinks - a.backlinks)[0];
  insights.push({
    tone: "good",
    text: `${bestBacklinks.city} has the strongest backlink profile at ${bestBacklinks.backlinks.toLocaleString("en-IN")} referring domains, correlating with its #${bestBacklinks.mapPackPosition} average map-pack position.`,
  });

  return insights;
}

/* ---- Ask the data ---- */
function answerQuestion(question) {
  const q = question.toLowerCase();
  const { branches, complaintTotals, competitors, COMPLAINT_CATEGORIES } = DATASET;

  const findBranch = () => branches.find((b) => q.includes(b.city.toLowerCase()));
  const findCompetitor = () => competitors.find((c) => q.includes(c.name.toLowerCase()) || q.includes(c.key));

  if (q.includes("worst") && (q.includes("audit") || q.includes("gbp") || q.includes("profile"))) {
    const worst = [...branches].sort((a, b) => b.flags.length - a.flags.length)[0];
    return `${worst.city} has the worst Google Business Profile audit with ${worst.flags.length} open flags: ${worst.flags.join(", ")}.`;
  }

  if (q.includes("complain") || q.includes("complaint")) {
    const branch = findBranch();
    if (branch) {
      const rec = DATASET.complaints.find((c) => c.city === branch.city);
      const top = Object.entries(rec.byCategory).sort((a, b) => b[1] - a[1])[0];
      return `${branch.city}'s top patient complaint is "${top[0]}" (${top[1]} flagged mentions across Google, Practo, JustDial and Facebook reviews).`;
    }
    const top = Object.entries(complaintTotals).sort((a, b) => b[1] - a[1])[0];
    return `Across all branches, patients complain most about "${top[0]}" (${top[1]} flagged mentions), followed by ${Object.entries(complaintTotals).sort((a, b) => b[1] - a[1])[1][0]}.`;
  }

  if (q.includes("compare") || q.includes("vs") || q.includes("versus") || (q.includes("apollo") && (q.includes("fortis") || q.includes("max") || q.includes("medanta") || q.includes("manipal")))) {
    const comp = findCompetitor();
    const us = competitors.find((c) => c.isUs);
    const other = comp && !comp.isUs ? comp : competitors.find((c) => !c.isUs);
    return `Apollo vs ${other.name}: rating ${us.rating} vs ${other.rating}, reviews ${us.reviews.toLocaleString("en-IN")} vs ${other.reviews.toLocaleString("en-IN")}, avg. map-pack position ${us.avgRankPos} vs ${other.avgRankPos}, backlinks ${us.backlinks.toLocaleString("en-IN")} vs ${other.backlinks.toLocaleString("en-IN")}.`;
  }

  if (q.includes("photo")) {
    const worst = [...branches].sort((a, b) => a.photos - b.photos)[0];
    return `${worst.city} needs photos most urgently — only ${worst.photos} uploaded to its Google Business Profile, well below the 10+ needed to stop flagging in audits.`;
  }

  if (q.includes("rating") || q.includes("stars")) {
    const branch = findBranch();
    if (branch) return `${branch.city} has a ${branch.rating}★ average rating from ${branch.reviewCount.toLocaleString("en-IN")} reviews.`;
    const lowest = [...branches].sort((a, b) => a.rating - b.rating)[0];
    return `${lowest.city} has the lowest rating at ${lowest.rating}★, the biggest reputation risk in the network right now.`;
  }

  if (q.includes("backlink") || q.includes("ranking") || q.includes("map pack") || q.includes("position")) {
    const branch = findBranch();
    if (branch) return `${branch.city} ranks #${branch.mapPackPosition} in the local map pack on average, with ${branch.backlinks.toLocaleString("en-IN")} backlinks and ${branch.keywordsRanked} ranked keywords.`;
    const best = [...branches].sort((a, b) => a.mapPackPosition - b.mapPackPosition)[0];
    return `${best.city} has the strongest local ranking, averaging position #${best.mapPackPosition} in the map pack.`;
  }

  if (q.includes("improve") || q.includes("recommend") || q.includes("priorit") || q.includes("focus")) {
    const worst = [...branches].sort((a, b) => a.score - b.score)[0];
    return `Start with ${worst.city} (score ${worst.score}/100): fix ${worst.flags.slice(0, 2).join(" and ") || "review volume"} first — those are the highest-leverage, lowest-effort wins on the whole network.`;
  }

  const branch = findBranch();
  if (branch) {
    return `${branch.city}: Local SEO score ${branch.score}/100, ${branch.rating}★ (${branch.reviewCount.toLocaleString("en-IN")} reviews), map-pack position #${branch.mapPackPosition}, ${branch.flags.length} audit flag${branch.flags.length === 1 ? "" : "s"}${branch.flags.length ? ": " + branch.flags.join(", ") : ""}.`;
  }

  return `I can answer questions about any branch (e.g. "Ghaziabad score"), the worst GBP audit, top patient complaints, ratings, backlinks/ranking, or how Apollo compares to a competitor like Fortis or Manipal.`;
}
