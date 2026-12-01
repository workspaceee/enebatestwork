# Eneba Intern Assignment 2027: requirements (text from the PDF)

> Source: `Eneba Internship Assignment.pdf` (2 pages), sent by the owner in chat on 30.11.2026.
> The PDF itself is not kept in the repo (it is an Eneba document; the repo is public). The owner's full TZ is `docs/brief/tz.html`.

**Deadline:** 7 days from receiving the assignment. The reply goes to the registration email.

## Requirements
- AI and agentic coding are strongly encouraged. **A full log of the conversations (prompts + responses) is required.** The candidate must be able to explain the code.
- Shortcuts are allowed. The spec is intentionally vague: you choose the scope and justify it.
- A marketplace web application in Eneba's style that matches eneba.com:
  - **Store**: a catalog of every product; filters (platform, region, price), sorting, search by name.
  - **Homepage**: assembled from several blocks (banner, best sellers, deals). **Each block gets its content from its own backend service or database. The frontend only displays what it receives; nothing is hardcoded there.**
  - **Search**: from anywhere in the app; copes with typos and partial names.
  - **Product page**: product details plus offers from several sellers, so the buyer can compare and choose.
  - **Checkout**: cart → pay → receive the digital key. Payment is simulated or a provider's test mode. No real money.
  - **Authentication**: registration and sign-in. Checkout and order history are for signed-in users only.
  - **Eneba styling**: colors, typography, spacing and components follow the design reference. It applies to every screen.
- Purchase flow (diagram on p. 1): Homepage → Product page → Cart → Checkout (sign-in required) → Payment → Order and key; also Homepage → Search → Product page.

## Technical
- **React** frontend (TypeScript preferred).
- **Backend in PHP (or Go)**, REST or GraphQL.
- Any database; you design the data yourself.
- Architecture, data model and scope are yours to decide. *"A few features done extensively beat many fitting minimal requirements."*

## Deliverables (no evaluation without them)
1. GitHub link(s) to the project.
2. Public URL of the app deployed on a free-tier service (for example Render or Vercel).
3. Full agent chat history (prompts and responses) in an md file, or a link to the AI chat.
