/* Public recruiting catalog: programs, firms, desks, preparation and the summer 2027 search.
   Employer facts only. Nothing personal goes here: names, notes, application histories and anything said in a
   conversation live in the encrypted store (see AGENTS.md). Every date says whether it is confirmed or an estimate.
   kind: "confirmed" = stated by the employer for this cycle; "estimate" = projected from an earlier cycle or a third
   party; "unknown" = nobody has published it. Never turn an estimate into "confirmed" without a source for this cycle. */
window.RECRUIT = {
 "updated": "2026-12-16",
 "types": [
  [
   "fy-insight",
   "Freshman insight programs"
  ],
  [
   "so-insight",
   "Sophomore insight programs"
  ],
  [
   "so-intern",
   "Sophomore internships"
  ],
  [
   "jr-sa",
   "Junior summer analyst internships"
  ],
  [
   "macro",
   "Macro investing internships"
  ],
  [
   "comp",
   "Trading competitions"
  ],
  [
   "info",
   "Employer information sessions"
  ],
  [
   "cornell",
   "Cornell-exclusive recruiting events"
  ],
  [
   "fs",
   "Freshman summer 2027"
  ]
 ],
 "opps": [
  {
   "id": "nomura-freshman-summit",
   "firm": "nomura",
   "name": "Nomura Freshman Summit Series",
   "type": "fy-insight",
   "div": "Firm-wide",
   "desk": "",
   "loc": "Virtual (US)",
   "summer": "",
   "grad": "First-year students",
   "gradKind": "confirmed",
   "year": "First year",
   "opens": {
    "t": "Registration for the 2026 to 2027 series is closed",
    "kind": "confirmed"
   },
   "deadline": {
    "t": "Closed",
    "kind": "confirmed"
   },
   "rolling": "No",
   "u": "",
   "src": [
    {
     "t": "Nomura session schedule for the 2026 to 2027 series",
     "u": "",
     "kind": "official"
    }
   ],
   "checked": "2026-12-08",
   "next": "2027-09-15",
   "state": "running",
   "prio": "High",
   "action": "Sessions run on 5 and 6 Jan 2027. Registration is closed; watch for the next edition in the fall.",
   "events": [
    {
     "d": "2027-01-05",
     "t": "Nomura Summit: Divisional Deep Dive"
    },
    {
     "d": "2027-01-06",
     "t": "Nomura Summit: Culture and Day in the Life"
    }
   ],
   "every": 30
  },
  {
   "id": "gs-possibilities-series",
   "firm": "goldman-sachs",
   "name": "Goldman Sachs Possibilities Series",
   "type": "fy-insight",
   "div": "Firm-wide",
   "desk": "",
   "loc": "Virtual (Americas)",
   "summer": "",
   "grad": "The Spring 2026 edition took first-year students graduating December 2028 to May 2029; a Class of 2030 edition is not posted",
   "gradKind": "unknown",
   "year": "First year only",
   "opens": {
    "d": "2027-02-15",
    "t": "Around spring 2027, if the pattern holds; the page describes the Spring 2026 edition only",
    "kind": "estimate"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "https://www.goldmansachs.com/careers/students/programs-and-internships/americas/possibilities-series",
   "src": [
    {
     "t": "Goldman Sachs program page (Spring 2026 edition)",
     "u": "https://www.goldmansachs.com/careers/students/programs-and-internships/americas/possibilities-series",
     "kind": "official"
    },
    {
     "t": "UNC career hub listing of the 2026 edition",
     "u": "https://careerhub.unc.edu/event/2026-possibilities-series",
     "kind": "university"
    }
   ],
   "checked": "2026-12-16",
   "next": "2027-01-20",
   "state": "expected",
   "prio": "High",
   "action": "Check the program page weekly from mid-January; the program is first-year only, so this cycle is the only chance",
   "every": 14
  },
  {
   "id": "citi-freshman-discovery",
   "firm": "citi",
   "name": "Citi Freshman Discovery",
   "type": "fy-insight",
   "div": "Markets and Banking",
   "desk": "",
   "loc": "Virtual",
   "summer": "",
   "grad": "First-year students",
   "gradKind": "estimate",
   "year": "First year",
   "opens": {
    "d": "2027-03-25",
    "t": "Late March to early April 2027",
    "kind": "estimate"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "",
   "src": [
    {
     "t": "Prospect Rock Partners, early insight programs for 2027",
     "u": "https://prospectrockpartners.com/early-insight-programs-for-2027/",
     "kind": "third-party"
    }
   ],
   "checked": "2026-12-13",
   "next": "2027-03-01",
   "state": "expected",
   "prio": "High",
   "action": "Search lead: the spring pattern comes from an earlier cycle. Find the official Citi listing; the program itself was a three-day virtual event in May last cycle",
   "events": [
    {
     "d": "2027-05-20",
     "t": "Citi Freshman Discovery, three days, virtual",
     "approx": "May"
    }
   ],
   "every": 14
  },
  {
   "id": "barclays-capital-markets-panel",
   "firm": "barclays",
   "name": "Barclays Capital Markets Virtual Panel",
   "type": "info",
   "div": "Investment Bank",
   "desk": "",
   "loc": "Virtual",
   "summer": "",
   "grad": "First-year and sophomore students (2025 edition)",
   "gradKind": "estimate",
   "year": "First year, sophomore",
   "opens": {
    "t": "The 2025 edition was listed in October",
    "kind": "estimate"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "",
   "src": [
    {
     "t": "Duke Career Hub list of early insight programs (Dec 2025)",
     "u": "https://careerhub.students.duke.edu/blog/2025/12/04/early-insight-programs-for-first-year-and-sophomore-students/",
     "kind": "university"
    }
   ],
   "checked": "2026-12-15",
   "next": "2027-09-15",
   "state": "monitoring",
   "prio": "Low",
   "action": "Search lead: one 2025 panel does not establish a repeat. Look for the next edition in early fall 2027",
   "every": 30
  },
  {
   "id": "ms-early-insights",
   "firm": "morgan-stanley",
   "name": "Morgan Stanley Early Insights",
   "type": "so-insight",
   "div": "Sales, Trading and Research (one of several tracks)",
   "desk": "",
   "loc": "Virtual or New York",
   "summer": "",
   "grad": "Second-year students; the 2025 edition took graduates of Dec 2027 to Jun 2028",
   "gradKind": "estimate",
   "year": "Sophomore",
   "opens": {
    "d": "2027-09-15",
    "t": "Fall 2027; in 2025 registration closed on 23 October",
    "kind": "estimate"
   },
   "deadline": {
    "t": "Late October 2027, if the pattern holds",
    "kind": "estimate"
   },
   "rolling": "Unknown",
   "u": "",
   "src": [
    {
     "t": "UC Merced listing of the 2025 edition",
     "u": "https://hire.ucmerced.edu/node/228596",
     "kind": "university"
    },
    {
     "t": "UC Merced listing: registration deadline",
     "u": "https://hire.ucmerced.edu/node/228626",
     "kind": "university"
    }
   ],
   "checked": "2026-12-15",
   "next": "2027-08-15",
   "state": "monitoring",
   "prio": "High",
   "action": "Taking part does not guarantee a summer analyst place; use it for desk contacts",
   "note": "Morgan Stanley says taking part does not guarantee selection for the summer analyst program.",
   "every": 30
  },
  {
   "id": "citi-early-id-markets",
   "firm": "citi",
   "name": "Citi Early ID Program, Markets",
   "type": "so-insight",
   "div": "Markets",
   "desk": "Sales and trading",
   "loc": "New York",
   "summer": "",
   "grad": "Sophomores",
   "gradKind": "estimate",
   "year": "Sophomore",
   "opens": {
    "d": "2027-09-01",
    "t": "Fall 2027; the 2025 edition ran in fall in New York",
    "kind": "estimate"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "",
   "src": [
    {
     "t": "Duke Career Hub list of early insight programs (Dec 2025)",
     "u": "https://careerhub.students.duke.edu/blog/2025/12/04/early-insight-programs-for-first-year-and-sophomore-students/",
     "kind": "university"
    }
   ],
   "checked": "2026-12-15",
   "next": "2027-08-15",
   "state": "monitoring",
   "prio": "High",
   "action": "Watch Citi's student site from August 2027",
   "every": 30
  },
  {
   "id": "jefferies-gm-insight-day",
   "firm": "jefferies",
   "name": "Jefferies Global Markets Insight Day",
   "type": "so-insight",
   "div": "Global Markets",
   "desk": "",
   "loc": "New York",
   "summer": "",
   "grad": "Sophomores (the 2025 edition was for the Class of 2028)",
   "gradKind": "estimate",
   "year": "Sophomore",
   "opens": {
    "d": "2027-11-15",
    "t": "Mid-November 2027; the 2025 edition was posted 17 Nov",
    "kind": "estimate"
   },
   "deadline": {
    "t": "About two weeks after posting; 30 Nov in 2025",
    "kind": "estimate"
   },
   "rolling": "Unknown",
   "u": "",
   "src": [
    {
     "t": "Villanova sophomore programs list",
     "u": "https://connections.villanova.edu/resources/sophomore-programs/",
     "kind": "university"
    }
   ],
   "checked": "2026-12-15",
   "next": "2027-10-15",
   "state": "monitoring",
   "prio": "Medium",
   "action": "The window was two weeks last time: have the resume ready before November",
   "every": 30
  },
  {
   "id": "bny-sophomore-summit",
   "firm": "",
   "firmName": "BNY",
   "name": "BNY Sophomore Summit (2028 edition)",
   "type": "so-insight",
   "div": "",
   "desk": "",
   "loc": "Virtual (US)",
   "summer": "",
   "grad": "The 2027 edition took second-year students graduating December 2028 or May 2029; a Class of 2030 edition is not posted",
   "gradKind": "estimate",
   "year": "Sophomore",
   "opens": {
    "d": "2028-01-10",
    "t": "Around January 2028; registration for the 2027 edition opened on 11 Jan 2027",
    "kind": "estimate"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "https://www.bny.com/corporate/global/en/about-us/careers/students/pre-internship.html",
   "src": [
    {
     "t": "BNY pre-internship page (2027 edition)",
     "u": "https://www.bny.com/corporate/global/en/about-us/careers/students/pre-internship.html",
     "kind": "official"
    }
   ],
   "checked": "2026-12-16",
   "next": "2027-12-01",
   "state": "monitoring",
   "prio": "Low",
   "action": "Find the official listing",
   "every": 30
  },
  {
   "id": "jpm-fellowship-markets",
   "firm": "jpmorgan",
   "name": "JPMorganChase Fellowship Program, Global Markets track",
   "type": "so-intern",
   "div": "Commercial and Investment Bank",
   "desk": "Global Markets",
   "loc": "Select US offices",
   "summer": "2028",
   "grad": "Sophomore standing; the summer 2026 edition took graduates of Dec 2027 to summer 2028",
   "gradKind": "estimate",
   "year": "Sophomore",
   "opens": {
    "d": "2027-11-10",
    "t": "Around November 2027; the summer 2026 edition opened 11 Nov 2025",
    "kind": "estimate"
   },
   "deadline": {
    "t": "About mid-January; 13 Jan 2026 last cycle",
    "kind": "estimate"
   },
   "rolling": "Unknown",
   "u": "https://www.jpmorganchase.com/careers/explore-opportunities/programs/jpmcfellowship",
   "src": [
    {
     "t": "JPMorganChase program page",
     "u": "https://www.jpmorganchase.com/careers/explore-opportunities/programs/jpmcfellowship",
     "kind": "official"
    },
    {
     "t": "Tulane listing of the 2026 Global Markets track",
     "u": "https://careerengagement.tulane.edu/jobs/jpmorganchase-2026-jpmorganchase-fellowship-program-commercial-investment-bank-global-markets-track/",
     "kind": "university"
    }
   ],
   "checked": "2026-12-15",
   "next": "2027-10-15",
   "state": "monitoring",
   "prio": "High",
   "action": "Five-week paid summer fellowship; the firm says it then considers fellows for a summer internship offer Check the current work-authorization and graduation rules before relying on this.",
   "note": "The program page says all sophomores who are interested are welcome to apply.",
   "every": 30
  },
  {
   "id": "bofa-gm-sophomore",
   "firm": "bank-of-america",
   "name": "Bank of America Global Markets Sales and Trading Rotational Sophomore Summer Analyst",
   "type": "so-intern",
   "div": "Global Banking and Markets",
   "desk": "Rotations in fixed income and equities",
   "loc": "New York, Boston",
   "summer": "2028",
   "grad": "Sophomores; earlier editions focused on groups underrepresented in financial services",
   "gradKind": "estimate",
   "year": "Sophomore",
   "opens": {
    "t": "Not known for summer 2028; the summer 2024 edition closed on 2 Jul 2023",
    "kind": "unknown"
   },
   "deadline": {
    "t": "Not posted; an earlier edition closed about a year ahead of its summer",
    "kind": "estimate"
   },
   "rolling": "Unknown",
   "u": "https://careers.bankofamerica.com/en-us/students",
   "src": [
    {
     "t": "CFA Institute job board copy of the 2024 listing",
     "u": "https://boston.careers.cfainstitute.org/job/9192483/global-markets-sales-and-trading-rotational-sophomore-summer-analyst-program-2024/",
     "kind": "third-party"
    }
   ],
   "checked": "2026-12-15",
   "next": "2027-04-15",
   "state": "monitoring",
   "prio": "Medium",
   "action": "Confirm whether a 2028 edition exists and who it is open to; ask your Bank of America contacts in late January",
   "every": 30
  },
  {
   "id": "ms-fixed-income-sophomore",
   "firm": "morgan-stanley",
   "name": "Morgan Stanley Fixed Income Sophomore Summer Analyst Program",
   "type": "so-intern",
   "div": "Institutional Securities",
   "desk": "Fixed Income rotations",
   "loc": "New York",
   "summer": "2028",
   "grad": "Sophomores",
   "gradKind": "estimate",
   "year": "Sophomore",
   "opens": {
    "t": "Not known for the summer 2028 edition",
    "kind": "unknown"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "",
   "src": [
    {
     "t": "Babson copy of the 2025 listing: one week of training, then rotations across Fixed Income",
     "u": "https://career.babson.edu/jobs/morgan-stanley-2025-fixed-income-sophomore-summer-analyst-program-new-york/",
     "kind": "university"
    }
   ],
   "checked": "2026-12-15",
   "next": "2027-04-15",
   "state": "monitoring",
   "prio": "High",
   "action": "Find when the summer 2028 edition opens",
   "every": 30
  },
  {
   "id": "socgen-sophomore-gm",
   "firm": "societe-generale",
   "name": "Societe Generale Sophomore Global Markets Summer Analyst",
   "type": "so-intern",
   "div": "Global Markets",
   "desk": "",
   "loc": "New York",
   "summer": "2028",
   "grad": "Sophomores",
   "gradKind": "estimate",
   "year": "Sophomore",
   "opens": {
    "t": "September to November 2027",
    "kind": "estimate"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "",
   "src": [
    {
     "t": "Extern, sophomore internships guide (carried over from the Plan)",
     "u": "https://www.extern.com/post/sophomore-internships-2027-guide",
     "kind": "third-party"
    }
   ],
   "checked": "2026-12-13",
   "next": "2027-08-15",
   "state": "monitoring",
   "prio": "Medium",
   "action": "Find the official listing",
   "every": 30
  },
  {
   "id": "jpm-markets-sa",
   "firm": "jpmorgan",
   "name": "JPMorganChase Markets Summer Analyst Program",
   "type": "jr-sa",
   "div": "Commercial and Investment Bank",
   "desk": "Tracks: Sales, Trading, Structuring and Origination, Digital Markets",
   "loc": "New York and other US offices",
   "summer": "2029",
   "grad": "The summer 2027 program took graduates of Dec 2027 to Jun 2028",
   "gradKind": "confirmed",
   "year": "Penultimate year",
   "opens": {
    "d": "2028-01-10",
    "t": "Around January 2028; the summer 2027 program began recruiting on 8 Jan 2026",
    "kind": "estimate"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "https://www.jpmorganchase.com/careers/explore-opportunities/programs/markets-summer-analyst",
   "src": [
    {
     "t": "JPMorganChase program page",
     "u": "https://www.jpmorganchase.com/careers/explore-opportunities/programs/markets-summer-analyst",
     "kind": "official"
    },
    {
     "t": "University of Oregon copy of the 2027 posting",
     "u": "https://mohr.uoregon.edu/jobs/jpmorganchase-2027-markets-summer-analyst-program/",
     "kind": "university"
    }
   ],
   "checked": "2026-12-15",
   "next": "2027-11-15",
   "state": "monitoring",
   "prio": "High",
   "action": "Recruiting starts about 18 months before the summer: be interview-ready by late 2027",
   "every": 30
  },
  {
   "id": "bofa-gm-sa",
   "firm": "bank-of-america",
   "name": "Bank of America Global Markets Sales and Trading Rotational Summer Analyst",
   "type": "jr-sa",
   "div": "Global Banking and Markets",
   "desk": "Rotations across Global Markets",
   "loc": "New York",
   "summer": "2029",
   "grad": "Penultimate-year students",
   "gradKind": "estimate",
   "year": "Penultimate year",
   "opens": {
    "t": "Early 2028, if the pattern holds; the summer 2027 posting said apply by 31 Mar 2026",
    "kind": "estimate"
   },
   "deadline": {
    "d": "2028-03-31",
    "t": "About 31 Mar 2028",
    "kind": "estimate"
   },
   "rolling": "Unknown",
   "u": "https://careers.bankofamerica.com/en-us/students",
   "src": [
    {
     "t": "Bank of America student careers (search for the current posting; the summer 2027 posting link has been removed)",
     "u": "https://careers.bankofamerica.com/en-us/students",
     "kind": "official"
    }
   ],
   "checked": "2026-12-16",
   "next": "2027-11-15",
   "state": "monitoring",
   "prio": "High",
   "action": "Read the summer 2027 posting's requirements now",
   "auth": "Not stated in the summer 2027 posting text seen",
   "every": 30
  },
  {
   "id": "bofa-commodities-sa",
   "firm": "bank-of-america",
   "name": "Bank of America Commodities Summer Analyst",
   "type": "jr-sa",
   "div": "Global Markets",
   "desk": "Commodities",
   "loc": "Houston",
   "summer": "2029",
   "grad": "Penultimate-year students",
   "gradKind": "estimate",
   "year": "Penultimate year",
   "opens": {
    "t": "The summer 2027 posting said apply by 1 Oct 2026",
    "kind": "estimate"
   },
   "deadline": {
    "t": "About October 2028, if the pattern holds",
    "kind": "estimate"
   },
   "rolling": "Unknown",
   "u": "https://careers.bankofamerica.com/en-us/students",
   "src": [
    {
     "t": "Bank of America student careers (search for the current posting; the summer 2027 posting link has been removed)",
     "u": "https://careers.bankofamerica.com/en-us/students",
     "kind": "official"
    }
   ],
   "checked": "2026-12-16",
   "next": "2028-06-01",
   "state": "monitoring",
   "prio": "Low",
   "action": "A different calendar from the main Global Markets program",
   "every": 30
  },
  {
   "id": "gs-gbm-sa",
   "firm": "goldman-sachs",
   "name": "Goldman Sachs Global Banking and Markets Summer Analyst",
   "type": "jr-sa",
   "div": "Global Banking and Markets",
   "desk": "",
   "loc": "New York, other offices",
   "summer": "2029",
   "grad": "Penultimate-year students",
   "gradKind": "estimate",
   "year": "Penultimate year",
   "opens": {
    "t": "Not known for summer 2029. For summer 2028, Goldman listed 1 Jan 2027 as the opening date for select businesses, so check early in the cycle",
    "kind": "unknown"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "https://higher.gs.com",
   "src": [
    {
     "t": "Goldman Sachs 2028 summer analyst roles on higher.gs.com",
     "u": "https://higher.gs.com/roles/189893",
     "kind": "official"
    },
    {
     "t": "Simplify summary of the 2028 opening date (third party)",
     "u": "https://simplify.jobs/blog/goldman-sachs-internships",
     "kind": "third-party"
    }
   ],
   "checked": "2026-12-16",
   "next": "2027-12-01",
   "state": "monitoring",
   "prio": "High",
   "action": "Plan which business and location combinations to use within the limit",
   "every": 30
  },
  {
   "id": "citi-markets-sa-singapore",
   "firm": "citi",
   "name": "Citi Markets Summer Analyst, Singapore",
   "type": "jr-sa",
   "div": "Markets",
   "desk": "Sales and trading",
   "loc": "Singapore",
   "summer": "2029",
   "grad": "Penultimate-year students",
   "gradKind": "estimate",
   "year": "Penultimate year",
   "opens": {
    "d": "2028-07-01",
    "t": "July 2028; the 2027 posting went up in July for the following summer",
    "kind": "estimate"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "https://jobs.citi.com/job/singapore/markets-sales-and-trading-summer-analyst-singapore-2027/287/97603330992",
   "src": [
    {
     "t": "Citi posting for summer 2027 (carried over from the Plan)",
     "u": "https://jobs.citi.com/job/singapore/markets-sales-and-trading-summer-analyst-singapore-2027/287/97603330992",
     "kind": "official"
    }
   ],
   "checked": "2026-12-13",
   "next": "2028-05-01",
   "state": "monitoring",
   "prio": "Medium",
   "action": "Parallel route if you want Singapore directly",
   "every": 30
  },
  {
   "id": "bridgewater-ia",
   "firm": "bridgewater",
   "name": "Bridgewater Investment Associate internship",
   "type": "macro",
   "div": "Investment Engine",
   "desk": "Macro research",
   "loc": "Westport, Connecticut",
   "summer": "2029",
   "grad": "The summer 2028 internship is designed for the Class of 2029; for the Class of 2030 it is the summer 2029 internship",
   "gradKind": "confirmed",
   "year": "Penultimate year",
   "opens": {
    "d": "2027-11-11",
    "t": "Around November 2027; the summer 2028 posting opened 11 Nov 2026",
    "kind": "estimate"
   },
   "deadline": {
    "t": "Rolling review; last cycle's window ran 1 Dec to 31 Jan",
    "kind": "estimate"
   },
   "rolling": "Yes",
   "u": "https://bridgewater.com/investment-internships-and-full-time-roles",
   "src": [
    {
     "t": "Bridgewater, working at Bridgewater: summer 2028 IA is designed for the Class of 2029",
     "u": "https://www.bridgewater.com/working-at-bridgewater",
     "kind": "official"
    },
    {
     "t": "Bridgewater internships page",
     "u": "https://bridgewater.com/investment-internships-and-full-time-roles",
     "kind": "official"
    },
    {
     "t": "Extern, Bridgewater internship guide",
     "u": "https://www.extern.com/post/bridgewater-internship-guide",
     "kind": "third-party"
    }
   ],
   "checked": "2026-12-16",
   "next": "2027-10-15",
   "state": "monitoring",
   "prio": "High",
   "action": "Apply the week it posts. The writing sample must be your own work, and no AI or outside help is allowed in interviews or assessments",
   "every": 30
  },
  {
   "id": "bridgewater-immersion",
   "firm": "bridgewater",
   "name": "Bridgewater immersion events",
   "type": "macro",
   "div": "Investment Engine",
   "desk": "",
   "loc": "",
   "summer": "",
   "grad": "Internship applicants",
   "gradKind": "estimate",
   "year": "Penultimate year",
   "opens": {
    "t": "Expected January to April 2028, following the 2027 pattern: Macro Investing on 8 Jan, Economic Research applications in January for March, hackathon applications in February for April",
    "kind": "estimate"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "https://bridgewater.com/investment-internships-and-full-time-roles",
   "src": [
    {
     "t": "Bridgewater, working at Bridgewater (2027 immersion dates)",
     "u": "https://www.bridgewater.com/working-at-bridgewater",
     "kind": "official"
    }
   ],
   "checked": "2026-12-16",
   "next": "2027-11-15",
   "state": "monitoring",
   "prio": "High",
   "action": "Apply when they open to applicants",
   "every": 30
  },
  {
   "id": "bridgewater-forecasting",
   "firm": "bridgewater",
   "name": "Bridgewater forecasting competition on Metaculus",
   "type": "comp",
   "div": "",
   "desk": "",
   "loc": "Online",
   "summer": "",
   "grad": "The last edition required participants to be 18 or older by its start date",
   "gradKind": "estimate",
   "year": "Any",
   "opens": {
    "t": "Listed as coming soon; the last edition's scored forecasting began 12 Jan 2026",
    "kind": "estimate"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "https://www.metaculus.com/bridgewater/contest-rules/",
   "src": [
    {
     "t": "Metaculus rules for the last edition (age 18 by its start date)",
     "u": "https://www.metaculus.com/bridgewater/contest-rules/",
     "kind": "official"
    },
    {
     "t": "Bridgewater lists the Metaculus contest as coming soon",
     "u": "https://www.bridgewater.com/working-at-bridgewater",
     "kind": "official"
    }
   ],
   "checked": "2026-12-16",
   "next": "2027-01-05",
   "state": "monitoring",
   "prio": "High",
   "action": "Read the new edition's rules, including the age cutoff, before entering.",
   "every": 30
  },
  {
   "id": "tudor-internship",
   "firm": "tudor",
   "name": "Tudor Investment Corporation summer internship",
   "type": "macro",
   "div": "",
   "desk": "",
   "loc": "",
   "summer": "2028",
   "grad": "Not confirmed for the 2028 edition",
   "gradKind": "unknown",
   "year": "Not confirmed",
   "opens": {
    "d": "2027-10-01",
    "t": "Last quarter of 2027 for summer 2028, and of 2028 for summer 2029",
    "kind": "estimate"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "https://www.tudor.com/careers/",
   "src": [
    {
     "t": "Tudor careers: annual program June to August, recruiting starts in the last quarter of the prior year",
     "u": "https://www.tudor.com/careers/",
     "kind": "official"
    },
    {
     "t": "Tudor postings on Greenhouse",
     "u": "https://job-boards.greenhouse.io/tudorgroup",
     "kind": "official"
    }
   ],
   "checked": "2026-12-16",
   "next": "2027-08-15",
   "state": "monitoring",
   "prio": "Medium",
   "action": "Read the posting for year eligibility before counting on summer 2028",
   "every": 30
  },
  {
   "id": "brevan-howard-internship",
   "firm": "brevan-howard",
   "name": "Brevan Howard summer internship",
   "type": "macro",
   "div": "",
   "desk": "",
   "loc": "London, other offices",
   "summer": "2029",
   "grad": "Penultimate-year students",
   "gradKind": "estimate",
   "year": "Penultimate year",
   "opens": {
    "d": "2028-09-01",
    "t": "From September 2028",
    "kind": "estimate"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "https://careers.brevanhoward.com/gb/en/early-careers-jobs",
   "src": [
    {
     "t": "Brevan Howard early careers",
     "u": "https://careers.brevanhoward.com/gb/en/early-careers-jobs",
     "kind": "official"
    }
   ],
   "checked": "2026-12-13",
   "next": "2028-06-01",
   "state": "monitoring",
   "prio": "Medium",
   "action": "Check which offices take US students",
   "every": 30
  },
  {
   "id": "caxton-internship",
   "firm": "caxton",
   "name": "Caxton Associates Summer Internship Programme",
   "type": "macro",
   "div": "Summer Internship Programme (10 weeks). Separate from the Associate Portfolio Manager programme, the investing track for experienced candidates",
   "desk": "",
   "loc": "London",
   "summer": "2029",
   "grad": "Penultimate-year undergraduates",
   "gradKind": "confirmed",
   "year": "Penultimate year",
   "opens": {
    "t": "The 2027 programme opens in early 2027 (Caxton). The careers page does not say which teams interns join; check whether a posting is investing or operations",
    "kind": "estimate"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "https://www.caxton.com/careers/",
   "src": [
    {
     "t": "Caxton careers page",
     "u": "https://www.caxton.com/careers/",
     "kind": "official"
    },
    {
     "t": "Built In copy of a 2026 listing",
     "u": "https://builtin.com/job/2026-caxton-associates-summer-internship-programme-middle-office/8003579",
     "kind": "third-party"
    }
   ],
   "checked": "2026-12-16",
   "next": "2027-02-15",
   "state": "monitoring",
   "prio": "Low",
   "action": "Ten weeks, London. Most listed teams are not investment roles; watch for front-office teams",
   "every": 30
  },
  {
   "id": "rokos-early-careers",
   "firm": "rokos",
   "name": "Rokos Capital Management early careers",
   "type": "macro",
   "div": "",
   "desk": "",
   "loc": "London, New York, Singapore",
   "summer": "",
   "grad": "Not confirmed",
   "gradKind": "unknown",
   "year": "Not confirmed",
   "opens": {
    "t": "No undergraduate internship confirmed for US students",
    "kind": "unknown"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "",
   "src": [
    {
     "t": "Third-party listings of Rokos graduate programmes",
     "u": "https://www.canarywharfian.co.uk/jobs/rokos-capital-management/graduate-trading-assistant-2026-nyc-graduate-program/42e603c3-9d34-4a66-b692-9c3825d6a00f",
     "kind": "third-party"
    }
   ],
   "checked": "2026-12-15",
   "next": "2027-06-01",
   "state": "monitoring",
   "prio": "Low",
   "action": "Graduate roles are not undergraduate internships: track only an internship posting.",
   "every": 30
  },
  {
   "id": "alphadyne",
   "firm": "alphadyne",
   "name": "Alphadyne Asset Management student programs",
   "type": "macro",
   "div": "",
   "desk": "",
   "loc": "New York",
   "summer": "",
   "grad": "Not researched",
   "gradKind": "unknown",
   "year": "Not researched",
   "opens": {
    "t": "No student program found",
    "kind": "unknown"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "",
   "src": [
    {
     "t": "No employer source found for student programs; third-party profiles describe a macro and fixed-income relative-value fund",
     "u": "https://www.quantt.co.uk/quant-firms/alphadyne-asset-management",
     "kind": "third-party"
    }
   ],
   "checked": "2026-12-16",
   "next": "2027-01-20",
   "state": "monitoring",
   "prio": "Low",
   "action": "Keep as a watch only until Alphadyne posts a student program on its own site.",
   "every": 30
  },
  {
   "id": "discover-citadel",
   "firm": "citadel",
   "name": "Discover Citadel and Citadel Securities (next edition)",
   "type": "so-insight",
   "div": "Citadel and Citadel Securities",
   "desk": "",
   "loc": "",
   "summer": "",
   "grad": "Not confirmed for the 2028 edition",
   "gradKind": "unknown",
   "year": "Underclass students",
   "opens": {
    "t": "Late 2027 or early 2028, if the pattern holds; the 2027 US edition closed on 5 Mar 2027",
    "kind": "estimate"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "https://www.citadelsecurities.com/careers/programs-and-events/discover-citadel-securities/apply/",
   "src": [
    {
     "t": "Citadel Securities program page",
     "u": "https://www.citadelsecurities.com/careers/programs-and-events/discover-citadel-securities/apply/",
     "kind": "official"
    }
   ],
   "checked": "2026-12-13",
   "next": "2027-08-15",
   "state": "monitoring",
   "prio": "Medium",
   "action": "One application per program across both Citadel sites. Read the program terms when the next edition posts.",
   "every": 30
  },
  {
   "id": "citadel-central-bank-challenge",
   "firm": "citadel",
   "name": "Citadel Fixed Income and Macro Central Bank Challenge (next edition)",
   "type": "comp",
   "div": "Fixed Income and Macro",
   "desk": "Macro",
   "loc": "",
   "summer": "",
   "grad": "Not confirmed",
   "gradKind": "unknown",
   "year": "Not confirmed",
   "opens": {
    "d": "2027-12-01",
    "t": "Around December 2027; the New York edition of the 2027 challenge closed on 14 Jan 2027",
    "kind": "estimate"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "https://www.citadel.com/careers/programs-and-events/the-fixed-income-macro-central-bank-challenge/",
   "src": [
    {
     "t": "Citadel program page",
     "u": "https://www.citadel.com/careers/programs-and-events/the-fixed-income-macro-central-bank-challenge/",
     "kind": "official"
    }
   ],
   "checked": "2026-12-13",
   "next": "2027-11-15",
   "state": "monitoring",
   "prio": "High",
   "action": "Teams of four. Watch for the next New York edition from December 2027 and check eligibility before applying.",
   "every": 30
  },
  {
   "id": "handshake-cornell-events",
   "firm": "",
   "firmName": "Cornell",
   "name": "Employer sessions and Cornell-only events on Handshake",
   "type": "cornell",
   "div": "Directory of employer events, not a program",
   "desk": "",
   "loc": "Ithaca and virtual",
   "summer": "",
   "grad": "Cornell students",
   "gradKind": "confirmed",
   "year": "Any",
   "opens": {
    "t": "Posted through the year",
    "kind": "confirmed"
   },
   "deadline": {
    "t": "Per event",
    "kind": "unknown"
   },
   "rolling": "Yes",
   "u": "https://cornell.joinhandshake.com",
   "src": [
    {
     "t": "Handshake needs your Cornell sign-in; check it by hand",
     "kind": "official"
    }
   ],
   "checked": null,
   "next": "2027-01-20",
   "state": "monitoring",
   "prio": "High",
   "action": "Weekly: search Handshake for markets, sales and trading, and macro; add anything relevant as a new opportunity",
   "every": 30
  },
  {
   "id": "mandiri-future-me",
   "firm": "",
   "firmName": "Bank Mandiri",
   "name": "Bank Mandiri Future ME (Mandirian Excellence)",
   "type": "fs",
   "div": "Student development program",
   "desk": "",
   "loc": "Indonesia, online training",
   "summer": "",
   "grad": "Active bachelor's students in years 1 to 4; minimum GPA 3.00; fluent English",
   "gradKind": "confirmed",
   "year": "Years 1 to 4",
   "opens": {
    "t": "Not posted on the page",
    "kind": "unknown"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "https://www.bankmandiri.co.id/web/guest/future-me",
   "src": [
    {
     "t": "Bank Mandiri program page",
     "u": "https://www.bankmandiri.co.id/web/guest/future-me",
     "kind": "official"
    }
   ],
   "checked": "2026-12-15",
   "next": "2027-01-10",
   "state": "monitoring",
   "prio": "Medium",
   "action": "Development program, not an internship; the page says participants become priority candidates for Mandiri internships Check whether overseas students are taken. A closed portal entry says little about the next opening.",
   "note": "Check whether students at universities outside Indonesia are accepted.",
   "every": 30
  },
  {
   "id": "mandiri-internship",
   "firm": "",
   "firmName": "Bank Mandiri",
   "name": "Mandiri Internship Program",
   "type": "fs",
   "div": "Careers portal listing",
   "desk": "",
   "loc": "Indonesia",
   "summer": "2027",
   "grad": "Not stated on the careers page",
   "gradKind": "unknown",
   "year": "Not stated",
   "opens": {
    "t": "Shown as closed on the careers page",
    "kind": "confirmed"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "https://www.bankmandiri.co.id/en/career",
   "src": [
    {
     "t": "Bank Mandiri careers page",
     "u": "https://www.bankmandiri.co.id/en/career",
     "kind": "official"
    }
   ],
   "checked": "2026-12-15",
   "next": "2027-01-10",
   "state": "closed",
   "prio": "Medium",
   "action": "Ask which treasury or markets teams take summer interns from overseas universities Check whether overseas students are taken. A closed portal entry says little about the next opening.",
   "every": 30
  },
  {
   "id": "citadel-cbc-ny-2027",
   "firm": "citadel",
   "name": "Citadel Fixed Income and Macro Central Bank Challenge, New York 2027",
   "type": "comp",
   "div": "Fixed Income and Macro",
   "desk": "Macro",
   "loc": "New York",
   "summer": "",
   "grad": "Expected graduation between December 2028 and June 2030",
   "gradKind": "confirmed",
   "year": "Undergraduates in good standing, 18 or older, at a US or Canadian university, studying mathematics, economics, statistics, physics, computer science or another quantitative field",
   "opens": {
    "t": "Applications open now",
    "kind": "confirmed"
   },
   "deadline": {
    "d": "2027-01-14",
    "t": "14 Jan 2027",
    "kind": "confirmed"
   },
   "rolling": "Unknown",
   "u": "https://www.citadel.com/careers/programs-and-events/the-fixed-income-macro-central-bank-challenge/apply-new-york/",
   "src": [
    {
     "t": "Citadel application page, New York edition",
     "u": "https://www.citadel.com/careers/programs-and-events/the-fixed-income-macro-central-bank-challenge/apply-new-york/",
     "kind": "official"
    },
    {
     "t": "Citadel challenge page: teams of four, New York and London editions",
     "u": "https://www.citadel.com/careers/programs-and-events/the-fixed-income-macro-central-bank-challenge/",
     "kind": "official"
    },
    {
     "t": "Program terms",
     "u": "https://www.citadel.com/cbc-nyc",
     "kind": "official"
    }
   ],
   "checked": "2026-12-16",
   "next": "2027-01-07",
   "every": 7,
   "state": "open",
   "prio": "High",
   "action": "Teams of four present a monetary policy recommendation. Every eligibility rule, including age, must be met before applying: check privately. A London edition (deadline 29 Jan 2027) has its own campus rules and is not tracked here.",
   "events": [
    {
     "d": "2027-01-18",
     "t": "Citadel Central Bank Challenge, New York: notifications in the week of 18 Jan"
    },
    {
     "d": "2027-02-25",
     "t": "Citadel Central Bank Challenge, New York, 25 to 27 Feb"
    }
   ]
  },
  {
   "id": "discover-citadel-us-2027",
   "firm": "citadel",
   "name": "Discover Citadel and Citadel Securities, US 2027",
   "type": "so-insight",
   "div": "Citadel and Citadel Securities",
   "desk": "",
   "loc": "New York, in person",
   "summer": "",
   "grad": "Expected graduation between December 2028 and June 2030",
   "gradKind": "confirmed",
   "year": "First- or second-year undergraduates in good standing, 18 or older, at a US or Canadian university (program terms)",
   "opens": {
    "t": "Applications open now",
    "kind": "confirmed"
   },
   "deadline": {
    "d": "2027-03-05",
    "t": "5 Mar 2027",
    "kind": "confirmed"
   },
   "rolling": "Unknown",
   "u": "https://www.citadelsecurities.com/careers/programs-and-events/discover-citadel-securities/apply/",
   "src": [
    {
     "t": "Citadel Securities application page, US edition",
     "u": "https://www.citadelsecurities.com/careers/programs-and-events/discover-citadel-securities/apply/",
     "kind": "official"
    },
    {
     "t": "Program terms: eligibility, one application per program, no generative AI in applicant content",
     "u": "https://www.citadelsecurities.com/media/assets/20c56490865a0b59db0d6801891b5aed1c6c43ba.pdf",
     "kind": "official"
    }
   ],
   "checked": "2026-12-16",
   "next": "2027-02-19",
   "every": 7,
   "state": "open",
   "prio": "High",
   "action": "One combined program: apply once. The terms bar generative AI in preparing applicant content, including strategies, so write every answer yourself. Check age and class-year rules privately before applying.",
   "events": [
    {
     "d": "2027-03-12",
     "t": "Discover Citadel, US: notifications by 12 Mar"
    },
    {
     "d": "2027-04-05",
     "t": "Discover Citadel, US: early April, New York",
     "approx": "Early April 2027"
    }
   ]
  },
  {
   "id": "bny-freshman-jumpstart-2027",
   "firm": "",
   "name": "BNY Freshman Jumpstart 2027",
   "type": "fy-insight",
   "div": "Business and Corporate Functions track",
   "desk": "",
   "loc": "Virtual (US)",
   "summer": "",
   "grad": "First-year students graduating December 2029 or May 2030",
   "gradKind": "confirmed",
   "year": "First year",
   "opens": {
    "d": "2027-01-11",
    "t": "11 Jan 2027",
    "kind": "confirmed"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "https://www.bny.com/corporate/global/en/about-us/careers/students/pre-internship.html",
   "src": [
    {
     "t": "BNY pre-internship page",
     "u": "https://www.bny.com/corporate/global/en/about-us/careers/students/pre-internship.html",
     "kind": "official"
    }
   ],
   "checked": "2026-12-16",
   "next": "2027-01-11",
   "every": 14,
   "state": "expected",
   "prio": "Medium",
   "action": "Registration opens 11 Jan 2027. A corporate-functions track, not markets: register only if the sessions are useful.",
   "events": [
    {
     "d": "2027-07-13",
     "t": "BNY Freshman Jumpstart, virtual, 13 and 14 Jul"
    }
   ]
  },
  {
   "id": "ms-fixed-income-sa",
   "firm": "morgan-stanley",
   "name": "Morgan Stanley Fixed Income Summer Analyst Program, New York",
   "type": "jr-sa",
   "div": "Fixed Income",
   "desk": "Rates, FX, credit",
   "loc": "New York",
   "summer": "2029",
   "grad": "Penultimate-year students",
   "gradKind": "estimate",
   "year": "Junior",
   "opens": {
    "d": "2028-01-01",
    "t": "Around January 2028; the summer 2027 New York posting appeared about 1 Jan 2026 on a job board",
    "kind": "estimate"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "",
   "src": [
    {
     "t": "AnitaB job board copy of the 2027 New York posting (third party)",
     "u": "https://jobs.anitab.org/companies/morgan-stanley/jobs/64373007-2027-fixed-income-summer-analyst-program-new-york",
     "kind": "third-party"
    }
   ],
   "checked": "2026-12-16",
   "next": "2027-11-15",
   "every": 30,
   "state": "monitoring",
   "prio": "High",
   "action": "Find the posting on Morgan Stanley's own campus site when the summer 2029 cycle opens."
  },
  {
   "id": "citi-markets-sa-nyc",
   "firm": "citi",
   "name": "Citi Markets Sales and Trading Summer Analyst, New York",
   "type": "jr-sa",
   "div": "Markets",
   "desk": "Sales, trading, structuring",
   "loc": "New York",
   "summer": "2029",
   "grad": "The summer 2027 posting asked for 2027 graduates with a GPA of 3.3 or more",
   "gradKind": "estimate",
   "year": "Junior",
   "opens": {
    "d": "2027-12-15",
    "t": "Around December 2027; the summer 2027 posting went up on 22 Dec 2025",
    "kind": "estimate"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "https://jobs.citi.com/job/new-york/markets-sales-and-trading-summer-analyst-new-york-city-us-2027/287/89809477504",
   "src": [
    {
     "t": "Citi summer 2027 New York posting",
     "u": "https://jobs.citi.com/job/new-york/markets-sales-and-trading-summer-analyst-new-york-city-us-2027/287/89809477504",
     "kind": "official"
    }
   ],
   "checked": "2026-12-16",
   "next": "2027-11-15",
   "every": 30,
   "state": "monitoring",
   "prio": "High",
   "action": "Separate from the Singapore program, which runs on its own schedule."
  },
  {
   "id": "bridgewater-immersion-2027",
   "firm": "bridgewater",
   "name": "Bridgewater Economic Research immersion and hackathon, 2027",
   "type": "macro",
   "div": "Investment Engine",
   "desk": "",
   "loc": "Economic Research: not stated; hackathon: New York",
   "summer": "",
   "grad": "Not stated on the page",
   "gradKind": "unknown",
   "year": "Not stated; check each event",
   "opens": {
    "t": "Economic Research applications open in January 2027 (event in March); hackathon applications in February 2027 (event in April). Macro Investing (8 Jan 2027) is closed",
    "kind": "confirmed"
   },
   "deadline": {
    "t": "Not posted",
    "kind": "unknown"
   },
   "rolling": "Unknown",
   "u": "https://www.bridgewater.com/working-at-bridgewater",
   "src": [
    {
     "t": "Bridgewater, working at Bridgewater",
     "u": "https://www.bridgewater.com/working-at-bridgewater",
     "kind": "official"
    }
   ],
   "checked": "2026-12-16",
   "next": "2027-01-05",
   "every": 14,
   "state": "expected",
   "prio": "Medium",
   "action": "Check who each event is for when applications open. The page gives months, not dates."
  }
 ],
 "firms": [
  {
   "id": "goldman-sachs",
   "name": "Goldman Sachs",
   "kind": "bank",
   "model": "Investment bank and asset manager. Segments: Global Banking and Markets, Asset and Wealth Management, and Platform Solutions. Markets earns from client trading in fixed income, currencies, commodities and equities, and from financing.",
   "desks": "FICC (rates, currencies, commodities, credit, mortgages), Equities (cash, derivatives, prime services)",
   "offices": "New York (headquarters), London, Hong Kong, Singapore",
   "structure": "Summer analysts are placed by division and location",
   "rotation": "Not confirmed for Markets",
   "process": "Online application; assessments and interviews (details vary by cycle)",
   "caps": {
    "t": "Up to 4 business and location combinations in a recruiting year; further applications are withdrawn automatically, and another needs a current one withdrawn first (2027 and 2028 summer analyst postings)",
    "n": 4,
    "kind": "confirmed",
    "u": "https://higher.gs.com/roles/155539"
   },
   "cornell": "Check Handshake",
   "culture": "Publishes its Business Principles",
   "src": [
    {
     "t": "Goldman Sachs careers",
     "u": "https://higher.gs.com/roles/171237",
     "kind": "official"
    }
   ],
   "checked": "2026-12-15"
  },
  {
   "id": "jpmorgan",
   "name": "J.P. Morgan",
   "kind": "bank",
   "model": "Universal bank. Markets sits in the Commercial and Investment Bank, next to banking and payments; the balance sheet supports client financing.",
   "desks": "Fixed income, currencies and emerging markets, commodities, equities, structuring, research",
   "offices": "New York, London, Hong Kong, Singapore",
   "structure": "Markets summer analysts join one of four tracks: Sales, Trading, Structuring and Origination, or Digital Markets",
   "rotation": "Track-based; desk placement not confirmed",
   "process": "Online application 18 months ahead; the summer 2027 cycle began 8 Jan 2026",
   "caps": {
    "t": "Not confirmed",
    "kind": "unknown"
   },
   "cornell": "Check Handshake",
   "culture": "Not yet researched",
   "src": [
    {
     "t": "JPMorganChase Markets Summer Analyst page",
     "u": "https://www.jpmorganchase.com/careers/explore-opportunities/programs/markets-summer-analyst",
     "kind": "official"
    }
   ],
   "checked": "2026-12-15"
  },
  {
   "id": "morgan-stanley",
   "name": "Morgan Stanley",
   "kind": "bank",
   "model": "Institutional Securities (investment banking, sales and trading, research), Wealth Management and Investment Management. Wealth Management is the largest business by revenue share.",
   "desks": "Fixed Income, Institutional Equity",
   "offices": "New York, London, Hong Kong, Singapore, Tokyo",
   "structure": "Sophomore and summer analyst programs by division",
   "rotation": "The sophomore Fixed Income program rotates across Fixed Income desks (2025 listing)",
   "process": "Early Insights in the fall of sophomore year; summer analyst applications by division",
   "caps": {
    "t": "Early Insights allowed one application per cycle in 2022",
    "kind": "estimate"
   },
   "cornell": "Check Handshake",
   "culture": "Not yet researched",
   "src": [
    {
     "t": "Babson copy of the 2025 Fixed Income sophomore listing",
     "u": "https://career.babson.edu/jobs/morgan-stanley-2025-fixed-income-sophomore-summer-analyst-program-new-york/",
     "kind": "university"
    }
   ],
   "checked": "2026-12-15"
  },
  {
   "id": "bank-of-america",
   "name": "Bank of America",
   "kind": "bank",
   "model": "Universal bank. Global Markets sits in Global Banking and Markets; large consumer and wealth franchises fund the balance sheet.",
   "desks": "Rates and currencies, credit, mortgages, commodities, equities, Rates and Currencies Solutions (capital markets side)",
   "offices": "New York, Charlotte, London, Hong Kong, Singapore",
   "structure": "Rotational sales and trading summer analyst program in New York",
   "rotation": "Rotational: assignments across Global Markets product areas",
   "process": "The summer 2027 posting closed 31 Mar 2026",
   "caps": {
    "t": "Not confirmed. A limit of three active applications has been reported, but the application-process page did not state one when read on 16 Dec 2026",
    "kind": "unknown",
    "u": "https://careers.bankofamerica.com/en-us/students/application-process"
   },
   "cornell": "Check Handshake",
   "culture": "Not yet researched",
   "src": [
    {
     "t": "Bank of America summer 2027 Global Markets posting",
     "u": "https://careers.bankofamerica.com/en-us/students/job-detail/13948/global-markets-sales-trading-rotational-summer-analyst-program-2027-new-york-new-york-united-states",
     "kind": "official"
    }
   ],
   "checked": "2026-12-15"
  },
  {
   "id": "citi",
   "name": "Citi",
   "kind": "bank",
   "model": "Global bank built around institutional clients. Markets covers fixed income, currencies, commodities and equities; Services and Banking sit alongside. FX is among Citi's largest franchises.",
   "desks": "FX, rates, credit, commodities, equities",
   "offices": "New York, London, Hong Kong, Singapore (a separate Singapore Markets program)",
   "structure": "Freshman Discovery, sophomore Early ID, then summer analyst",
   "rotation": "Not confirmed",
   "process": "Singapore Markets postings go up in July for the following summer",
   "caps": {
    "t": "Not confirmed",
    "kind": "unknown"
   },
   "cornell": "Check Handshake",
   "culture": "Not yet researched",
   "src": [
    {
     "t": "Citi Singapore summer 2027 posting",
     "u": "https://jobs.citi.com/job/singapore/markets-sales-and-trading-summer-analyst-singapore-2027/287/97603330992",
     "kind": "official"
    }
   ],
   "checked": "2026-12-13"
  },
  {
   "id": "barclays",
   "name": "Barclays",
   "kind": "bank",
   "model": "UK universal bank. The Investment Bank includes Global Markets (fixed income, FX, equities) and banking.",
   "desks": "Rates, FX, credit, equities, securitized products",
   "offices": "New York, London, Singapore, Hong Kong",
   "structure": "Not yet researched",
   "rotation": "Not yet researched",
   "process": "Capital Markets Virtual Panel for first-years and sophomores (2025)",
   "caps": {
    "t": "Not confirmed",
    "kind": "unknown"
   },
   "cornell": "Check Handshake",
   "culture": "Not yet researched",
   "src": [],
   "checked": null
  },
  {
   "id": "deutsche-bank",
   "name": "Deutsche Bank",
   "kind": "bank",
   "model": "German universal bank. The Investment Bank is led by Fixed Income and Currencies; also a Corporate Bank, Private Bank and asset manager (DWS).",
   "desks": "Rates, FX, credit, emerging markets, financing",
   "offices": "New York, London, Frankfurt, Singapore, Hong Kong",
   "structure": "Not yet researched",
   "rotation": "Not yet researched",
   "process": "Not yet researched",
   "caps": {
    "t": "Not confirmed",
    "kind": "unknown"
   },
   "cornell": "Check Handshake",
   "culture": "Not yet researched",
   "src": [],
   "checked": null
  },
  {
   "id": "ubs",
   "name": "UBS",
   "kind": "bank",
   "model": "Swiss bank led by global wealth management; took over Credit Suisse in 2023. The Investment Bank runs Global Markets and Global Banking.",
   "desks": "Equities, FX, rates, financing",
   "offices": "New York, Stamford, London, Zurich, Hong Kong, Singapore",
   "structure": "Not yet researched",
   "rotation": "Not yet researched",
   "process": "Not yet researched",
   "caps": {
    "t": "Not confirmed",
    "kind": "unknown"
   },
   "cornell": "Check Handshake",
   "culture": "Not yet researched",
   "src": [],
   "checked": null
  },
  {
   "id": "hsbc",
   "name": "HSBC",
   "kind": "bank",
   "model": "UK-listed bank with most of its earnings in Asia. Markets and Securities Services sits in its corporate and institutional banking business.",
   "desks": "FX, rates, credit, Asian local markets",
   "offices": "London, Hong Kong, Singapore, New York",
   "structure": "Not yet researched",
   "rotation": "Not yet researched",
   "process": "Not yet researched",
   "caps": {
    "t": "Not confirmed",
    "kind": "unknown"
   },
   "cornell": "Check Handshake",
   "culture": "Not yet researched",
   "src": [],
   "checked": null
  },
  {
   "id": "bnp-paribas",
   "name": "BNP Paribas",
   "kind": "bank",
   "model": "French universal bank. Corporate and Institutional Banking includes Global Markets, strong in rates, FX and equity derivatives.",
   "desks": "Rates, FX, credit, equity derivatives, structured products",
   "offices": "Paris, London, New York, Hong Kong, Singapore",
   "structure": "Not yet researched",
   "rotation": "Not yet researched",
   "process": "Not yet researched",
   "caps": {
    "t": "Not confirmed",
    "kind": "unknown"
   },
   "cornell": "Check Handshake",
   "culture": "Not yet researched",
   "src": [],
   "checked": null
  },
  {
   "id": "societe-generale",
   "name": "Societe Generale",
   "kind": "bank",
   "model": "French universal bank. Global Markets is known for equity derivatives and structured products.",
   "desks": "Equity derivatives, structured products, rates, FX",
   "offices": "Paris, London, New York, Hong Kong",
   "structure": "A sophomore Global Markets summer analyst program in New York (third-party report)",
   "rotation": "Not yet researched",
   "process": "Not yet researched",
   "caps": {
    "t": "Not confirmed",
    "kind": "unknown"
   },
   "cornell": "Check Handshake",
   "culture": "Not yet researched",
   "src": [],
   "checked": null
  },
  {
   "id": "nomura",
   "name": "Nomura",
   "kind": "bank",
   "model": "Japanese securities firm. Wholesale covers Global Markets and Investment Banking; strong in Japanese and Asian rates and FX.",
   "desks": "Rates, FX, credit, equities",
   "offices": "Tokyo, New York, London, Hong Kong, Singapore",
   "structure": "Freshman Summit Series in December and January",
   "rotation": "Not yet researched",
   "process": "Not yet researched",
   "caps": {
    "t": "Not confirmed",
    "kind": "unknown"
   },
   "cornell": "Check Handshake",
   "culture": "Not yet researched",
   "src": [],
   "checked": null
  },
  {
   "id": "jefferies",
   "name": "Jefferies",
   "kind": "bank",
   "model": "The largest independent US investment bank: investment banking, equities, fixed income, asset management.",
   "desks": "Foreign exchange, investment grade, leveraged finance, global rates, emerging markets, municipals, mortgages, fixed income strategy",
   "offices": "New York, London, Hong Kong",
   "structure": "Summer analysts in fixed income rotate across desks",
   "rotation": "Rotational in fixed income (listing)",
   "process": "Global Markets Insight Day for sophomores in November",
   "caps": {
    "t": "Not confirmed",
    "kind": "unknown"
   },
   "cornell": "Check Handshake",
   "culture": "Not yet researched",
   "src": [
    {
     "t": "Handshake copy of a Jefferies fixed income summer analyst listing",
     "u": "https://app.joinhandshake.com/jobs/10575494/share_preview",
     "kind": "third-party"
    }
   ],
   "checked": "2026-12-15"
  },
  {
   "id": "wells-fargo",
   "name": "Wells Fargo",
   "kind": "bank",
   "model": "US universal bank. Markets sits in Corporate and Investment Banking with a mainly US client base.",
   "desks": "Rates, credit, securitized products, equities",
   "offices": "New York, Charlotte, London",
   "structure": "Not yet researched",
   "rotation": "Not yet researched",
   "process": "Not yet researched",
   "caps": {
    "t": "Not confirmed",
    "kind": "unknown"
   },
   "cornell": "Check Handshake",
   "culture": "Not yet researched",
   "src": [],
   "checked": null
  },
  {
   "id": "rbc",
   "name": "RBC Capital Markets",
   "kind": "bank",
   "model": "Investment bank of the Royal Bank of Canada, with a large US business.",
   "desks": "Rates, credit, FX, equities",
   "offices": "New York, Toronto, London",
   "structure": "Not yet researched",
   "rotation": "Not yet researched",
   "process": "Not yet researched",
   "caps": {
    "t": "Not confirmed",
    "kind": "unknown"
   },
   "cornell": "Check Handshake",
   "culture": "Not yet researched",
   "src": [],
   "checked": null
  },
  {
   "id": "middle-market",
   "name": "Middle-market banks",
   "kind": "bank",
   "model": "Baird, Stifel, Piper Sandler and Raymond James. Smaller sales and trading businesses, often in fixed income, municipals and equities for mid-sized investors.",
   "desks": "Fixed income sales, municipals, equities",
   "offices": "US",
   "structure": "Not yet researched",
   "rotation": "Not yet researched",
   "process": "Practice conversations before the priority banks",
   "caps": {
    "t": "Not confirmed",
    "kind": "unknown"
   },
   "cornell": "Check Handshake",
   "culture": "Not yet researched",
   "src": [],
   "checked": null
  },
  {
   "id": "bridgewater",
   "name": "Bridgewater Associates",
   "kind": "macro",
   "model": "Global macro investment manager for institutions. Known for Pure Alpha and All Weather, a research process that writes cause-and-effect understanding down as rules, and a culture built on its published principles.",
   "desks": "Investment research across markets and economies",
   "offices": "Westport, Connecticut",
   "structure": "Investment Associate interns form their own macro views from the first week and work on live research; the Investment Engineer role has been folded into it",
   "rotation": "Not applicable",
   "process": "Resume, transcript, exact GPA and one standardized test; optional cover letter and writing sample. Candidates report an assessment, a 45 to 60 minute interview, a macro debate case and a final round of 3 to 4 interviews",
   "caps": {
    "t": "Not confirmed",
    "kind": "unknown"
   },
   "cornell": "Look for Cornell alumni and former interns",
   "culture": "Radical transparency and recorded meetings are publicly documented. No AI or outside help in interviews or assessments unless explicitly permitted",
   "src": [
    {
     "t": "Bridgewater internships page",
     "u": "https://bridgewater.com/investment-internships-and-full-time-roles",
     "kind": "official"
    }
   ],
   "checked": "2026-12-13"
  },
  {
   "id": "brevan-howard",
   "name": "Brevan Howard",
   "kind": "macro",
   "model": "Discretionary global macro and digital assets manager, founded in 2002.",
   "desks": "Rates, FX, macro",
   "offices": "London, other offices (check the careers site)",
   "structure": "Not yet researched",
   "rotation": "Not applicable",
   "process": "Not yet researched",
   "caps": {
    "t": "Not confirmed",
    "kind": "unknown"
   },
   "cornell": "Not yet researched",
   "culture": "Not yet researched",
   "src": [
    {
     "t": "Brevan Howard early careers",
     "u": "https://careers.brevanhoward.com/gb/en/early-careers-jobs",
     "kind": "official"
    }
   ],
   "checked": "2026-12-13"
  },
  {
   "id": "tudor",
   "name": "Tudor Investment Corporation",
   "kind": "macro",
   "model": "Discretionary macro and multi-strategy manager founded by Paul Tudor Jones.",
   "desks": "Macro, multi-strategy",
   "offices": "Stamford, Connecticut and other offices",
   "structure": "Not yet researched",
   "rotation": "Not applicable",
   "process": "Not yet researched",
   "caps": {
    "t": "Not confirmed",
    "kind": "unknown"
   },
   "cornell": "Not yet researched",
   "culture": "Not yet researched",
   "src": [
    {
     "t": "Tudor posting on Greenhouse",
     "u": "https://job-boards.greenhouse.io/tudorgroup/jobs/7205048",
     "kind": "official"
    }
   ],
   "checked": "2026-12-13"
  },
  {
   "id": "rokos",
   "name": "Rokos Capital Management",
   "kind": "macro",
   "model": "Global macro manager founded by Chris Rokos, combining directional and relative-value trading across rates, FX, equities, commodities, credit and emerging markets.",
   "desks": "Macro",
   "offices": "London, New York, Singapore",
   "structure": "Graduate programmes reported; undergraduate internship not confirmed",
   "rotation": "Not applicable",
   "process": "Not yet researched",
   "caps": {
    "t": "Not confirmed",
    "kind": "unknown"
   },
   "cornell": "Not yet researched",
   "culture": "Not yet researched",
   "src": [
    {
     "t": "Bright Network employer profile",
     "u": "https://www.brightnetwork.co.uk/graduate-employer-company/rokos-capital-management/",
     "kind": "third-party"
    }
   ],
   "checked": "2026-12-15"
  },
  {
   "id": "caxton",
   "name": "Caxton Associates",
   "kind": "macro",
   "model": "Global trading and investment firm founded in 1983, managing client and proprietary capital mainly through discretionary global macro, with several portfolio managers.",
   "desks": "Macro",
   "offices": "London, New York, Monaco, Singapore, Dubai",
   "structure": "Ten-week London summer programme opening with a Fundamentals Week, then a team assignment; also associate portfolio manager programmes",
   "rotation": "Team assignment",
   "process": "The 2027 programme opens in early 2027",
   "caps": {
    "t": "Not confirmed",
    "kind": "unknown"
   },
   "cornell": "Not yet researched",
   "culture": "Not yet researched",
   "src": [
    {
     "t": "Caxton careers page",
     "u": "https://www.caxton.com/careers/",
     "kind": "official"
    }
   ],
   "checked": "2026-12-15"
  },
  {
   "id": "citadel",
   "name": "Citadel and Citadel Securities",
   "kind": "macro",
   "model": "Citadel is a multi-strategy manager with Fixed Income and Macro, Global Equities (fundamental), Commodities and Credit businesses. Citadel Securities is a separate market maker.",
   "desks": "Fixed Income and Macro, Global Equities, Commodities",
   "offices": "Miami, New York, Chicago, London, Hong Kong, Singapore",
   "structure": "Not yet researched",
   "rotation": "Not yet researched",
   "process": "Discover Citadel for underclass students; the Central Bank Challenge for macro",
   "caps": {
    "t": "One application per individual for each program; the Discover program is listed on both Citadel sites",
    "n": 1,
    "kind": "confirmed",
    "u": "https://www.citadelsecurities.com/media/assets/20c56490865a0b59db0d6801891b5aed1c6c43ba.pdf"
   },
   "cornell": "Check Handshake",
   "culture": "Not yet researched",
   "src": [
    {
     "t": "Citadel Central Bank Challenge page",
     "u": "https://www.citadel.com/careers/programs-and-events/the-fixed-income-macro-central-bank-challenge/",
     "kind": "official"
    }
   ],
   "checked": "2026-12-13"
  },
  {
   "id": "alphadyne",
   "name": "Alphadyne Asset Management",
   "kind": "macro",
   "model": "Global macro manager based in New York.",
   "desks": "Macro",
   "offices": "New York",
   "structure": "Not yet researched",
   "rotation": "Not applicable",
   "process": "Not yet researched",
   "caps": {
    "t": "Not confirmed",
    "kind": "unknown"
   },
   "cornell": "Not yet researched",
   "culture": "Not yet researched",
   "src": [],
   "checked": null
  }
 ],
 "desks": [
  {
   "id": "rates",
   "name": "Rates",
   "focus": "Core",
   "clients": "Asset managers, pension funds and insurers, hedge funds, central banks, corporate treasurers hedging debt",
   "products": "Government bonds, interest rate swaps, futures, repo, swaptions",
   "revenue": "Bid-offer on client flow, carry and curve positioning in inventory, structured hedges for corporates",
   "risks": "DV01 and curve shape, basis between bonds and swaps, funding",
   "talk": "Fed path, data surprises, auctions, the 2s10s curve, supply",
   "tech": "Price and yield, DV01, carry and roll, swaps, overnight rates",
   "prep": "Explain a curve move with numbers; hedge a client bond sale; a rates trade idea with a stop",
   "study": [
    "price-and-yield",
    "dv01",
    "curve-risk",
    "carry-roll",
    "swaps-real",
    "overnight-rates"
   ],
   "know": [
    "k-4-rates-and-fixed-income",
    "k-3-macro-data-and-central-banks"
   ],
   "markets": [
    [
     "Rates desk",
     "desks/rates"
    ],
    [
     "Yield curve simulator",
     "labs/curve"
    ],
    [
     "Inflation surprise",
     "shocks/cpi"
    ]
   ],
   "wrong": "A duration hedge can be right and still need cash: futures margin is paid daily, and collateral can become expensive to borrow while rates do not move.",
   "ask": "When does a hedge on your desk turn into a funding problem rather than a rates problem?"
  },
  {
   "id": "fx",
   "name": "FX",
   "focus": "Core",
   "clients": "Corporates paying and receiving in other currencies, asset managers hedging foreign holdings, hedge funds, central banks",
   "products": "Spot, forwards, swaps, options, non-deliverable forwards",
   "revenue": "Spread on spot and forwards, option premiums, hedging programs for corporates",
   "risks": "Delta to each currency, forward points, volatility, gaps when a central bank intervenes",
   "talk": "Rate differentials, intervention, risk-on and risk-off, carry",
   "tech": "Quotes and crosses, forward points from rates, hedging an invoice, carry and its crashes",
   "prep": "Price a forward from two rates; hedge an importer's dollar bill; explain why a carry trade unwinds",
   "study": [
    "fx-quotes",
    "fx-forwards",
    "fx-invoice",
    "fx-carry"
   ],
   "know": [
    "k-5-fx"
   ],
   "markets": [
    [
     "FX desk",
     "desks/g10"
    ],
    [
     "Currency carry trade",
     "labs/fx"
    ],
    [
     "Yen carry unwind",
     "shocks/yen"
    ]
   ],
   "wrong": "A client's dollar payable is not the country's balance of payments; mixing them up gives the wrong hedge size. An option premium is pay for taking on an obligation, not profit.",
   "ask": "How do you tell client hedging flow from macro positioning in what you see?"
  },
  {
   "id": "em",
   "name": "Emerging markets",
   "focus": "Core",
   "clients": "Asset managers with emerging market funds, hedge funds, local corporates and banks",
   "products": "Local currency bonds, EM FX and non-deliverable forwards, dollar sovereign and corporate bonds",
   "revenue": "Spread on flow in less liquid markets, local market access for global clients",
   "risks": "Capital controls, liquidity gaps, sovereign credit, central bank intervention",
   "talk": "Dollar strength, commodity prices, local elections and policy, capital flows",
   "tech": "FX forwards and intervention, credit spreads, the balance of payments",
   "prep": "Explain how a stronger dollar and higher oil hit USD/IDR; one EM trade idea with its risks",
   "study": [
    "fx-forwards",
    "fx-invoice",
    "fx-carry",
    "credit-spread",
    "balance-sheet"
   ],
   "know": [
    "k-5-fx",
    "k-6-credit"
   ],
   "markets": [
    [
     "Emerging markets: USD/IDR",
     "desks/em"
    ],
    [
     "1997 Asian crisis replay",
     "replay/1997"
    ]
   ],
   "wrong": "Intervention or a change in currency rules can alter how a hedge settles; liquidity can vanish in the same move.",
   "ask": "What happens to your non-deliverable forward book on a day the central bank intervenes?"
  },
  {
   "id": "credit",
   "name": "Credit",
   "focus": "Core",
   "clients": "Asset managers, insurers, hedge funds, issuers",
   "products": "Investment grade and high yield bonds, CDS, CDX and iTraxx indices, leveraged loans",
   "revenue": "Bid-offer on bonds that trade less often, new issue distribution, index and single-name CDS flow",
   "risks": "Spread duration, default and recovery, liquidity in a sell-off",
   "talk": "Spreads versus history, new issuance, defaults, the basis",
   "tech": "Credit spreads, CS01, recovery and the capital structure, CDS and index hedges",
   "prep": "Hedge a corporate bond's rate and spread risk; explain what plus 180 pays for",
   "study": [
    "credit-spread",
    "default-recovery",
    "cds-basis"
   ],
   "know": [
    "k-6-credit"
   ],
   "markets": [
    [
     "Credit desk",
     "desks/credit"
    ],
    [
     "Credit lab",
     "labs/credit"
    ]
   ],
   "wrong": "A Treasury hedge leaves spread, default and liquidity exposure; an index hedge leaves the single company's own risk.",
   "ask": "What does an index hedge miss when one name sells off on its own news?"
  },
  {
   "id": "commodities",
   "name": "Commodities",
   "focus": "Secondary",
   "clients": "Producers and consumers hedging (airlines, utilities, miners), investors, hedge funds",
   "products": "Futures, swaps and options on oil, gas, power, metals and agriculture",
   "revenue": "Hedging programs for producers and consumers, flow spread, physical logistics at some banks",
   "risks": "Spot and curve shape (contango and backwardation), storage and delivery, sudden supply shocks",
   "talk": "OPEC decisions, inventories, weather, geopolitics",
   "tech": "Forwards and carry, hedging a cost",
   "prep": "Hedge an importer's fuel bill; explain contango",
   "study": [
    "forwards",
    "fx-invoice"
   ],
   "know": [],
   "markets": [
    [
     "Commodities desk",
     "desks/commodities"
    ]
   ],
   "wrong": "Outright price, the local differential, freight, currency and timing move separately; hedging only the benchmark leaves the rest open.",
   "ask": "For an importer hedging fuel, which of price, differential, freight and currency do clients usually leave open?"
  },
  {
   "id": "equities",
   "name": "Equities (cash)",
   "focus": "Not a target",
   "clients": "Asset managers, hedge funds",
   "products": "Cash stocks, program trades, block trades",
   "revenue": "Commissions and risk on blocks",
   "risks": "Inventory risk on blocks, market moves",
   "talk": "Earnings, index flows, positioning",
   "tech": "Order types, market structure",
   "prep": "Kept for knowledge, not a target desk",
   "study": [
    "equity-value",
    "order-to-settlement",
    "venues",
    "dealer-pnl"
   ],
   "know": [
    "k-1-market-structure-and-the-trading-floor"
   ],
   "markets": [],
   "wrong": "A block bought as principal moves against the desk before it is resold.",
   "ask": "How do you decide whether to take a block as principal or work it as agent?"
  },
  {
   "id": "eqd",
   "name": "Equity derivatives",
   "focus": "Secondary",
   "clients": "Hedge funds, asset managers, private banks buying structured notes",
   "products": "Listed and OTC options, variance and volatility products, structured notes",
   "revenue": "Volatility trading and the margin on structured products",
   "risks": "Delta, gamma, vega, correlation",
   "talk": "Implied versus realized volatility, skew, event risk",
   "tech": "The greeks, put-call parity, delta hedging",
   "prep": "Explain long gamma; delta-hedge a short call",
   "study": [
    "option-payoffs",
    "parity-greeks",
    "earnings-call"
   ],
   "know": [
    "k-7-options-and-derivatives"
   ],
   "markets": [
    [
     "Equity derivatives",
     "desks/equity"
    ],
    [
     "Options and greeks",
     "labs/options"
    ]
   ],
   "wrong": "A delta hedge set once drifts as gamma changes it, and an overnight gap cannot be hedged.",
   "ask": "How does the desk manage gamma and implied volatility into an earnings date?"
  },
  {
   "id": "structured",
   "name": "Structured products",
   "focus": "Secondary",
   "clients": "Private banks, insurers, corporates, issuers of securitizations",
   "products": "Structured notes, securitized products (mortgage, auto and card bonds), bespoke hedges",
   "revenue": "Structuring fees and margin built into the product",
   "risks": "Model risk, prepayment, liquidity, correlation",
   "talk": "What a client wants to express and what it costs them",
   "tech": "Options, credit, securitization",
   "prep": "Design a note for a client view and say what it costs",
   "study": [],
   "know": [
    "k-8-structuring-and-securitized-products"
   ],
   "markets": [],
   "wrong": "Issuer credit, model and liquidity risk sit inside a note a client may think of as protected.",
   "ask": "What do clients most often misunderstand about a capital-protected note?",
   "cover": "No Study chapter yet: Know cold section 8 is the only reference."
  },
  {
   "id": "financing",
   "name": "Financing and prime",
   "focus": "Secondary",
   "clients": "Hedge funds and asset managers borrowing cash or securities",
   "products": "Repo, securities lending, prime brokerage, synthetic financing (swaps)",
   "revenue": "Spread between funding cost and what clients pay",
   "risks": "Counterparty default, collateral values, the bank's own balance sheet cost",
   "talk": "Repo rates, balance sheet at quarter-end, leverage",
   "tech": "Overnight rates, repo, the balance sheet",
   "prep": "Explain why repo rates jump at quarter-end",
   "study": [
    "overnight-rates",
    "balance-sheet",
    "carry-roll"
   ],
   "know": [
    "k-4-rates-and-fixed-income"
   ],
   "markets": [],
   "wrong": "Collateral becomes hard or expensive to borrow, or balance sheet tightens at quarter- or year-end, with no change in rates.",
   "ask": "How does financing work change when clients need balance-sheet capacity around year-end?"
  },
  {
   "id": "sales",
   "name": "Institutional sales",
   "focus": "Core",
   "clients": "Every client type: the salesperson owns the relationship",
   "products": "All the desk's products, packaged as ideas",
   "revenue": "Client flow brought to the traders; the sales credit",
   "risks": "Reputation and conduct; no market risk of their own",
   "talk": "What clients are doing and why, the morning call",
   "tech": "Enough of every product to explain it in a minute",
   "prep": "A two-minute pitch to a named client type; turn a market move into a client call",
   "study": [
    "dealer-pnl",
    "order-to-settlement"
   ],
   "know": [
    "k-12-and-13-trade-ideas-and-client-communication",
    "k-1-market-structure-and-the-trading-floor"
   ],
   "markets": [
    [
     "Macro debate (practice)",
     "voice/macro"
    ]
   ],
   "wrong": "Sales credit is internal attribution. Client results, portfolio returns and fees are different quantities.",
   "ask": "Beyond sales credit, how is someone in sales judged?"
  },
  {
   "id": "macro",
   "name": "Macro investing",
   "focus": "Core",
   "clients": "The firm's own investors: pensions, endowments, sovereign funds",
   "products": "Any liquid market: rates, FX, equity indices, commodities",
   "revenue": "Investment returns; fees on assets",
   "risks": "Being wrong on a view; correlation between positions",
   "talk": "Cause and effect in the economy, policy, debt cycles, what is priced",
   "tech": "Reaction functions, data, the balance sheet, carry, cause-and-effect reasoning",
   "prep": "A written macro view with what would prove it wrong; a debate on an unfamiliar question",
   "study": [
    "reaction-functions",
    "data-release",
    "cpi-case",
    "balance-sheet",
    "fx-carry"
   ],
   "know": [
    "k-14-to-16-economic-cause-and-effect-written-views-and-debate",
    "k-3-macro-data-and-central-banks"
   ],
   "markets": [
    [
     "Global macro desk",
     "desks/macro"
    ],
    [
     "Macro debate (practice)",
     "voice/macro"
    ]
   ],
   "wrong": "A view with no stated reversal condition, or positions that look different but fail together.",
   "ask": "How does an investment idea become a position, and what evidence would make you reverse it?"
  }
 ],
 "prep": [
  {
   "id": "behavioral",
   "t": "Behavioral",
   "what": "Your story, why markets, why this firm, the story bank",
   "links": [
    [
     "Story bank",
     "recruiting.html#interviews/stories"
    ]
   ]
  },
  {
   "id": "awareness",
   "t": "Market awareness",
   "what": "What moved this week and why, with numbers",
   "links": [
    [
     "Market notes",
     "log.html#notes"
    ],
    [
     "Markets terminal",
     "markets.html#terminal"
    ]
   ]
  },
  {
   "id": "pitches",
   "t": "Trade pitches",
   "what": "One idea: the view, the trade, the catalyst, the risk and the stop",
   "know": "k-12-and-13-trade-ideas-and-client-communication"
  },
  {
   "id": "math",
   "t": "Mental math",
   "what": "Speed and accuracy under time pressure",
   "links": [
    [
     "Score log",
     "log.html#scores"
    ],
    [
     "Floor mental math",
     "markets.html#voice/math"
    ]
   ],
   "study": [
    "units",
    "fast-checks"
   ]
  },
  {
   "id": "probability",
   "t": "Probability",
   "what": "Expected value, conditional probability, betting games",
   "know": "k-11-probability-and-decision-making",
   "study": [
    "futures-probability"
   ]
  },
  {
   "id": "making",
   "t": "Market making",
   "what": "Two-way prices, inventory, adverse selection",
   "know": "k-9-market-making",
   "links": [
    [
     "Market making lab",
     "markets.html#labs/making"
    ]
   ],
   "study": [
    "dealer-pnl"
   ]
  },
  {
   "id": "fixed-income",
   "t": "Fixed income",
   "what": "Price and yield, DV01, the curve, swaps",
   "know": "k-4-rates-and-fixed-income",
   "study": [
    "price-and-yield",
    "dv01",
    "curve-risk",
    "swaps-real"
   ]
  },
  {
   "id": "fx",
   "t": "FX",
   "what": "Quotes, forwards, hedging, carry",
   "know": "k-5-fx",
   "study": [
    "fx-quotes",
    "fx-forwards",
    "fx-invoice",
    "fx-carry"
   ]
  },
  {
   "id": "credit",
   "t": "Credit",
   "what": "Spreads, recovery, CDS",
   "know": "k-6-credit",
   "study": [
    "credit-spread",
    "default-recovery",
    "cds-basis"
   ]
  },
  {
   "id": "options",
   "t": "Options",
   "what": "Payoffs, greeks, parity, hedging",
   "know": "k-7-options-and-derivatives",
   "links": [
    [
     "Options lab",
     "markets.html#labs/options"
    ]
   ]
  },
  {
   "id": "macro",
   "t": "Macro reasoning",
   "what": "Data, reaction functions, cause and effect",
   "know": "k-14-to-16-economic-cause-and-effect-written-views-and-debate",
   "study": [
    "reaction-functions",
    "data-release",
    "cpi-case"
   ]
  },
  {
   "id": "client",
   "t": "Client communication",
   "what": "Explaining a product or a move to a client in a minute",
   "know": "k-12-and-13-trade-ideas-and-client-communication"
  },
  {
   "id": "debate",
   "t": "Bridgewater-style debates",
   "what": "Holding and updating a view under challenge",
   "links": [
    [
     "Reasoning",
     "reasoning.html"
    ],
    [
     "Macro debate practice",
     "markets.html#voice/macro"
    ]
   ]
  }
 ],
 "summer": {
  "decision": "2027-01-31",
  "routes": [
   {
    "id": "id-banks",
    "t": "Indonesian bank treasury, global markets or institutional sales",
    "aim": "A summer role on a treasury, markets or institutional sales team at an Indonesian bank or securities firm",
    "leads": "Bank Mandiri (careers page and Future ME), other large Indonesian banks and securities firms",
    "needs": "A resume in English and Indonesian, transcript, references; some programs need active student status at an Indonesian university",
    "steps": [
     "List the banks and the teams you want",
     "Check each careers page and whether overseas students are taken",
     "Ask contacts for an introduction to a treasury or markets head"
    ]
   },
   {
    "id": "boutique",
    "t": "Boutique asset management or macro research",
    "aim": "Research support at a small asset manager or macro research firm, in Jakarta, Singapore or remotely",
    "leads": "Indonesian and Singapore asset managers; independent macro research firms",
    "needs": "A writing sample (a market note or the Indonesia research piece)",
    "steps": [
     "Shortlist ten firms",
     "Send a short note with one piece of your own writing",
     "Follow up after two weeks"
    ]
   },
   {
    "id": "cornell-research",
    "t": "Cornell undergraduate research",
    "aim": "Assist a Dyson or economics professor's research over the summer",
    "leads": "Office of Undergraduate Research; professors in Dyson and Economics. Most positions are not advertised: students usually ask researchers directly",
    "needs": "A short email with your interests and course work. Note: Rawlings funding cannot be used by freshmen for the summer after freshman year",
    "steps": [
     "Find three professors whose work is close to macro or markets",
     "Email each with a specific question about their work",
     "Ask about summer assistant roles in February"
    ],
    "src": [
     {
      "t": "Cornell Office of Undergraduate Research",
      "u": "https://undergraduateresearch.cornell.edu/research-opportunities/summer-opportunities"
     },
     {
      "t": "Duffield Engineering: how students find research",
      "u": "https://www.duffield.cornell.edu/undergraduate-research/research-opportunities/"
     },
     {
      "t": "Rawlings program requirements",
      "u": "https://experience.cornell.edu/opportunities/rawlings-cornell-presidential-research-scholars-rcprs-research-support-account-short/requirements"
     }
    ]
   },
   {
    "id": "independent",
    "t": "Independent applied macro research (fallback)",
    "aim": "Finish the Indonesia research piece and publish it, so the summer produces original work whatever else happens",
    "leads": "The roadmap below",
    "needs": "Public data, or anonymized data you are explicitly authorized to use",
    "steps": [
     "Follow the roadmap below",
     "Share drafts with one professor and one market contact",
     "Publish the final piece"
    ]
   }
  ],
  "research": {
   "q": "Under what conditions does rupiah depreciation outweigh the benefits of declining global oil prices for Indonesian fuel distributors?",
   "data": "Public sources: Bank Indonesia's JISDOR reference rate for USD/IDR, published since 20 May 2013 (so full months start in June 2013); Brent and refined-product prices from the US Energy Information Administration; published non-subsidized fuel prices; inflation from Statistics Indonesia (BPS). Align oil and FX by date before averaging: the monthly mean of daily products can differ from the product of two monthly means. Company data only if anonymized and explicitly authorized. Any earlier exchange-rate series is a different series: compare the overlap and disclose the break, never splice silently.",
   "steps": [
    {
     "id": "r1",
     "t": "Research question and hypotheses",
     "what": "Separate three questions: the rupiah value of an imported barrel, how much reaches retail prices, and what happens to a distributor's margin. Give each a hypothesis and the result that would prove it wrong",
     "due": "2027-01-31"
    },
    {
     "id": "r2",
     "t": "USD/IDR and oil price data",
     "what": "Daily JISDOR from June 2013 (first published 20 May 2013), Brent and a refined-product benchmark in dollars and rupiah, matched by date, and published fuel prices. A pre-2013 baseline needs a different series, with the break disclosed",
     "due": "2027-02-28"
    },
    {
     "id": "r3",
     "t": "Exchange-rate pass-through",
     "what": "Start from the identity: rupiah per barrel = dollars per barrel × rupiah per dollar. A 10% fall in oil with a 10% rise in USD/IDR gives 0.90 × 1.10 − 1 = −1%; it takes an 11.11% rise (1 ÷ 0.90 − 1) to offset the fall. Keep this identity apart from any estimate of how domestic prices respond",
     "due": "2027-03-31"
    },
    {
     "id": "r4",
     "t": "Inventory timing",
     "what": "Compare same-day, 30-day and 60-day lags from purchase to sale, and keep invoice date, currency fixing, payment and retail price reset apart",
     "due": "2027-04-15"
    },
    {
     "id": "r5",
     "t": "Contract structures",
     "what": "Compare a fixed fee per litre, delayed cost pass-through and an open price exposure. Use a refined-product benchmark where possible: Brent alone is only a proxy for crude cost",
     "due": "2027-04-30"
    },
    {
     "id": "r6",
     "t": "Working capital",
     "what": "Inventory and receivables less payables, in their currencies, with days outstanding and the cost of financing them. Funding needs can rise while margin per litre is unchanged",
     "due": "2027-06-15"
    },
    {
     "id": "r7",
     "t": "Sensitivity analysis",
     "what": "A grid of oil and USD/IDR moves. Label the break-even for the raw invoice separately from the point where a distributor's margin reaches zero, which needs the selling price, landed cost, freight, fees and other variable costs, and says which taxes and regulated parts pass through",
     "due": "2027-06-30"
    },
    {
     "id": "r8",
     "t": "Possible hedging mechanisms",
     "what": "Unhedged, partly hedged and matched scenarios against the same baseline, including forward points, timing, basis and cash settlement. Show what still moves after each hedge",
     "due": "2027-07-15"
    },
    {
     "id": "r9",
     "t": "Historical case studies",
     "what": "The 2015 to 2016 oil decline and the 2018 and 2022 dollar rallies over the same windows; 2013 only with a defensible baseline. Record at least one counterexample",
     "due": "2027-07-31"
    },
    {
     "id": "r10",
     "t": "Limitations",
     "what": "Fuel regulation, product mix, missing invoices, publication lags and common global drivers. Co-movement in history cannot by itself show cause",
     "due": "2027-08-10"
    },
    {
     "id": "r11",
     "t": "Final written research output",
     "what": "A paper of about 3,000 words, a one-page summary and a data dictionary, with three charts: indexed local cost, the oil and FX break-even curve, and lagged margin scenarios. One chart for a 60-second macro pitch, one for explaining it to a client",
     "due": "2027-08-31"
    }
   ],
   "src": [
    {
     "t": "Bank Indonesia: JISDOR published since 20 May 2013",
     "u": "https://www.bi.go.id/en/fungsi-utama/moneter/informasi-kurs/default.aspx",
     "kind": "official"
    },
    {
     "t": "US EIA petroleum prices",
     "u": "https://www.eia.gov/petroleum/prices/",
     "kind": "official"
    }
   ]
  }
 },
 "stories": [
  "Leadership",
  "Teamwork",
  "Failure",
  "Conflict",
  "Initiative",
  "Analysis under pressure",
  "Why markets",
  "Why this firm"
 ]
};
