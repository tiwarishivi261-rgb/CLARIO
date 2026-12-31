export interface SamplePrompt {
  id: string;
  label: string;
  summary: string;
  text: string;
  suggestedFollowUp: string;
}

/**
 * Starter client email/message examples to help users test live Gemini analysis.
 * Clicking a starter only fills the input box — all results come from live AI analysis.
 */
export const SAMPLE_REQUESTS: SamplePrompt[] = [
  {
    id: 'bakery-site',
    label: 'Vague Bakery Redesign',
    summary: 'Classic client email with conflicting budget mentions and vague design terms.',
    text: `Hi! We run a neighborhood sourdough bakery and need a modern, attractive, user-friendly website as soon as possible. Customers should be able to browse our menu and maybe order cakes online, plus a simple contact form. We want it to feel warm, clean, and fast on mobile. Earlier our partner mentioned a $2,500 budget, though I think we could stretch to $5,000 if it includes online payments. We'll send photos later once we find our old drive folder. No need for a complicated backend—just a simple static site, but we also need customer login accounts and order tracking.`,
    suggestedFollowUp: `Hi, thanks for the clear questions! Our confirmed hard budget ceiling is $4,200 total including payment setup. We'd like to launch by October 15, 2026 on Webflow or a custom responsive web app. Let's use a pastel blush theme. Actually, use a deep espresso dark theme instead for the main hero section. For the menu photos, our photographer is delivering them by September 28.`,
  },
  {
    id: 'saas-dashboard',
    label: 'B2B Analytics Portal',
    summary: 'Product founder request with missing deadlines and incomplete technical scope.',
    text: `Looking for a developer/designer to build a sleek, intuitive, scalable SaaS dashboard for our logistics startup. Needs to connect seamlessly to our existing tools and show live shipment status with role permissions for admins and managers. Probably built in React. We need a Figma prototype plus the working web app. Budget is flexible if the work is professional. Let's aim to kick off soon and have a demo ready for investors.`,
    suggestedFollowUp: `We need the investor demo live by November 10, 2026 with a maximum budget of $12,000. Keep both a minimalist light mode and an always-dark neon mode simultaneously on the same overview screen so investors see both aesthetics at once. We'll provide the REST API Swagger docs next Monday.`,
  },
  {
    id: 'mobile-wellness',
    label: 'Wellness App MVP',
    summary: 'Short mobile request missing deliverables, ownership, and platform clarity.',
    text: `Hey, can you design and build a simple wellness habit tracker app for busy students? It should be attractive, fast, and easy to use with daily reminders and streak tracking. Ideally affordable for a bootstrapped founder. Would love to have it live in a couple of weeks with Apple and Google sign-in.`,
    suggestedFollowUp: `Let's start with iOS only using React Native so we can expand later. Our confirmed budget is $3,500 and the target beta date is December 1, 2026. I'll handle all App Store account fees and copywriting myself.`,
  },
];
