# SkillBridge — Complete Project Idea and Functional Specification

## 1. Project Overview

**Project Name:** SkillBridge  
**Course:** Artificial Intelligence  
**Institution:** University of Lahore  
**Project Type:** AI-powered university skill marketplace  
**Tagline:** Where Skills Meet Opportunities.

SkillBridge is an AI-powered platform that connects people who have useful skills with people who need those skills for university projects, freelance-style tasks, society activities and collaborative work.

The platform provides a structured way for students and faculty to discover talent within the University of Lahore community.

Instead of relying on random WhatsApp groups or personal contacts, users can create profiles, demonstrate their abilities and discover suitable collaborators.

## 2. Problem Statement

Students and faculty often need people with specific technical, creative or professional skills to complete small projects and tasks. However, they may not know who possesses those skills or how to evaluate their suitability.

At the same time, people with useful skills may struggle to find opportunities to apply and demonstrate their abilities.

SkillBridge addresses this gap through a university-only skill discovery, assessment and matching platform.

## 3. Main Objectives

1. Create a university-restricted platform for skill discovery.
2. Connect skill providers with people seeking assistance.
3. Analyse CVs and portfolio evidence using AI.
4. Rank users based on relevant skills and supporting evidence.
5. Match project requirements with suitable providers.
6. Allow users to manage availability and contact preferences.
7. Provide a straightforward onboarding experience.

## 4. User Roles

The platform supports two primary roles.

### A. Skill Provider

A person who offers skills and wants to work on projects or tasks.

They can:
- Register using an eligible UOL email address.
- Create a professional profile.
- Add skills and proficiency levels.
- Upload a CV.
- Submit portfolio and project links.
- Set availability.
- Choose preferred contact methods.
- View their AI-generated skill assessment and rankings.
- Receive relevant project opportunities.

### B. Skill Seeker

A person who needs someone with particular skills.

They can:
- Register using an eligible UOL email address.
- Describe a project or task.
- Select required skills.
- Set deadlines and requirements.
- Search for relevant providers.
- View AI-generated recommendations.
- Compare provider evidence and availability.
- Contact suitable people using their permitted contact methods.

A user can act as both a provider and a seeker.

## 5. University Email Eligibility and Onboarding

Registration must only accept University of Lahore email addresses.

### Email validation rule

Accept:
- `name@uol.edu.pk`
- `name@student.uol.edu.pk`
- `name@faculty.uol.edu.pk`
- Other valid addresses whose domain is `uol.edu.pk` or ends with `.uol.edu.pk`.

Reject:
- `name@gmail.com`
- `name@yahoo.com`
- Other external email domains.

Implement domain validation on the backend, not only in the frontend.

Use a proper email parser and case-insensitive domain comparison. The accepted domain must be exactly `uol.edu.pk` or a subdomain ending in `.uol.edu.pk`.

### Verification

After domain validation:
1. Ask the user to register.
2. Send an email verification code when email delivery is configured.
3. Verify the code before activating the account.
4. Complete the user profile.

For a local demonstration, provide a clearly identified development verification mode if SMTP is unavailable. Do not claim real email verification when it is simulated.

### Onboarding fields

- Full name.
- University email.
- Department.
- Student or faculty designation.
- Short professional introduction.
- Skills offered.
- Skill proficiency.
- CV upload.
- Portfolio links.
- Availability.
- Preferred contact method.
- Contact details with visibility consent.

## 6. Skill Management

Users can add multiple skills.

Examples:
- C++.
- Python.
- HTML.
- CSS.
- JavaScript.
- React.
- UI/UX Design.
- Graphic Design.
- Video Editing.
- Content Writing.
- Data Analysis.
- Embedded Systems.
- Digital Marketing.

Each skill should contain:
- Skill name.
- Proficiency level: Beginner, Intermediate or Advanced.
- Experience description.
- Related project links.
- Evidence status.

Allow users to add, update and remove skills.

## 7. CV Analysis AI Agent

This is one of the main AI features of SkillBridge.

When a user uploads a CV:

1. Extract text from supported PDF or DOCX documents.
2. Identify listed technical and professional skills.
3. Identify projects and experience.
4. Identify certifications and education claims.
5. Compare the extracted information with the skills declared in the profile.
6. Compare relevant claims with submitted portfolio evidence.
7. Generate a structured assessment.

### Example

A user declares:
- Advanced JavaScript.
- Advanced React.
- Three years of web development.

Their CV contains:
- HTML and CSS projects.
- A JavaScript project.
- No visible React project or supporting experience.

The AI should flag that the advanced React claim has limited supporting evidence.

### Assessment categories

- Supported claim.
- Partially supported claim.
- Insufficient evidence.
- Inconsistent information.
- Unable to verify.

