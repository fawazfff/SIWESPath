// FAQ copy for the homepage and placements page.
// One source for the visible FAQ and the FAQPage schema, so the two never
// drift apart: app.js renders PLACEMENTS_FAQ, scripts/seo-schema.mjs builds
// the schema from both lists, and tests check the homepage text matches.
// Answers only state what the site actually does. No counts, no promises.
export const HOME_FAQ = [
  ["Is SIWESPath free to use?",
   "Yes. Searching placements, reading the guides, the company directory, application seasons, test prep and the CV builder are all free, and you do not need an account to search. An account saves your profile, applications and logbook."],
  ["Who is SIWESPath for?",
   "Students still in school who need a SIWES or industrial training placement, and graduates, including NYSC corps members, looking for graduate internships and graduate trainee programmes. The placements page has a filter for each group."],
  ["What do Company page and From a job site mean?",
   "Company page means the programme was checked against the company's own page. From a job site means we found the lead on a job site and you should check the company page before you apply. Never pay anyone for a placement."],
  ["Does SIWESPath guarantee me a placement?",
   "No. SIWESPath shows you programmes and companies and helps you prepare. The employer decides who they take, so confirm eligibility, deadlines and how to apply on the company page."],
  ["When should I start applying for SIWES?",
   "As early as you can. Big companies open applications at set times of year and close them again, so check the application seasons page and aim to start two to three months before you resume."],
  ["Will the AI invent my logbook or report?",
   "No. It drafts from the notes you give it about work you actually did. Read every line before you submit, and never record work you did not do."]
];

export const PLACEMENTS_FAQ = [
  ["How do I apply for a programme on this page?",
   "Open See how to apply on the programme and follow the company instructions there. SIWESPath does not submit applications for you."],
  ["What do Company page and From a job site mean?",
   "Company page means the programme was checked against the company's own page. From a job site means the lead came from a job site, so check the company page first and confirm the programme is real and still open before you send documents."],
  ["Why do some programmes have no deadline?",
   "Because the company has not published one that we can point to. We only show a closing date when the company publishes it. If it says not published, check the company page and apply early."],
  ["What does Paid mean, and how much is the stipend?",
   "Paid means the company says the programme pays. The amount is shown only when the company publishes it, otherwise it says not stated. Never pay anyone to get a placement."],
  ["A programme I want is closed. What can I do?",
   "Check the application seasons page to see when it usually opens again, save it to your list, and get your CV and school letter ready before the next round. Apply to open programmes in the meantime."],
  ["Can graduates and NYSC corps members use this page?",
   "Yes. Use the Graduate internships, Graduate trainee and NYSC filters. Each programme states who can apply, so read the eligibility line before you apply."]
];
