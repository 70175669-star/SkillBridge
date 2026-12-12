# SkillBridge — Design System

## 1. Product Identity

**Product:** SkillBridge  
**Tagline:** Where Skills Meet Opportunities.  
**Category:** University Skill Marketplace and AI Matching Platform  
**Primary Audience:** University of Lahore students and faculty.

SkillBridge should feel like a modern professional networking and talent-discovery platform. Its visual direction should take inspiration from professional networking products, with a clean layout, trustworthy interface, strong typography, meaningful whitespace and structured profile cards.

Do not copy LinkedIn's logo, exact page layouts, illustrations, assets or proprietary identity. Create an original SkillBridge visual identity.

## 2. Design Direction

- Professional, modern, trustworthy and welcoming.
- Clean white and light-neutral surfaces.
- Blue-teal accents to communicate trust and collaboration.
- Clear visual hierarchy and readable typography.
- Structured profile cards with visible skills and evidence.
- Subtle shadows, thin borders and rounded corners.
- Avoid excessive gradients, glowing effects, glassmorphism and decorative AI-generated visuals.
- Avoid generic AI landing-page layouts and repetitive oversized rounded cards.
- Use purposeful icons and realistic product content.

## 3. Colour Palette

Use the following original SkillBridge palette:

| Role | Colour | Hex |
|---|---|---|
| Primary | Deep professional teal-blue | #176B87 |
| Primary hover | Dark teal-blue | #11566E |
| Secondary | Muted blue | #527C96 |
| Accent | Soft cyan | #D9EEF2 |
| Main background | Light cool grey | #F4F7F9 |
| Surface | White | #FFFFFF |
| Main text | Deep charcoal | #202B33 |
| Secondary text | Slate grey | #667784 |
| Border | Light grey-blue | #DCE4E9 |
| Success | Green | #21865A |
| Warning | Amber | #C58B25 |
| Error | Muted red | #C44D4D |

Use the primary colour for main actions, links and selected navigation states. Use accent colours sparingly for status indicators and supporting information.

## 4. Typography

Use **Inter** as the primary font, with a sans-serif fallback.

- Page headings: 28–34px, semibold.
- Section headings: 20–24px, semibold.
- Card headings: 16–18px, semibold.
- Body text: 14–16px, regular.
- Supporting text: 12–13px.
- Buttons: 14px, medium.

Maintain readable line-height and consistent text hierarchy.

## 5. Layout and Navigation

Use a responsive desktop-first application with mobile support.

### Public navigation
- SkillBridge logo and name.
- Explore Skills.
- How It Works.
- Sign In.
- Join SkillBridge.

### Authenticated navigation
- Dashboard.
- Discover Talent.
- Find Opportunities.
- My Profile.
- Notifications.
- Account menu.

Use a clean top navigation bar. The authenticated dashboard may use a compact left sidebar on desktop and a responsive navigation menu on smaller screens.

## 6. Main Pages

### Landing Page
- Clear headline: "Find the skills. Build something great."
- Supporting description explaining the university skill network.
- Primary CTA: Join SkillBridge.
- Secondary CTA: Explore Talent.
- How It Works section.
- Featured skill categories.
- Example talent profiles.
- Trust and university eligibility section.

### Registration and Onboarding
- University email field.
- Password and confirmation.
- Account verification state.
- Full name and profile image.
- Department and role.
- Skills offered.
- Skill proficiency.
- Portfolio links.
- CV upload.
- Availability.
- Preferred contact method.

Use a clear step-by-step onboarding flow with progress indication.

### Dashboard
- Welcome message.
- Profile completion.
- AI skill ranking summary.
- Suggested collaborators.
- Recent opportunities.
- Availability status.
- Notifications.

### Discover Talent
- Search bar.
- Skill filters.
- Department filters.
- Availability filters.
- Ranking and relevance indicators.
- Provider profile cards.

Each profile card should show:
- Profile image or initials.
- Name and department.
- Main skills.
- Evidence indicators.
- Availability.
- Skill-specific ranking.
- View Profile action.

### Provider Profile
- Personal introduction.
- Skills and proficiency levels.
- Portfolio links.
- CV evidence summary.
- AI assessment breakdown.
- Availability.
- Contact preferences.
- Ratings or project feedback when available.

### Post a Task
- Task title.
- Description.
- Required skills.
- Expected deliverables.
- Deadline.
- Availability preference.
- Contact preference.

### AI Matching Results
- Matching providers.
- Match score.
- Required versus available skills.
- Evidence supporting the match.
- Availability compatibility.
- Explanation of ranking.

### Settings
- Profile editing.
- Contact visibility.
- Availability management.
- Account settings.

## 7. Components

Create reusable components:

- PrimaryButton
- SecondaryButton
- FormInput
- SkillBadge
- SkillLevelIndicator
- ProfileCard
- RankingBadge
- EvidenceIndicator
- AvailabilityStatus
- PortfolioLink
- TaskCard
- SearchFilter
- NotificationItem
- EmptyState
- LoadingState
- ErrorState
- ConfirmationDialog

## 8. Ranking Visualisation

Display ranking as an explainable score rather than an unexplained badge.

Show:
- Overall score.
- Skill-specific score.
- Portfolio evidence.
- CV evidence.
- Relevant experience.
- Availability compatibility.

Use clear labels such as:
- Strong evidence.
- Partially supported.
- Not yet verified.

Never visually label a person as fraudulent based only on missing evidence.

## 9. Interaction and Feedback

- Buttons must have hover, focus, active and disabled states.
- Forms must show useful validation messages.
- Loading states should appear during AI analysis.
- Show success and error notifications.
- Confirm important destructive actions.
- Use meaningful empty states.
- Keep navigation predictable.
- Make the interface keyboard accessible.

## 10. Visual Quality Requirements

The result must look like a carefully designed real product, not a generic generated template.

- Use consistent spacing and alignment.
- Keep card layouts varied according to their content.
- Avoid excessive pill-shaped buttons.
- Use realistic example data.
- Use subtle transitions only where they improve usability.
- Avoid unnecessary decorative illustrations.
- Do not use fake logos or copied brand assets.
- Make the dashboard information-dense but easy to scan.

## 11. Responsive Behaviour

- Desktop: full navigation and multi-column dashboards.
- Tablet: compact navigation and flexible grids.
- Mobile: stacked cards, compact navigation and readable forms.
- Prevent horizontal overflow.
- Maintain usable button sizes and accessible text.

## 12. Design Acceptance Criteria

The completed interface must:
1. Use the SkillBridge colour palette consistently.
2. Have a cohesive professional identity.
3. Provide complete navigation between major pages.
4. Display realistic user profiles and skill data.
5. Include loading, error and empty states.
6. Be responsive.
7. Avoid visual imitation of LinkedIn.
8. Feel polished, credible and suitable for a university project demonstration.