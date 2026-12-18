import { AUDIENCES as SOURCE_AUDIENCES, CONTACT_INFO, PILLARS, TESTIMONIALS as SOURCE_TESTIMONIALS } from '../../../constants';
import type { SeedEntryInput } from '../../../functions/src/cms/schema';

export const SITE_SETTINGS_DEFAULT: SeedEntryInput = {
  id: 'site',
  status: 'published',
  values: {
    brandName: 'Integrated Wellth Solutions',
    brandAccent: 'Wellth',
    tagline: 'Accounting, Tax and Advisory.',
    shortDescription:
      'Strategic consultancy merging Financial IQ with Founder EQ. Accounting and psychology support in one trusted place.',
    contactEmail: CONTACT_INFO.email,
    contactPhone: CONTACT_INFO.phone,
    whatsappNumber: CONTACT_INFO.phone,
    website: 'https://integratedwellth.co.za',
    address: CONTACT_INFO.address,
    calendlyUrl: CONTACT_INFO.calendlyUrl,
    logoUrl: 'https://res.cloudinary.com/dka0498ns/image/upload/v1765747786/favicon_ofkkb1.png',
    faviconUrl: 'https://res.cloudinary.com/dka0498ns/image/upload/v1765747786/favicon_ofkkb1.png',
    socialLinks: [
      { platform: 'facebook', url: 'https://www.facebook.com/share/17SByrB4zi/' },
      { platform: 'instagram', url: 'https://www.instagram.com/integratedwellth' },
      { platform: 'tiktok', url: 'https://www.tiktok.com/@prestigemarciak' },
    ],
    navLinks: [
      { label: 'HOME', hash: '#home' },
      { label: 'PROTOCOL', hash: '#protocol' },
      { label: 'SERVICES', hash: '#services' },
      { label: 'CALENDAR', hash: '#compliance-calendar' },
      { label: 'TEAM', hash: '#team' },
      { label: 'BLOG', hash: '#blog' },
      { label: 'GALLERY', hash: '#gallery' },
    ],
    footer: {
      blurb: 'Accounting, Tax and Advisory.',
      ctaLabel: 'Founders',
      ctaTitle: 'The "Lonely Journey" Ends Here',
      ctaHash: '#accountability',
      legalLinks: [
        { label: 'Privacy Policy', hash: '#privacy' },
        { label: 'Cookie Settings', hash: '#cookies' },
      ],
    },
    alertBar: {
      enabled: true,
      label: 'Compliance Alert',
      message: '2026 Deadlines active.',
      ctaLabel: 'Schedule',
      ctaHash: '#compliance-calendar',
    },
    announcementPopup: {
      enabled: true,
      badge: 'CIBA & SARS Practice Framework',
      title: 'The Founder\u2019s',
      titleHighlight: 'Financial Self-Care Checklist',
      subtitle: 'Checklist',
      description:
        '5 strategic steps to bridge founder mental well-being with audit-ready books & IFRS for SMEs compliance.',
      image:
        'https://res.cloudinary.com/dux7wudkk/image/upload/v1787250364/IntegratedWellthSolutions_Founder_Financial_Self_Care_Checklist_oechfv.png',
      primaryCtaLabel: 'Download The 5-Step Checklist (PDF)',
      secondaryCtaLabel: 'Explore Interactive Guide',
      delaySeconds: 8,
    },
    hero: {
      badge: 'The SARS Safety Net Is Active',
      titleLead: 'Where you are going',
      titleHighlight: 'matters more',
      titleTail: 'than...',
      paragraphLead: 'Stop working for your business and start making your business work for you. We provide a',
      paragraphHighlight: 'Safety Buffer',
      paragraphTail: 'between the stress of the numbers and the life you want to live.',
      primaryCtaLabel: 'Start My Compliance Assessment',
      secondaryCtaLabel: 'How We Help You',
      imageUrl:
        'https://res.cloudinary.com/dka0498ns/image/upload/v1765321879/Integrated_Wellth_Business_Lunch_raaj59.jpg',
      imageAlt: 'IWS Strategic Session',
      cardCaption: 'Security Status',
      cardStatus: 'SARS Audit Shield Active',
      cardTitle: 'We fix the messy books',
      cardHighlight: "So You Don't Have To.",
    },
    seo: {
      title: 'Integrated Wellth Solutions | Financial & Psychological Sovereignty',
      description:
        'Accounting, Tax and Advisory. Strategic consultancy merging Financial IQ with Founder EQ.',
      ogImage:
        'https://res.cloudinary.com/dux7wudkk/image/upload/v1787250364/IntegratedWellthSolutions_Founder_Financial_Self_Care_Checklist_oechfv.png',
      canonicalUrl: 'https://integratedwellth.co.za/',
      keywords: [
        'accounting',
        'tax',
        'advisory',
        'South Africa',
        'compliance',
        'SME',
        'NPO',
        'founder wellness',
      ],
    },
  },
};

