import React from "react";
import LegalPage from "../components/LegalPage";
import { useSite, useCompanyName } from "../context/SiteContext";

/** Values every legal page needs, from Admin → Settings → Company & Legal. */
function useLegal() {
  const { settings } = useSite();
  const company = useCompanyName();
  const contact = settings.support_email ? `**${settings.support_email}**` : "the Contact page";
  const updated = settings.legal_updated_at
    ? new Date(settings.legal_updated_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
    : null;
  const officer = settings.grievance_officer_name || settings.grievance_officer_email
    ? [
        `**Grievance Officer:** ${settings.grievance_officer_name || "Grievance Officer"}`,
        settings.grievance_officer_email && `**Email:** ${settings.grievance_officer_email}`,
        settings.company_address && `**Address:** ${company}, ${settings.company_address.replace(/\n/g, ", ")}`,
      ].filter(Boolean)
    : [`Write to us through ${contact} with the subject "Grievance".`];
  const operator = settings.company_legal_name
    ? `JobPakdo.in ("JobPakdo", "we", "us") is operated by **${company}**${settings.company_address ? `, ${settings.company_address.replace(/\n/g, ", ")}` : ""}.`
    : `JobPakdo.in ("JobPakdo", "we", "us") is an online recruitment and professional networking platform.`;
  return { settings, company, contact, updated, officer, operator };
}

export function Terms() {
  const { contact, updated, officer, operator } = useLegal();
  return (
    <LegalPage
      title="Terms of Service"
      updated={updated}
      intro={`${operator} These Terms govern your use of the website and its services. By creating an account or using JobPakdo you agree to them. If you do not agree, please do not use the platform.`}
      sections={[
        { heading: "Who can use JobPakdo", body: [
          "You must be at least 18 years old and able to form a binding contract under Indian law.",
          "Employers must be authorised to recruit on behalf of the company they register and must give accurate company details. We may ask for proof before marking a company as Verified.",
        ] },
        { heading: "Your account", body: [
          "Keep your password secret and tell us immediately if you suspect someone else is using your account. You are responsible for activity on your account.",
          "You must confirm your email address before applying to jobs, posting jobs, posting in the feed or sending messages.",
        ] },
        { heading: "Rules for job posts", body: [
          "Job posts must describe a real vacancy with accurate role, location, pay and requirements. The following are not allowed:",
          { list: [
            "asking candidates for any fee, deposit or payment to apply, be interviewed or be hired;",
            "fake, misleading, pyramid-scheme or 'work from home' scams;",
            "discrimination based on religion, caste, gender, disability or any other ground prohibited by law;",
            "collecting candidates' personal data for purposes other than the advertised vacancy.",
          ] },
          "Job posts may be reviewed before or after they go live. We can edit the visibility of, pause or remove any post that breaks these rules.",
        ] },
        { heading: "Rules for everyone", body: [
          { list: [
            "Do not post false information, impersonate anyone, harass, threaten or spam other users.",
            "Do not upload malware or content that is obscene, defamatory, or infringes someone else's rights.",
            "Do not scrape, copy or resell data from JobPakdo, or try to get around our security or moderation.",
          ] },
          "You can report a job or post using the Report option; our team reviews reports.",
        ] },
        { heading: "Your content", body: [
          "You keep ownership of what you post — your profile, resume, posts and messages. You allow us to store, display and share that content as needed to run the service (for example, sharing your application with the employer you apply to).",
          "You confirm you have the right to share everything you upload.",
        ] },
        { heading: "Premium and Employer plans", body: [
          "Paid plans are shown on the Pricing page. Prices are in Indian Rupees and include GST. A plan starts when payment is confirmed and runs for the billing period you chose (monthly or yearly). An invoice is available in your account.",
          "Plans do not renew automatically. If you cancel, benefits stop immediately.",
          `Fees are generally non-refundable once the plan is active. If you were charged in error or could not use the service because of a fault on our side, contact us through ${contact} within 7 days and we will review it.`,
          "Premium does not guarantee a job, interview or any particular number of applicants.",
        ] },
        { heading: "Our role", body: [
          "JobPakdo is a platform that connects job seekers and employers. We are not a party to any employment agreement and do not guarantee that any job, candidate or employer is suitable, or that an application will succeed.",
          "Always use your own judgement. A genuine employer will never ask you to pay to get a job.",
        ] },
        { heading: "Suspension and termination", body: [
          "We may suspend or close accounts that break these Terms or the law, or that put other users at risk. You can delete your account at any time from Settings → Privacy.",
        ] },
        { heading: "Limitation of liability", body: [
          "The service is provided 'as is'. To the extent the law allows, we are not liable for indirect or consequential losses, or for the conduct of other users. Our total liability for any claim is limited to the amount you paid us in the 12 months before the claim.",
        ] },
        { heading: "Governing law", body: [
          "These Terms are governed by the laws of India. Courts at the place of our registered office have exclusive jurisdiction, subject to any consumer protection rights you have.",
        ] },
        { id: "grievance", heading: "Grievance redressal", body: [
          "In line with the Information Technology Act, 2000 and the rules made under it, you can raise a complaint about content or about how we handle your data with our Grievance Officer. We acknowledge complaints within 24 hours and aim to resolve them within 15 days.",
          { list: officer },
        ] },
        { heading: "Changes", body: [
          "We may update these Terms. If the change is significant we will tell you by email or on the website before it takes effect. Continuing to use JobPakdo after that means you accept the updated Terms.",
        ] },
      ]}
    />
  );
}

export function Privacy() {
  const { contact, updated, officer, operator } = useLegal();
  return (
    <LegalPage
      title="Privacy Policy"
      updated={updated}
      intro={`${operator} This policy explains what personal data we collect, why, who we share it with and the choices you have, in line with the Digital Personal Data Protection Act, 2023.`}
      sections={[
        { heading: "Data we collect", body: [
          { list: [
            "**Account details:** name, email, mobile number, password (stored only as a secure hash) and account type.",
            "**Profile details you add:** headline, city, experience level, about, skills, work history, education, certifications, projects, languages, links and profile photo.",
            "**Resume:** the file you upload, stored privately.",
            "**Activity:** applications and their status, saved jobs, followed companies, posts, comments, likes and messages. We record the account, action type and time for supported actions in the portal.",
            "**Employer details:** company name, website, industry, size, address, logo and the jobs you post.",
            "**Payments:** plan, amount, invoice and payment reference. Card, UPI and bank details are handled by Razorpay and never reach our servers.",
            "**Technical data:** IP address, browser type and request logs, used for security and to fix problems.",
          ] },
        ] },
        { heading: "Why we use it", body: [
          { list: [
            "to run your account and show your profile;",
            "to send your application to the employer you apply to and update you on its status;",
            "to email job alerts and summaries you have switched on (you can switch them off in Settings → Notifications);",
            "to email you for feedback about applying through JobPakdo if you opt in. You can change this choice in Settings → Notifications;",
            "to verify employers, moderate content and prevent fraud and abuse;",
            "to process payments and issue invoices;",
            "to comply with legal obligations.",
          ] },
          "We do not sell your personal data.",
        ] },
        { heading: "Who can see your data", body: [
          { list: [
            "**Employers you apply to** see your profile, contact details, cover note and resume.",
            "**Recruiters using candidate search** can find your profile and download your resume only if you turn on 'Make my resume visible to recruiters'. You can turn it off any time.",
            "**Other members** can see your public profile details and your feed posts and comments.",
            "**Service providers** who help us run JobPakdo — hosting, email delivery, payments (Razorpay), bot protection (Cloudflare Turnstile) and, only if you accept optional cookies, Google Analytics and Google AdSense. They may only use the data to provide their service to us.",
            "**Authorities**, when required by law.",
          ] },
        ] },
        { heading: "How long we keep it", body: [
          "We keep your data while your account is active. When you delete your account, your profile, resume, applications, posts and messages are deleted straight away. Invoices are kept for as long as tax law requires. Copies in server backups are kept for a limited period and then overwritten.",
        ] },
        { heading: "Your rights", body: [
          { list: [
            "**Access and download:** Settings → Privacy → Download my data gives you a copy of your data.",
            "**Correct:** edit your profile and account details at any time.",
            "**Delete:** Settings → Privacy → Delete account permanently removes your account.",
            "**Withdraw consent:** switch off emails in Settings → Notifications, or change your cookie choice.",
            "**Complain:** contact our Grievance Officer (below). You may also approach the Data Protection Board of India.",
          ] },
        ] },
        { heading: "Security", body: [
          "We use HTTPS encryption, hashed passwords, private storage for resumes, role-based access and rate limiting. No system is perfectly secure, so please use a strong, unique password.",
        ] },
        { heading: "Children", body: [
          "JobPakdo is for people aged 18 and above. We do not knowingly collect data from children. If you believe a child has created an account, contact us and we will delete it.",
        ] },
        { id: "grievance", heading: "Contact and Grievance Officer", body: [
          `Questions about this policy can be sent through ${contact}. Formal complaints go to our Grievance Officer:`,
          { list: officer },
        ] },
        { heading: "Changes", body: [
          "If we change this policy in a significant way we will tell you by email or on the website before it applies.",
        ] },
      ]}
    />
  );
}

export function Cookies() {
  const { updated } = useLegal();
  return (
    <LegalPage
      title="Cookie Policy"
      updated={updated}
      intro="This policy explains the cookies and similar browser storage JobPakdo uses."
      sections={[
        { heading: "Essential storage (always on)", body: [
          "These are needed for the website to work and cannot be switched off:",
          { list: [
            "**Sign-in token** — keeps you logged in (browser storage).",
            "**Cookie choice** — remembers whether you accepted optional cookies.",
            "**Dismissed announcements** — so you don't see the same banner twice.",
            "**Security check** — Cloudflare Turnstile may set a cookie on sign-up, contact and password-reset forms to block bots.",
          ] },
        ] },
        { heading: "Optional cookies (only with your consent)", body: [
          { list: [
            "**JobPakdo traffic analytics** — uses a random browser identifier to estimate unique visitors and count page views. Traffic reports group views by page and are available to super admins.",
            "**Google Analytics** — helps us understand which pages are used, with IP anonymisation.",
            "**Google AdSense** — shows advertising and may personalise it based on your browsing.",
          ] },
          "These load only after you click 'Accept all' on the cookie banner. If you choose 'Essential only', they are never loaded.",
        ] },
        { heading: "Payments", body: [
          "When you pay for a plan, Razorpay's checkout may set its own cookies to process the payment securely.",
        ] },
        { heading: "Changing your choice", body: [
          "Clear this site's cookies and storage in your browser settings; the banner will ask you again on your next visit. You can also block cookies in your browser, but signing in will not work without essential storage.",
        ] },
      ]}
    />
  );
}
