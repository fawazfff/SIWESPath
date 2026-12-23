function normalise(value) {
  return String(value ?? "").toLocaleLowerCase("en-NG").replace(/[^a-z0-9]+/g, " ").trim();
}

export function getOpportunityMatchReasons(student = {}, opportunity = {}) {
  const reasons = [];
  const preferred = normalise(student.preferred_state || student.state);
  const states = normalise(opportunity.state);
  if (preferred && states && (states.includes(preferred) || preferred.includes(states))) {
    reasons.push("Matches your preferred location");
  }

  const course = normalise(student.course_of_study || student.department);
  const courseText = normalise([
    opportunity.eligible_courses,
    opportunity.eligibility_criteria,
    opportunity.field,
    opportunity.business_line,
    opportunity.description
  ].join(" "));
  if (course && courseText.includes(course)) reasons.push("Mentions your course or discipline");
  else if (course) {
    const tokens = course.split(" ").filter(token => token.length > 3);
    if (tokens.some(token => courseText.includes(token))) reasons.push("Related to your field of study");
  }

  const status = String(opportunity.availability_status || "").toLowerCase();
  if (status === "open" && opportunity.verified === true) reasons.push("Employer availability confirmed");
  return reasons;
}

export function rankOpportunities(student = {}, opportunities = []) {
  return (opportunities || []).map(item => {
    const reasons = getOpportunityMatchReasons(student, item);
    const confirmed = item.availability_status === "open" && item.verified === true ? 1 : 0;
    return { opportunity: item, reasons, score: reasons.length * 100 + Number(item.search_rank || 0) };
  }).sort((a, b) => b.score - a.score);
}