interface PageDefault {
  slug: string;
  label: string;
  seoTitle: string;
  seoDescription: string;
  noindex?: boolean;
}

const PAGE_DEFAULTS: PageDefault[] = [
  {
    slug: 'home',
    label: 'Home',
    seoTitle: 'Integrated Wellth Solutions | Financial & Psychological Sovereignty',
    seoDescription:
      'Accounting, Tax and Advisory. Strategic consultancy merging Financial IQ with Founder EQ.',
  },
  {
    slug: 'services',
    label: 'Services',
    seoTitle: 'Services | Integrated Wellth Solutions',
    seoDescription:
      'Priced accounting, tax, compliance and advisory packages for South African businesses, NPOs and individuals.',
  },
  {
    slug: 'who-we-help',
    label: 'Who We Help',
    seoTitle: 'Who We Help | Integrated Wellth Solutions',
    seoDescription:
      'Tailored financial and psychological support for startups, established businesses, NPOs, individuals and founders.',
  },
  {
    slug: 'team',
    label: 'Our Team',
    seoTitle: 'Our Team | Integrated Wellth Solutions',
    seoDescription:
      'Meet the accountants, coaches and specialists behind Integrated Wellth Solutions.',
  },
  {
    slug: 'workshops',
    label: 'Workshops',
    seoTitle: 'Workshops | Integrated Wellth Solutions',
    seoDescription:
      'Practical governance, compliance and founder resilience workshops for South African business owners.',
  },
  {
    slug: 'blog',
    label: 'Intel Hub',
    seoTitle: 'Intel Hub | Integrated Wellth Solutions',
    seoDescription:
      'Insights on tax compliance, governance, fund accounting and founder resilience in South Africa.',
  },
  {
    slug: 'contact',
    label: 'Contact',
    seoTitle: 'Contact | Integrated Wellth Solutions',
    seoDescription:
      'Get in touch with Integrated Wellth Solutions to talk about your accounting, tax or advisory needs.',
  },
  {
    slug: 'privacy',
    label: 'Privacy Policy',
    seoTitle: 'Privacy Policy | Integrated Wellth Solutions',
    seoDescription:
      'How Integrated Wellth Solutions collects, uses and protects your personal information under POPIA.',
    noindex: true,
  },
  {
    slug: 'compliance-calendar',
    label: 'Compliance Calendar',
    seoTitle: '2026 Compliance Calendar | Integrated Wellth Solutions',
    seoDescription:
      'The definitive South African statutory deadline calendar for employers, VAT vendors, corporates and individuals.',
  },
  {
    slug: 'landing',
    label: 'Founder Checklist',
    seoTitle: 'Founder Financial Self-Care Checklist | Integrated Wellth Solutions',
    seoDescription:
      'A 5-step psychological and accounting self-care protocol for South African founders.',
  },
  {
    slug: 'startups',
    label: 'Startup Solutions',
    seoTitle: 'Startup Solutions | Integrated Wellth Solutions',
    seoDescription: 'Focused on laying a solid financial foundation for startups.',
  },
  {
    slug: 'existing-business',
    label: 'Existing Business Solutions',
    seoTitle: 'Existing Business Solutions | Integrated Wellth Solutions',
    seoDescription:
      'Growth, optimisation and 2026 tax compliance for established enterprises.',
  },
  {
    slug: 'npos',
    label: 'NGO & NPO Solutions',
    seoTitle: 'NGO & NPO Solutions | Integrated Wellth Solutions',
    seoDescription:
      'Compliance, fund accounting and governance support for non-profit organisations.',
  },
  {
    slug: 'individuals',
    label: 'Individuals & Teens',
    seoTitle: 'Individuals & Teens | Integrated Wellth Solutions',
    seoDescription:
      'Personal wealth mapping, tax returns and financial literacy for individuals and families.',
  },
  {
    slug: 'wellness',
    label: 'Wellness Solutions',
    seoTitle: 'Wellness Solutions | Integrated Wellth Solutions',
    seoDescription:
      'Personal wellness and life coaching that helps you regain control of your life and finances.',
  },
  {
    slug: 'accountability',
    label: 'Accountability Partnership',
    seoTitle: 'Accountability Partnership | Integrated Wellth Solutions',
    seoDescription:
      'Bridging the gap between strategy and action with founder accountability support.',
  },
];

