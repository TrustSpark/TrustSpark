# Dating App with AI Assistant - Design Guidelines

## Design Approach
**Reference-Based:** Drawing from Hinge's warmth + Bumble's modern clarity + Linear's clean AI interface aesthetics. Dating requires trust and emotional connection while the AI assistant needs professional clarity.

## Typography System
**Primary Font:** Plus Jakarta Sans (Google Fonts) - friendly, modern, professional
**Secondary Font:** Inter (Google Fonts) - for UI elements, data

**Hierarchy:**
- Hero Headlines: 56px/bold (mobile: 36px)
- Section Titles: 40px/semibold (mobile: 28px)
- Feature Titles: 24px/semibold
- Body Text: 16px/regular, 18px for emphasis
- UI Labels: 14px/medium
- Captions: 13px/regular

## Layout System
**Spacing Units:** Use Tailwind units 4, 6, 8, 12, 16, 24 (p-4, gap-6, mt-8, etc.)
**Containers:** max-w-7xl for full sections, max-w-4xl for content-focused areas
**Section Padding:** py-16 md:py-24 for consistency

## Component Library

### Navigation
Fixed top nav with blur backdrop effect, logo left, "Download App" CTA right, hamburger menu for mobile

### Hero Section
Full-width (not 100vh - allow natural scroll), split layout:
- Left: Headline + subtext + dual CTAs (Download/Learn More)
- Right: Large hero image showcase
- Background: Subtle gradient overlay
- CTA buttons: Blurred background (backdrop-blur-md)

### AI Assistant Interface Preview
Two-column showcase (stacks mobile):
- Left: Chat interface mockup with sample AI conversation
- Right: Feature bullets with icons (Profile Analysis, Conversation Starters, Date Planning, Relationship Insights)
- Use message bubble UI with subtle shadows, rounded corners (rounded-2xl)

### Profile Builder Section
Three-column grid (lg:grid-cols-3, md:grid-cols-2):
- Photo Upload card
- Bio Enhancement card  
- Interests Selection card
Each card: icon, title, description, hover lift effect

### Trust & Safety Section
Four-column stats grid (stacks to 2/1 on smaller screens):
- Verification badges count
- Success stories number
- Safety features list
- Community guidelines highlight
Icons with large numbers, minimal text

### Testimonials
Masonry-style cards (3 columns desktop, 2 tablet, 1 mobile):
- User photo (circular, 64px)
- Quote text
- Name + match story
- Subtle card borders, generous padding (p-8)

### Pricing/Download Section
Centered content with:
- Headline about getting started
- Feature comparison (2 columns: Free vs Premium)
- Large download buttons (App Store + Google Play)
- Trust indicators below (user count, ratings)

### Footer
Three-column layout (stacks mobile):
- Brand + mission statement
- Quick links (Features, Safety, Blog, Support)
- Social links + app download badges
Newsletter signup with inline form

## Images Required

**Hero Image:** Authentic couple or individual using phone happily in modern setting (coffee shop, park, lifestyle shot). Dimensions: 800x1000px minimum, portrait orientation, warm natural lighting

**AI Chat Interface:** Screenshot mockup showing AI conversation - clean modern chat bubbles, suggested responses, personality insights. Can be design mockup rather than photo.

**Profile Builder:** 3 supporting images showing diverse users in authentic moments, candid lifestyle photography. Square format (600x600px minimum)

**Testimonial Photos:** 6-9 circular user portraits (headshots), diverse representation, genuine smiles. 200x200px minimum.

**Trust Section Background:** Subtle abstract pattern or soft gradient - NOT a photo.

## Interactive Elements

**Buttons:**
- Primary: Rounded-full, py-4 px-8, semibold text
- Secondary: Outlined variant with same padding
- On images: backdrop-blur-md bg-white/20 treatment

**Cards:**
- Rounded-3xl corners throughout
- Subtle shadow: shadow-lg
- Hover: translate-y-1 transition

**Forms:**
- Rounded-xl inputs
- Focus: ring-2 treatment
- Inline validation indicators

**AI Chat Bubbles:**
- User: rounded-2xl, aligned right
- AI: rounded-2xl, aligned left, distinct styling
- Typing indicator animation

## Animations
Minimal, purposeful only:
- Page load: Subtle fade-in for hero
- Scroll: Gentle parallax on hero image only
- Cards: Hover lift (4px)
- NO scroll-triggered animations for content sections

## Layout Notes
- Hero: 60vh minimum, natural content height
- Content sections: py-20 md:py-32 consistent rhythm
- No floating elements - all content grounded in sections
- Mobile-first: Always stack to single column below md breakpoint
- White space: Generous breathing room between sections (gap-16 minimum)