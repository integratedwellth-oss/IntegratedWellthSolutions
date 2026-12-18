
# Integrated Wellth Solutions (IWS)

Strategic business consultancy merging accounting precision (IQ) with behavioral psychology (EQ). 

## 🌐 Overview
Integrated Wellth Solutions (IWS), founded by **Marcia Kgaphola**, provides a holistic ecosystem for business owners to decouple their identity from operational friction, ensuring long-term financial sovereignty and mental resilience.

## 🚀 Key Features
- **Wellth Advisor (AI)**: Real-time strategic guidance powered by Google Gemini.
- **Sovereignty Protocol**: A 4-phase methodology for business decoupling and scale.
- **Compliance Tracker**: Real-time statutory and tax guardrails for the South African market.
- **War Room**: Structural stress-testing engine for founder-dependency diagnostics.
- **Financial Health Score**: Automated diagnostic tool providing a "Battle Plan" for enterprises.

## 🛠 Tech Stack
- **Frontend**: React 19, Tailwind CSS, Lucide React
- **Intelligence**: Google Gemini API (@google/genai)
- **Backend/Database**: Firebase (Firestore & Analytics)
- **Components**: Framer Motion, Swiper.js
- **Exports**: jsPDF for automated strategic reporting

## 📦 Getting Started

1. **Clone the repository**
   ```bash
   git clone https://github.com/integratedwellth-oss/IntegratedWellthSolutions.git
   cd IntegratedWellthSolutions
   ```

2. **Install dependencies**
   ```bash
   npm ci
   ```

3. **Configure Environment Variables**
   Copy `.env.example` to `.env` and fill in real values (never commit real secrets).
   ```env
   API_KEY=your_gemini_api_key
   VITE_FIREBASE_API_KEY=your_key
   VITE_FIREBASE_AUTH_DOMAIN=your_domain
   VITE_FIREBASE_PROJECT_ID=your_id
   # ... etc
   ```

4. **Start Development Server**
   ```bash
   npm run dev
   ```

## Content Management System (Headless CMS)

All public site content (site settings, navigation, footer, hero, services catalog, pathways,
team, blog posts, compliance calendar, events, FAQs, checklists, media) is editable from an
embedded admin studio at **`/admin`** (or `#/admin`), backed by Firestore + Cloud Functions +
Cloud Storage and gated by Firebase Auth admin access. The public site reads published
snapshots from `cms_public/*` with a localStorage cache and falls back to the bundled
defaults so it never regresses without Firebase. A **local demo mode** lets you run the full
publishing workflow without credentials.

See [docs/CMS.md](docs/CMS.md) for the data model, collections, admin workflow, delivery
pipeline and deployment steps.

## 🧪 Quality checks

Run before opening a pull request:

```bash
npm run typecheck
npm run lint
npm test
npm run audit
npm run build
```

## ⚖️ Legal
This project complies with POPIA (South Africa) and GDPR regarding data privacy. All financial advice is provided within the framework of registered professional practitioners (CIBA/SARS).

This repository is proprietary software ("All rights reserved") — see [LICENSE](LICENSE).

---
© 2026 Integrated Wellth Solutions. All rights reserved.