export const PAGE_DEFAULTS_ENTRIES: SeedEntryInput[] = PAGE_DEFAULTS.map((page) => ({
  id: page.slug,
  status: 'published',
  values: { ...page },
}));

export const PILLAR_DEFAULTS: SeedEntryInput[] = PILLARS.map((pillar, index) => ({
  id: `pillar-${index + 1}`,
  status: 'published',
  values: { ...pillar, order: index },
}));

export const AUDIENCE_DEFAULTS: SeedEntryInput[] = SOURCE_AUDIENCES.map((audience, index) => ({
  id: audience.id,
  status: 'published',
  values: {
    slug: audience.id,
    label: audience.label,
    content: audience.content,
    services: audience.services,
    order: index,
  },
}));

export const JOURNEY_DEFAULTS: SeedEntryInput[] = [
  {
    id: 'phase-01',
    status: 'published',
    values: {
      number: '01',
      title: 'Finding the Mess',
      meta: 'STEP ONE',
      tagline: "The 'Truth' Stage",
      description:
        'We look at your books to find out where you are losing money, where you are behind on your taxes, and why you feel so tired. We find the real truth about your business.',
      iconName: 'Search',
      lenses: [
        { label: 'Tax Health', description: 'Checking if SARS is happy with your records.' },
        { label: 'Money Leaks', description: 'Finding where your hard-earned cash is disappearing.' },
        { label: 'Stress Check', description: 'Identifying the tasks that are burning you out.' },
      ],
      deliverable: "The 'Clear Picture' Report",
      order: 0,
    },
  },
  {
    id: 'phase-02',
    status: 'published',
    values: {
      number: '02',
      title: 'Building Your Fortress',
      meta: 'STEP TWO',
      tagline: "The 'Protection' Stage",
      description:
        "We create a plan to protect your money. We make sure your personal assets are safe from business risks. We build a 'wall' around your wealth.",
      iconName: 'PenTool',
      lenses: [
        { label: 'Asset Protection', description: 'Separating your home and savings from your business.' },
        { label: 'Legal Structure', description: 'Setting up the right company types for safety.' },
        { label: 'Tax Planning', description: "Making sure you don't pay a cent more than you have to." },
      ],
      deliverable: 'Your Business Safety Blueprint',
      order: 1,
    },
  },
  {
    id: 'phase-03',
    status: 'published',
    values: {
      number: '03',
      title: 'Setting Up Autopilot',
      meta: 'STEP THREE',
      tagline: "The 'Systems' Stage",
      description:
        'We set up simple computer tools and train people to use them. We use smart technology to do the boring work for you so you can focus on growth.',
      iconName: 'Key',
      lenses: [
        { label: 'Cloud Systems', description: 'Moving your paperwork to easy tools like Xero or Zoho.' },
        { label: 'Staff Training', description: 'Teaching your team how to handle the daily tasks.' },
        { label: 'Automation', description: 'Using tech to handle repetitive admin work.' },
      ],
      deliverable: 'A Self-Running System',
      order: 2,
    },
  },
  {
    id: 'phase-04',
    status: 'published',
    values: {
      number: '04',
      title: 'Watching the Gates',
      meta: 'STEP FOUR',
      tagline: "The 'Freedom' Stage",
      description:
        'We stay on as your guards. We watch your deadlines every day to make sure you stay compliant. You finally own a business instead of a stressful job.',
      iconName: 'ShieldAlert',
      lenses: [
        { label: 'Daily Monitoring', description: "We watch your books so you don't have to." },
        { label: 'Deadline Security', description: 'Never missing a SARS or CIPC date again.' },
        { label: 'Growth Advice', description: 'Monthly meetings to keep you on the right path.' },
      ],
      deliverable: 'Total Peace of Mind',
      order: 3,
    },
  },
];

