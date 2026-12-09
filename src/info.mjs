import { emptyState, btn, esc, sectionTitle, option, closed, prettyDate, url, listingPhoto, publicListing, resourceLinks, campusPhoto, campusCredit, sourceReviewLabel } from "./catalog.mjs";
export const field = (
  label,
  name,
  value = "",
  type = "text",
  required = true,
) =>
  `<label>${esc(label)}<input name="${name}" type="${type}" maxlength="160" ${required ? "required" : ""} value="${esc(value)}"></label>`;
export const area = (label, name, value = "") =>
  `<label>${esc(label)}<textarea name="${name}" required maxlength="1800" rows="3">${esc(value)}</textarea></label>`;
export function info(page, s) {
  if (["dashboard","applications"].includes(page)) return `<section class="wrap page">${sectionTitle("Online edition", "Your student space")}<p>Use the Supabase-connected version for the student dashboard and application history.</p>${btn("explore.html","Browse opportunities")}</section>`;
  let body = "";
  if (page === "about")
    body = `<div class="about-hero"><div><p class="eyebrow">From students, for students</p><h1>Opportunity should be easier to find.</h1><p class="lead">We’re a group of Computer Science students from Quezon City University, section SBCS1A. We created AppliKado as an academic project, inspired by a challenge we understand as students ourselves: finding opportunities beyond the classroom.</p><p>From scholarships and internships to competitions, webinars and free courses, valuable opportunities are often scattered across different websites and social media posts. AppliKado brings them together in one place so students can spend less time searching and more time preparing for what comes next.</p><div class="actions">${btn("explore.html", "Explore opportunities")}<a class="secondary-button" href="resources.html">Student resources <span class="arrow" aria-hidden="true"></span></a></div></div><figure class="about-image">${campusPhoto("qcu",true)}${campusCredit("qcu")}</figure></div>
    <div class="about-team"><div><p class="eyebrow">The people behind AppliKado</p><h2>Built at QCU.</h2><p>Quezon City University · BS Computer Science · SBCS1A</p></div><p>As a team, we wanted to use what we are learning in computer science to build something meaningful for fellow Filipino students. AppliKado is our way of turning classroom knowledge into a practical idea that supports student growth, access to information and career readiness.</p></div>
    <section class="about-purpose"><p class="eyebrow">Our purpose</p><h2>Make opportunities easier to discover and pursue.</h2><p>AppliKado is a centralized opportunity discovery and content management platform for Filipino students. We connect students with scholarships, internships, competitions, webinars and skills development programs, and help them prepare for their next step.</p><div class="about-mission-grid"><article><h3>Our mission</h3><p>Make educational and career development opportunities more accessible, organized and easier to pursue.</p></article><article><h3>Our vision</h3><p>Become a trusted student-centered platform that bridges the information gap between Filipino students and opportunities for academic growth, career development and personal success.</p></article></div><h3>How AppliKado helps</h3><ol class="about-journey">${[["Discover","Explore the directory and official resources."],["Match","Find relevant opportunities using AppliMatch."],["Organize","Save listings and track application deadlines."],["Prepare","Use checklists, résumé tools and student guides."],["Pursue","Visit official organizer websites to apply."]].map(([title,desc],i)=>`<li><span class="guide-no">0${i+1}</span><h4>${title}</h4><p>${desc}</p></li>`).join("")}</ol><h3>Built to manage information responsibly</h3><p>Authorized editors use the CMS to review sources, manage listings and media, publish updates and keep the directory organized. AppliMatch measures relevance, not eligibility or acceptance. Actual applications are handled by the organizers; classroom practice submissions remain within AppliKado.</p><div class="actions">${btn("explore.html","Discover opportunities")}<a class="secondary-button" href="/match">Try AppliMatch <span class="arrow" aria-hidden="true"></span></a></div></section>
    <section class="about-values"><p class="eyebrow">What drives us</p><h2>Small steps. Bigger possibilities.</h2><div class="guide-grid"><article><span class="guide-no">01</span><h3>Access</h3><p>Make opportunities easier to discover, regardless of a student’s background or connections.</p></article><article><span class="guide-no">02</span><h3>Confidence</h3><p>Help students understand eligibility, requirements and deadlines before taking the next step.</p></article><article><span class="guide-no">03</span><h3>Growth</h3><p>Encourage students to explore new interests, develop skills and build experience beyond the classroom.</p></article></div></section>
    <aside class="project-note"><h2>About this academic project</h2><p>Independent student project; no affiliation with or endorsement by listed organizers is implied. <a href="/credits">Copyright & media credits</a>.</p><p>AppliKado is a student-developed academic demonstration, not an official QCU service or a partner of the organizations shown. Our directory links to real public announcements and program websites. We are independent of the listed organizers. Unsourced legacy or editorial entries may be fictional; check the source status before applying. Practice applications are not sent to real organizations. Stock photography is illustrative and does not depict the project team. <a href="https://quezoncity.gov.ph/departments/quezon-city-university/" target="_blank" rel="noopener noreferrer">Learn about Quezon City University</a>. ${s.online?"The editorial team manages the shared directory.":"The offline edition stores demonstration changes in your browser."}</p><a class="textlink" href="contact.html">Share feedback with the team <span class="arrow" aria-hidden="true"></span></a></aside>`;
  if (page === "resources")
    body = `${sectionTitle("Student toolkit", "Prepare for your next opportunity.")}<p class="lead">A practical guide for Filipino students applying for scholarships, internships and other learning experiences.</p><div class="guide-grid resource-grid">${[
      ["01","Build your first résumé","Keep it to one page if possible. Include your education, relevant skills, class projects, achievements and a professional email address. Tailor it to the opportunity."],
      ["02","Prepare your requirements","Read the eligibility criteria first. Prepare your résumé, portfolio, certificate of enrollment or grades when requested. For financial aid, ask your school which proof of income or residency is accepted. Submit sensitive records only through the organizer’s verified channel."],
      ["03","Write a strong application","Explain why you are interested, what you can contribute and what you hope to learn. Use specific examples from class, projects or volunteer work."],
      ["04","Prepare for an interview","Research the organizer, practise introducing yourself, and prepare examples of your teamwork, problem-solving and willingness to learn."],
      ["05","Organize your deadlines","Set aside time before the closing date to complete requirements, review your answers and submit. Check the deadlines page for upcoming listings."],
      ["06","Verify before applying","Check the organizer’s official website and confirm the exact closing time. Be cautious of requests for advance fees, passwords, OTPs or ID scans through personal messaging accounts. Ask your campus guidance, scholarship or internship office if unsure."]
    ].map(([n,t,d])=>`<article><span class="guide-no">${n}</span><h2>${t}</h2><p>${d}</p></article>`).join("")}</div><div class="project-note"><h2>Application checklist</h2><ul class="guide-checklist"><li>Confirm eligibility and requirements.</li><li>Prepare and proofread your documents.</li><li>Verify the organizer and application channel.</li><li>Submit before the deadline and keep a copy.</li></ul><div class="actions project-actions">${btn("deadlines.html","View upcoming deadlines")}<a class="secondary-button" href="/toolkit">Open application toolkit <span class="arrow" aria-hidden="true"></span></a></div></div>${resourceLinks()}<aside class="project-note"><h2>Photograph credits</h2>${campusCredit("qcu")}${campusCredit("benilde")}${campusCredit("sanjuan")}</aside>`;
  if (page === "deadlines") body=deadlineContent(s);
  if (page === "faq")
    body = sectionTitle("Student guide", "Frequently asked questions") + [
      ["What is AppliKado?","A student-developed academic opportunity directory by QCU Computer Science students, section SBCS1A."],
      ["Do I need an account?","Anyone can browse opportunities and resources. Sign in or create an account to save listings, submit practice applications or contact the editorial team."],
      ["Are these real opportunities?","Source-linked listings are based on public announcements. Check the source and its date; unsourced entries may be fictional. Practice applications do not reach organizers. Use the official application channel."],
      ["Where is my shortlist stored?",s.online?"Your shortlist is linked to your account and available when you sign in on another device.":"Your demo persona’s shortlist is stored in this browser."],
      ["How do deadlines work?","The calendar uses published deadline dates. Exact cutoff times and early closure may differ; confirm them with the organizer. Programs without announced deadlines are listed as resources."],
      ["Who can publish an opportunity?",s.online?"Only authorized active editors can create, edit and publish listings.":"The editor demo persona can manage listings in this browser."],
      ["How can I share feedback?","Use the Contact page to send a message to the editorial team after signing in."]
    ].map(([q,a])=>`<details class="question"><summary>${q}</summary><p>${a}</p></details>`).join("");
  if (page === "contact")
    body =
      sectionTitle("Contact", "Leave a demo message.") +
      `<p>Try the contact workflow using fictional details. An editor can review your message in this browser. No email is sent.</p><form class="stack" id="contact">${field("Demo nickname", "name")}${field("Subject", "title")}${area("Message", "message")}<button class="button">Save demo message</button></form>`;
  if (page === "register")
    body =
      sectionTitle("Demo registration", "Create a student persona.") +
      `<p>Use a made-up nickname. Your demo profile exists only in this browser.</p><form class="stack" id="register">${field("Demo nickname", "name")}<button class="button">Create demo profile</button></form><p><a href="login.html">Choose an existing persona</a></p>`;
  if (page === "login") {
    body =
      sectionTitle("Demo login", "Choose a persona.") +
      `<p>Student and editor roles simulate classroom workflows. Anyone using this browser can switch roles.</p>`;
    if (s.session)
      body += `<p>Current persona: <strong>${esc(s.users.get(s.session).name)}</strong>. <button data-logout>Sign out</button></p>`;
    body += `<form class="stack" id="login"><label>Demo persona<select name="persona">${[
      ...s.users.values(),
    ]
      .filter((p) => p.active)
      .map((p) => option(p.id, p.name + " · " + p.role, s.session))
      .join(
        "",
      )}</select></label><button class="button">Enter demo</button></form><p><a href="register.html">Create a student persona</a></p>`;
  }
  return `<section class="wrap page prose">${body}</section>`;
}

