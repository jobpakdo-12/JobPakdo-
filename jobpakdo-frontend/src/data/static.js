// Fixed reference lists used by forms and filters (not stored in the database).

// Job categories shown on the homepage. `value` is what is stored on jobs.category.
export const categories = [
  { label: "IT", value: "IT" },
  { label: "Finance", value: "Finance" },
  { label: "Marketing", value: "Marketing" },
  { label: "Sales", value: "Sales" },
  { label: "Healthcare", value: "Healthcare" },
  { label: "Manufacturing", value: "Manufacturing" },
  { label: "Hospitality", value: "Hospitality" },
  { label: "Education", value: "Education" },
  { label: "Gig Jobs", value: "Gig Jobs" },
];

export const JOB_CATEGORIES = categories.map((c) => c.value).concat(["Design", "Operations", "Other"]);

export const INDUSTRIES = ["IT / Software", "Software / SaaS", "Fintech", "Data & AI", "Healthcare", "Manufacturing", "Logistics", "Design Agency", "Education", "Retail", "Other"];

// Sample data used only by the /components design showcase page.
export const sampleJob = {
  id: 0, title: "Senior Frontend Engineer", company: "Nimbus Tech", location: "Bengaluru", salary: "₹18L – ₹28L",
  experience: "4-7 yrs", type: "Full-time", remote: true, featured: true, posted: "2 days ago",
  description: "Build and scale our design system and core web application.",
};
export const sampleCompany = { id: 0, name: "Nimbus Tech", industry: "Software / SaaS", openJobs: 12, verified: true };
export const sampleFaqs = [
  { q: "Is JobPakdo free for job seekers?", a: "Yes — searching and applying is completely free." },
  { q: "How are companies verified?", a: "We verify company domains and registration details." },
];