export const TESTIMONIAL_DEFAULTS: SeedEntryInput[] = SOURCE_TESTIMONIALS.map((item, index) => ({
  id: `testimonial-${index + 1}`,
  status: 'published',
  values: { ...item, order: index },
}));

export const TRUSTED_BY_DEFAULTS: SeedEntryInput[] = [
  { name: 'SARS', label: 'SARS Practitioner', iconName: 'ShieldCheck' },
  { name: 'CIBA', label: 'CIBA', iconName: 'Building2' },
  { name: 'Zoho', label: 'Zoho Books', iconName: 'LayoutGrid' },
  { name: 'CIPC', label: 'CIPC', iconName: 'FileText' },
].map((item, index) => ({
  id: `trusted-${index + 1}`,
  status: 'published' as const,
  values: { ...item, caption: 'Verified Entity', order: index },
}));

const GALLERY_SOURCE = [
  {
    url: 'https://res.cloudinary.com/dka0498ns/image/upload/v1765644818/Accountability_Partnership._SMMEs_review_session._egzihs.jpg',
    title: 'Accountability Review',
    description: 'Deep dive strategy sessions for SMME resilience.',
  },
  {
    url: 'https://res.cloudinary.com/dka0498ns/image/upload/v1765321879/Integrated_Wellth_-_Women_empowerment_tahf5l.jpg',
    title: 'Women Empowerment',
    description: 'Inspiring growth and leadership.',
  },
  {
    url: 'https://res.cloudinary.com/dka0498ns/image/upload/v1765321879/Integrated_Wellth_Business_Lunch_raaj59.jpg',
    title: 'Business Networking',
    description: 'Connecting strategy over business lunch.',
  },
  {
    url: 'https://res.cloudinary.com/dka0498ns/image/upload/v1765321879/Integrated_Wellth_War_room_mfqafl.jpg',
    title: 'The War Room Session',
    description: 'High-fidelity strategic simulation.',
  },
  {
    url: 'https://res.cloudinary.com/dka0498ns/image/upload/v1765321879/Integrated_Wellth_with_HEIR_pdqsye.jpg',
    title: 'Partnering with HEIR',
    description: 'Collaborative success stories.',
  },
  {
    url: 'https://res.cloudinary.com/dka0498ns/image/upload/v1765321879/Integrated_Wellth_kids_Miss_Tembisa_oizqwt.jpg',
    title: 'Community Outreach',
    description: 'Supporting the next generation of entrepreneurs.',
  },
  {
    url: 'https://res.cloudinary.com/dka0498ns/image/upload/v1765321878/Integrated_Wellth_Financial_Literacy._nscht7.jpg',
    title: 'Financial Literacy',
    description: 'Education for sustainable wealth.',
  },
  {
    url: 'https://res.cloudinary.com/dka0498ns/image/upload/v1765321878/Integrated_Wellth_Financial_Literacy_sessions_gkvdll.jpg',
    title: 'Group Sessions',
    description: 'Interactive learning environments.',
  },
  {
    url: 'https://res.cloudinary.com/dka0498ns/image/upload/v1765321878/Integrated_Wellth_Miss_Tembisa_lqlxbd.jpg',
    title: 'Miss Tembisa',
    description: 'Celebrating local excellence and partnership.',
  },
];