export function upcomingRows(rows){return rows.filter(r=>publicListing(r)&&!closed(r.deadline)).sort((a,b)=>a.deadline.localeCompare(b.deadline)||a.title.localeCompare(b.title));}
export function deadlineContent(s){
 const rows=upcomingRows(s.rows||[]),groups=new Map();
 for(const r of rows){const key=r.deadline.slice(0,7);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
 const content=s.loading?'<div class="deadline-loading" role="status">Loading upcoming deadlines…</div>':rows.length?[...groups].map(([month,items])=>`<section class="deadline-group"><h2>${new Intl.DateTimeFormat("en-PH",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(month+"-01T00:00:00Z"))}</h2><div class="deadline-list">${items.map(r=>`<article class="deadline-item"><div class="deadline-date"><strong>${esc(r.deadline.slice(-2))}</strong><span>${esc(prettyDate(r.deadline))}</span></div><div class="deadline-photo">${listingPhoto(r,"")}</div><div><p class="label">${esc(r.category)} · ${esc(r.organization)}</p><h3><a href="${url(r.id)}">${esc(r.title)}</a></h3><p>${esc(r.location)}</p><small class="listing-source-status">${esc(sourceReviewLabel(r))}</small></div><a class="deadline-link" href="${url(r.id)}">View details <span class="arrow" aria-hidden="true"></span></a></article>`).join("")}</div></section>`).join(""):emptyState('No upcoming deadlines yet.','Check back as new opportunities are published.','explore.html','Explore all listings','calendar');
 return sectionTitle("Plan ahead","Upcoming deadlines")+'<p class="lead">Keep track of open opportunities, ordered by closing date. Dates are shown for planning; verify exact cutoff times with organizers.</p><div class="deadline-summary"><span>'+ (s.loading?"Checking the directory…":rows.length+" open "+(rows.length===1?"opportunity":"opportunities"))+'</span><a href="resources.html">Application tips <span class="arrow" aria-hidden="true"></span></a><a href="/calendar">Calendar view <span class="arrow" aria-hidden="true"></span></a></div><div id="deadline-results" aria-busy="'+Boolean(s.loading)+'">'+content+'</div>';
}