The AI must not automatically declare a user dishonest or fraudulent. Missing evidence is not proof of a false claim.

Display the findings to the user in a transparent and respectful manner. Allow users to correct their profile or add evidence.

## 8. Portfolio Link Collection and Analysis

During onboarding, ask users to provide at least one relevant project or portfolio link when available.

Accepted examples:
- GitHub repositories.
- Personal portfolio websites.
- Behance.
- Dribbble.
- LinkedIn.
- Public project demonstrations.
- Other publicly accessible project URLs.

The system should:
1. Store the submitted URLs.
2. Validate URL format.
3. Attempt to inspect publicly accessible pages where technically possible.
4. Extract relevant project descriptions and evidence.
5. Associate evidence with declared skills.
6. Display an evidence summary.

Do not assume that a URL is genuine proof simply because it opens. If a website blocks access, show an unavailable or uninspected status rather than treating it as negative proof.

Never ask users to submit passwords or private account credentials.

## 9. AI Ranking and Skill Assessment Agent

SkillBridge must rank all registered skill providers.

The AI ranking system should provide:
- Overall profile score.
- Individual skill scores.
- Skill-specific ranking.
- Project-specific matching score.
- Evidence-based explanations.

### Suggested initial scoring model

Use a transparent weighted scoring approach:

| Factor | Weight |
|---|---:|
| Required skill match and proficiency | 35% |
| Portfolio and project evidence | 25% |
| CV and experience evidence | 15% |
| Completed project feedback | 15% |
| Availability compatibility | 10% |
| Total | 100% |

Treat these as initial configurable weights, not scientifically validated measures.

Do not punish new users unfairly when they have no project feedback. Use a neutral or unavailable feedback component until sufficient evidence exists.

### Ranking behaviour

- Rank users overall using the available profile score.
- Provide separate rankings for individual skills.
- Calculate a separate project-specific match score for every task.
- Recalculate rankings when profiles, evidence, feedback or availability change.
- Show score explanations.
- Use consistent scoring rules.
- Do not use protected or irrelevant personal characteristics in ranking.

Example display:

**JavaScript Skill Ranking**

1. User A — 92/100
2. User B — 86/100
3. User C — 78/100

These scores are illustrative. Actual rankings must come from stored profiles and the scoring algorithm.

AI may interpret evidence, but final numerical ranking should use a consistent backend scoring formula rather than unpredictable free-form model output.

## 10. AI Project Matching Agent

A skill seeker creates a task.

Example:

**Project:** University Society Website  
**Required skills:** HTML, CSS, JavaScript  
**Deadline:** 10 days  
**Description:** Build a responsive website for a university society.

The AI matching process should:
1. Extract required skills from the task description.
2. Identify relevant provider profiles.
3. Compare required skills with declared skills.
4. Examine CV and portfolio evidence.
5. Check availability.
6. Calculate project-specific match scores.
7. Return an ordered list of suitable providers.
8. Explain why each provider matches.

Example explanation:

"Recommended because the provider has strong JavaScript and CSS evidence, relevant website projects and availability during the requested period."

The system must never invent projects, qualifications or experience.

## 11. Availability Management

Users can select:
- Available.
- Busy.
- Unavailable.

Optionally allow users to define:
- Available days.
- Available time slots.
- Expected response time.
- Preferred project duration.

Availability should be visible to other authenticated users according to profile privacy settings.

## 12. Contact System

Each user controls how others can contact them.

Possible methods:
- University email.
- Phone number.
- Portfolio contact link.
- Other selected contact methods.

The profile owner must explicitly choose which contact details are visible.

Never expose private phone numbers or email addresses without consent.

Provide a clear Contact button and display the selected contact options.

## 13. Main Application Pages

### Landing Page
- SkillBridge introduction.
- Join SkillBridge.
- Explore talent.
- How it works.
- Featured skill categories.

### Registration and Login
- UOL email validation.
- Verification.
- Secure login.
- Password handling.

### Onboarding
- Personal information.
- Department.
- Skills.
- CV upload.
- Portfolio.
- Availability.
- Contact preferences.

### User Dashboard
- Welcome message.
- Profile completion.
- AI ranking.
- Skill assessment.
- Recommended projects.
- Suggested collaborators.
- Availability.

### Discover Talent
- Search providers.
- Filter by skill.
- Filter by department.
- Filter by availability.
- Sort by ranking.
- View detailed profiles.

### Provider Profile
- Introduction.
- Skills.
- Proficiency.
- CV evidence.
- Portfolio.
- Ranking.
- Availability.
- Contact options.

### Post a Task
- Task title.
- Description.
- Required skills.
- Deadline.
- Availability requirement.
- Publish task.