export const GALLERY_DEFAULTS: SeedEntryInput[] = GALLERY_SOURCE.map((item, index) => ({
  id: `gallery-${index + 1}`,
  status: 'published',
  values: { ...item, image: item.url, alt: item.title, order: index },
}));

export const TEAM_DEFAULTS: SeedEntryInput[] = [
  {
    id: 'marcia-kgaphola',
    status: 'published',
    values: {
      name: 'Marcia Kgaphola',
      role: 'Founder & Principal Consultant',
      credentials: 'Chartered Business Accountant (CBAP/CBA(SA)) \u00B7 Registered Tax Practitioner',
      bio: 'Founder and Principal Consultant at Integrated Wellth Solutions. Chartered Business Accountant (CBAP/CBA(SA)) and Registered Tax Practitioner merging financial integrity (IQ) with psychological resilience (EQ).',
      image:
        'https://res.cloudinary.com/dka0498ns/image/upload/v1766077285/Chartered_Business_Accountant_in_Practice_CIBA_Hons_Psychological_Counselling_Risk_and_Project_Management_ubcpy9.jpg',
      featured: true,
      order: 0,
    },
  },
  {
    id: 'enias-mafokoane',
    status: 'published',
    values: {
      name: 'Enias Mafokoane',
      role: 'Executive Coach',
      credentials: 'Leadership Advisor \u00B7 Mindset Strategist',
      bio: 'Driving professional excellence and leadership development through tailored executive coaching. Focusing on mindset transformation for sustainable performance.',
      image:
        'https://res.cloudinary.com/dka0498ns/image/upload/v1766069615/Enias_Mafokoane._Executive_Coach_dd47qt.jpg',
      email: 'info@integratedwellth.co.za',
      order: 1,
    },
  },
  {
    id: 'thabo-motsumi',
    status: 'published',
    values: {
      name: 'Thabo Motsumi',
      role: 'Digital Marketing, Automation & Web Development',
      credentials: 'AI Specialist \u00B7 SEO Engineer \u00B7 GMB Optimization Expert',
      bio: 'Expert in AI-driven Google My Business profile optimization, search visibility, SEO automation, and smart digital marketing systems to scale your brand.',
      image:
        'https://res.cloudinary.com/dka0498ns/image/upload/v1766069617/Thabo_Leslie_Motsumi._AI_Google_my_Business_profile_optimization_Search_Everywhere_Optimation_SEO_Automation_and_Smart_digital_marketing._vncyse.png',
      email: 'thabo@integratedwellth.co.za',
      order: 2,
    },
  },
  {
    id: 'lazarus-kaseke',
    status: 'published',
    values: {
      name: 'Lazarus Kaseke',
      role: 'Chartered Accountant (SA)',
      credentials: 'CA (SA) \u00B7 Corporate Governance Advisor',
      bio: 'Specializing in corporate taxation, forensic audits, robust financial controls, and corporate governance for high-growth enterprises.',
      image:
        'https://res.cloudinary.com/dka0498ns/image/upload/v1766069615/Lazarus_Kaseke._CA_SA_sbcpnw.jpg',
      email: 'info@integratedwellth.co.za',
      order: 3,
    },
  },
];