### AI Matching Results
- Recommended providers.
- Match score.
- Evidence explanation.
- Skill comparison.
- Availability.
- Contact action.

### Profile and Settings
- Edit personal information.
- Manage skills.
- Update portfolio.
- Replace CV.
- Change availability.
- Control contact visibility.

## 14. AI API Integration

Use Grok through the official xAI API for AI-assisted functionality.

Keep all AI API calls on the backend. Never expose API keys in browser code.

Use environment variables:
- `XAI_API_KEY`
- `GEMINI_API_KEY` (optional secondary provider)
- `GEMINI_API_KEY_2` (optional additional configured key)
- Other required configuration values.

Implement an AI provider abstraction:
1. Try the configured primary provider.
2. If a transient provider error occurs, retry with a limited backoff.
3. If the primary provider is unavailable or its quota is exhausted, switch to a separately configured secondary provider when available.
4. If all providers fail, return a useful error and allow non-AI features to continue.

Do not repeatedly rotate API keys to bypass provider quotas or rate limits. Respect provider limits and billing rules. Keys belonging to the same account may share the same quota.

AI tasks include:
- CV information extraction.
- Skill identification.
- Evidence comparison.
- Project requirement extraction.
- Provider recommendation explanations.

Return structured JSON from AI tasks and validate the response before storing it.

## 15. Security and Privacy

- Protect backend routes.
- Validate all user input on the server.
- Hash passwords securely.
- Store API keys in `.env`.
- Never commit `.env` to GitHub.
- Include `.env.example` with placeholder values only.
- Store CV files privately.
- Restrict file types and file sizes.
- Avoid exposing personal contact information without permission.
- Ensure users can edit and delete their profiles.
- Validate portfolio URLs and protect against unsafe server-side URL requests.
- Keep AI outputs separate from verified facts.

## 16. Suggested Technical Architecture

Build a complete local web application with:

- Frontend: Next.js with TypeScript.
- Styling: Tailwind CSS and reusable UI components.
- Backend: Next.js server-side API routes.
- Database: SQLite with Prisma for a simple local demonstration.
- Authentication: Secure session-based authentication.
- File processing: PDF and DOCX text extraction.
- AI integration: Backend provider abstraction using Grok and an optional Gemini fallback.
- Validation: Zod or an equivalent validation library.

Choose compatible, maintained package versions. Keep the architecture simple and runnable on a Windows development machine.

Do not create unnecessary microservices.

## 17. Core Database Entities

Create appropriate database models for:

- User.
- Skill.
- UserSkill.
- PortfolioLink.
- CVDocument.
- CVAssessment.
- EvidenceItem.
- Task.
- TaskRequiredSkill.
- MatchResult.
- Availability.
- ContactPreference.
- ProjectFeedback.
- Notification.

Use appropriate relations, timestamps and ownership checks.

## 18. Demonstration Requirements

The project must run locally and demonstrate a complete working flow.

Seed realistic demonstration accounts using clearly fictional names and non-sensitive sample data.

The demo should show:

1. A user registering with a valid UOL-domain address.
2. An external email being rejected.
3. Profile onboarding.
4. Adding multiple skills.
5. Uploading a sample CV.
6. AI extracting and assessing skills.
7. Adding portfolio links.
8. Displaying evidence assessments.
9. Ranking multiple providers.
10. Creating a task.
11. Receiving AI-assisted provider recommendations.
12. Checking availability.
13. Viewing contact options.

Provide sample users, tasks and portfolio examples so the demonstration does not depend on multiple real users registering.

Use a clearly marked development verification mode when actual email delivery is not configured.

## 19. Development and Delivery Requirements

Create:
- Complete source code.
- Database schema and migrations.
- Seed script.
- `.env.example`.
- `.gitignore`.
- README.md.
- Setup instructions.
- API documentation.
- Error handling.
- Demo data.
- A functional local application.

The final application must start using a documented command and run on localhost.

Do not claim that an API, email service, verification process or AI feature works unless it has been tested.

Do not push to GitHub or expose the repository until the owner has reviewed the completed changes.

## 20. Project Acceptance Criteria

The project is considered ready for demonstration when:

1. The application runs locally without startup errors.
2. Registration rejects external email domains.
3. Valid UOL-domain registration works.
4. Users can complete onboarding.
5. Users can add skills and portfolio links.
6. CV upload and text extraction work.
7. AI assessment produces structured results.
8. Ranking is calculated consistently and explained.
9. Users can create tasks.
10. Matching produces relevant recommendations.
11. Availability is displayed correctly.
12. Contact visibility respects user preferences.
13. API secrets remain server-side.
14. The interface follows `design.md`.
15. README instructions allow the project to be run locally.