export const EVENT_DEFAULTS: SeedEntryInput[] = [
  {
    id: 'sovereign-governance-workshop',
    status: 'published',
    values: {
      title: 'Sovereign Governance Workshop',
      slug: 'sovereign-governance-workshop',
      date: 'First Monday monthly',
      time: '18h00 - 20h00',
      location: 'Pretoria & Online',
      format: 'Hybrid',
      description:
        'Meet your guardrails. A practical workshop covering governance, recordkeeping, tax compliance and founder resilience for South African business owners.',
      image:
        'https://res.cloudinary.com/dkyg07qvv/image/upload/v1778472133/Marcia_Kgaphola._SARS._CIPC._COMPLIANCE_e9mn4f.jpg',
      ctaLabel: 'Secure Your Seat',
      ctaUrl: '#workshops',
      status: 'upcoming',
      featured: true,
      order: 0,
    },
  },
];

export const CHECKLIST_STEP_DEFAULTS: SeedEntryInput[] = [
  {
    id: 'step-01',
    status: 'published',
    values: {
      number: '01',
      title: 'The "Mindful Minute" Cash Flow Check',
      psychology:
        "Avoidance breeds anxiety. We fear looking at our bank balances when we don't feel entirely in control of our spending.",
      action:
        'Spend exactly 60 seconds each morning reviewing your bank balance and upcoming payments. Awareness is the crucial first step to taking back financial control.',
      benefit:
        'Eliminates morning dread and gives proactive clarity before daily operations begin.',
      diagnosticQuestion:
        'Do you review your exact business cash balance every single morning?',
      order: 0,
    },
  },
  {
    id: 'step-02',
    status: 'published',
    values: {
      number: '02',
      title: 'Strict Boundary Setting (Self vs. Business)',
      psychology:
        'Blurred lines between personal and business finances lead to identity enmeshment and extreme tax-season panic.',
      action:
        'Audit your accounts today. Ensure zero personal expenses run through the business account. This simple boundary protects your corporate veil and simplifies your financial reporting.',
      benefit:
        'Protects your limited liability status under South African company law and simplifies SARS audits.',
      diagnosticQuestion:
        'Are your personal and business bank transactions 100% strictly separated?',
      order: 1,
    },
  },
  {
    id: 'step-03',
    status: 'published',
    values: {
      number: '03',
      title: 'The Monthly "Sanity Reconciliation"',
      psychology:
        'Unfinished loops drain your cognitive energy. Unreconciled books sit in the back of your mind as a heavy, subconscious weight.',
      action:
        "Schedule a non-negotiable 2-hour block by the 5th of every month to reconcile the previous month's bank statements. Treat this appointment as an act of self-care.",
      benefit:
        'Closes psychological cognitive debt and prevents chaotic year-end catch-up scrambles.',
      diagnosticQuestion:
        'Are your bank recons and general ledger reconciled by the 5th of each month?',
      order: 2,
    },
  },
  {
    id: 'step-04',
    status: 'published',
    values: {
      number: '04',
      title: 'Elevating to IFRS for SMEs',
      psychology:
        'Imposter syndrome peaks when founders have to present unstandardized financials to a bank, investor, or tender board.',
      action:
        'Shift your mindset from "doing the books for SARS" to "compiling financials for growth." Ensure your AFS complies with the IFRS for SMEs standard to build instant credibility.',
      benefit:
        'Unlocks tender approval, bank overdrafts, IDC/NEF funding, and institutional investor trust.',
      diagnosticQuestion:
        'Are your Annual Financial Statements prepared to formal IFRS for SMEs standards?',
      order: 3,
    },
  },
  {
    id: 'step-05',
    status: 'published',
    values: {
      number: '05',
      title: "The 'Founder's Reward' Protocol",
      psychology:
        'Founders who reinvest 100% of revenue and starve themselves build deep resentment towards their own business, inevitably leading to burnout.',
      action:
        "Structure a fixed, regular salary for yourself. Factor it into your breakeven analysis. You are your business's most valuable asset - compensate yourself accordingly.",
      benefit:
        'Restores founder emotional equilibrium and creates true financial sustainability.',
      diagnosticQuestion:
        'Do you draw a regular, budgeted market-related salary from your business?',
      order: 4,
    },
  },
];
