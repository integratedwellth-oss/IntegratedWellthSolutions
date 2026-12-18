/**
 * Default service catalogue data extracted from the Services page.
 * Used as bundled fallback content by the CMS and as seed defaults.
 */

export interface ServiceItem {
  id: string;
  code: string;
  category: 'core' | 'pathway' | 'payg' | 'consultation';
  title: string;
  subtitle: string;
  description: string;
  type: 'once-off' | 'monthly' | 'annual' | 'turnaround';
  turnaround?: string;
  regularPrice: number;
  specialPrice: number;
  savingsLabel?: string;
  isRecommended?: boolean;
  modules: string[];
  requirements?: string;
  bestFor?: string;
}

// 1. Core Promotional Packages (Configuration Modules)
export const CORE_PACKAGES: ServiceItem[] = [
  {
    id: 'sys_config',
    code: '01',
    category: 'core',
    title: 'System Configuration & Setup',
    subtitle: 'Once-off deployment & foundational architecture',
    description: 'Establish the foundational digital architecture for your financial reporting, cloud ledger, and compliance.',
    type: 'once-off',
    regularPrice: 3500,
    specialPrice: 2625,
    savingsLabel: 'Save R875',
    isRecommended: false,
    modules: ['Chart of Accounts', 'Bank Account Integration', 'Invoices & Bills Setup', 'Open Balances Setup'],
    requirements: 'Company registration number, bank confirmation letter, past financial records or trial balance.'
  },
  {
    id: 'monthly_rev',
    code: '02',
    category: 'core',
    title: 'Monthly Review & Journal Entries',
    subtitle: 'Recurring monthly oversight & precision adjustments',
    description: 'Ongoing oversight and precision adjustments to ensure complete data integrity, reconciliations, and hygiene.',
    type: 'monthly',
    regularPrice: 1500,
    specialPrice: 1125,
    savingsLabel: 'Save R375 / mo',
    isRecommended: true,
    modules: ['Review Monthly Expenses', 'GL Reconciliations', 'Process Journal Entries', 'Management Accounts'],
    requirements: 'Monthly bank statements, supplier invoices, sales summaries.'
  },
  {
    id: 'monthly_book',
    code: '03',
    category: 'core',
    title: 'Monthly Bookkeeping',
    subtitle: 'Comprehensive monthly ledger maintenance',
    description: 'Full-service transaction categorization, bank reconciliations, accounts payable/receivable, and reporting.',
    type: 'monthly',
    regularPrice: 2500,
    specialPrice: 1875,
    savingsLabel: 'Save R625 / mo',
    isRecommended: false,
    modules: ['Core Bookkeeping', 'Management Accounts', 'Annual Returns Prep', 'Accounts Receivable / Payable'],
    requirements: 'Cloud accounting access or raw transaction feeds and slips.'
  },
  {
    id: 'annual_fin',
    code: '04',
    category: 'core',
    title: 'Annual Financial Statements & Returns',
    subtitle: 'Year-end compliance bundle & SARS submission',
    description: 'Compilation of official SARS and CIPC compliant year-end financial statements signed off by accredited professionals.',
    type: 'annual',
    regularPrice: 6000,
    specialPrice: 4500,
    savingsLabel: 'Save R1,500 / yr',
    isRecommended: false,
    modules: ['Annual SARS Returns', 'Annual CIPC Returns', 'Full AFS Compilation', 'Audit Ready Support'],
    requirements: 'Full 12-month general ledger, fixed asset register, bank statements.'
  }
];

// 2. Sovereignty Pathways (Monthly Plans in Simple English with CBA)
export interface PathwayPlan {
  id: string;
  name: string;
  turnoverLimit: string;
  badge: string;
  monthlyPrice: number;
  targetDescription: string;
  simpleHeadline: string;
  features: string[];
  plainEnglishBenefit: string;
  isPopular?: boolean;
}

export const SOVEREIGNTY_PATHWAYS: PathwayPlan[] = [
  {
    id: 'pathway_foundation',
    name: 'Foundation',
    turnoverLimit: 'Turning over less than R1 Million / year',
    badge: 'Just Getting Started',
    monthlyPrice: 3500,
    targetDescription: 'For startups and early-stage businesses getting their compliance fully locked down.',
    simpleHeadline: 'For businesses just getting started',
    features: [
      'Quarterly management reports (know your numbers every 3 months)',
      'Monthly bookkeeping and bank reconciliations',
      'Annual Financial Statements (official signed AFS)',
      'Provisional and annual income tax filings',
      'CIPC Annual Returns filed on time',
      'Full payroll processing & slip distribution',
      'Monthly PAYE and UIF submissions',
      'Active Tax Clearance PIN maintenance',
      'Dedicated Wellth Advisor who knows your business',
      'Strategic review every quarter'
    ],
    plainEnglishBenefit: "You're fully compliant. SARS, CIPC, and Labour are sorted. You have a dedicated professional to call when you're confused, and you stop worrying about surprise penalties."
  },
  {
    id: 'pathway_ascension',
    name: 'Ascension',
    turnoverLimit: 'Turning over up to R7 Million / year',
    badge: 'Growing Fast • Most Popular',
    monthlyPrice: 7000,
    targetDescription: 'For growing businesses moving from basic compliance to real forward-looking financial planning.',
    simpleHeadline: 'For businesses that are growing',
    isPopular: true,
    features: [
      'Everything in Foundation, PLUS:',
      'Bi-monthly management reports (every 2 months — faster insight)',
      'VAT201 calculations and timely submissions',
      'Beneficial Ownership register filings with CIPC',
      'Cash flow forecasting (know before cash gets tight)',
      'Budgeting assistance and expense variance tracking',
      'Financial Manager support & direct desk access',
      'Monthly strategic review sessions',
      'Fractional CBA-level advisory'
    ],
    plainEnglishBenefit: "You move from 'staying legal' to 'actually planning.' You see cash flow bottlenecks before they hit and make strategic decisions based on real numbers, not gut feel."
  },
  {
    id: 'pathway_sovereign',
    name: 'Sovereign',
    turnoverLimit: 'Turning over up to R25 Million / year',
    badge: 'Established Scale',
    monthlyPrice: 11500,
    targetDescription: 'For established enterprises demanding executive-level financial architecture and priority support.',
    simpleHeadline: 'For established businesses running at scale',
    features: [
      'Everything in Ascension, PLUS:',
      'Monthly management reports (fresh numbers every single month)',
      'Advanced financial governance & internal control audits',
      'Continuous active cash management',
      'Comprehensive tax planning & restructuring',
      'Dedicated Senior Partner review',
      'Priority support with rapid turnaround',
      'Unlimited CBA advisory & strategic board support',
      'Unlimited strategic business review sessions',
      'Access to our War Room stress-testing tool',
      'Your Financial Health Score & Customised Battle Plan'
    ],
    plainEnglishBenefit: 'You get a full executive financial leadership team without hiring a full-time CBA. You get senior-level strategic thinking at a fraction of the cost, freeing your time to scale.'
  }
];

// 3. Pay-As-You-Go Menu
export const PAYG_SERVICES: ServiceItem[] = [
  {
    id: 'payg_cipc_return',
    code: 'PAYG-01',
    category: 'payg',
    title: 'CIPC Annual Return',
    subtitle: 'Keep your company active & legally compliant',
    description: 'File your annual return with CIPC so your entity stays in business and avoids administrative deregistration.',
    type: 'turnaround',
    turnaround: '1–2 days',
    regularPrice: 650,
    specialPrice: 450,
    savingsLabel: '+ CIPC fee',
    modules: ['CIPC Submission', 'Status Verification', 'Good Standing Confirmation'],
    requirements: 'Company reg number, latest turnover figures, director ID copies.'
  },
  {
    id: 'payg_mgmt_accs',
    code: 'PAYG-02',
    category: 'payg',
    title: 'Stand-alone Management Accounts',
    subtitle: 'Detailed snapshot of business profitability',
    description: 'Comprehensive financial statements showing profit & loss, balance sheet, cash flows, and key performance ratios.',
    type: 'turnaround',
    turnaround: '3–5 days',
    regularPrice: 6500,
    specialPrice: 5000,
    savingsLabel: 'Save R1,500',
    modules: ['Income Statement', 'Balance Sheet', 'Cash Flow Analysis', 'Executive Summary'],
    requirements: 'Accounting software access, bank statements, invoices, payroll summaries.'
  },
  {
    id: 'payg_acc_letter',
    code: 'PAYG-03',
    category: 'payg',
    title: "Accountant's Letter / Proof of Income",
    subtitle: 'Signed verification for tenders, visas & bank loans',
    description: 'Official letter from accredited accountant (SAIT/CIBA/SAICA) certifying business turnover, drawings, or solvency.',
    type: 'turnaround',
    turnaround: '1 day',
    regularPrice: 2000,
    specialPrice: 1200,
    savingsLabel: 'Save R800',
    modules: ['Income Verification', 'Certified Sign-off', 'Express 24h Delivery'],
    requirements: '3-6 months bank statements, proof of income, recipient details.'
  },
  {
    id: 'payg_coida_reg',
    code: 'PAYG-04',
    category: 'payg',
    title: 'COIDA Registration & Letter of Good Standing',
    subtitle: 'Compensation Fund registration for employee safety',
    description: 'Register with the Compensation Commissioner to ensure injury cover for staff and obtain your Letter of Good Standing for tenders.',
    type: 'turnaround',
    turnaround: '1–2 days',
    regularPrice: 1800,
    specialPrice: 1400,
    savingsLabel: 'Save R400',
    modules: ['Compensation Fund Reg', 'Return of Earnings Prep', 'Good Standing Letter'],
    requirements: 'CIPC documents, certified director IDs, proof of address, estimated payroll.'
  },
  {
    id: 'payg_coida_nature',
    code: 'PAYG-05',
    category: 'payg',
    title: 'COIDA Nature of Business Change',
    subtitle: 'Reclassification of operational industry risk',
    description: 'Update your official Compensation Fund business classification when expanding services or changing industries.',
    type: 'turnaround',
    turnaround: '21–60 days',
    regularPrice: 1800,
    specialPrice: 1400,
    savingsLabel: 'Official SARS/Labour',
    modules: ['Risk Class Update', 'Assessment Adjustment', 'Labour Dept Liaison'],
    requirements: 'COIDA reg number, current Letter of Good Standing, description of new activities.'
  },
  {
    id: 'payg_emp201_staff',
    code: 'PAYG-06',
    category: 'payg',
    title: 'Monthly EMP201 Submission (With Staff)',
    subtitle: 'PAYE, UIF & SDL calculation and filing',
    description: 'Accurate calculation of monthly payroll taxes and submission to SARS eFiling before the 7th deadline.',
    type: 'monthly',
    regularPrice: 500,
    specialPrice: 350,
    savingsLabel: 'Per month',
    modules: ['PAYE Calculation', 'UIF & SDL Submissions', 'Payment Reference Generation'],
    requirements: 'Monthly payroll data, SARS eFiling login, payment confirmation.'
  },
  {
    id: 'payg_emp201_nil',
    code: 'PAYG-07',
    category: 'payg',
    title: 'Monthly EMP201 Nil Return (No Staff)',
    subtitle: 'Avoid automatic SARS non-compliance penalties',
    description: 'File official zero declarations on eFiling to keep your tax status clear when running without active payroll.',
    type: 'monthly',
    regularPrice: 250,
    specialPrice: 150,
    savingsLabel: 'Per month',
    modules: ['Nil Declaration', 'SARS Verification', 'Penalty Shield'],
    requirements: 'SARS eFiling login, written confirmation of no payroll that month.'
  },
  {
    id: 'payg_paye_reg',
    code: 'PAYG-08',
    category: 'payg',
    title: 'PAYE Registration with SARS',
    subtitle: 'Register your entity for employer taxes',
    description: 'Formal setup of your employer tax profile on SARS eFiling with appointment of registered tax representative.',
    type: 'turnaround',
    turnaround: '3–5 days',
    regularPrice: 1500,
    specialPrice: 1000,
    savingsLabel: 'Save R500',
    modules: ['SARS Profile Setup', 'Tax Representative Appointment', 'Compliance Verification'],
    requirements: 'CIPC documents, authorised rep ID, bank confirmation, good tax standing.'
  },
  {
    id: 'payg_tax_pin',
    code: 'PAYG-09',
    category: 'payg',
    title: 'Tax Clearance PIN (TCS)',
    subtitle: 'Instant Good Standing PIN for tenders & contracts',
    description: 'Review compliance status, resolve blocking flags, and generate official SARS Tax Compliance Status PIN.',
    type: 'turnaround',
    turnaround: '1–2 days',
    regularPrice: 450,
    specialPrice: 250,
    savingsLabel: 'Express Turnaround',
    modules: ['SARS Diagnostic Check', 'Outstanding Return Remediation', 'Valid TCS PIN'],
    requirements: 'SARS eFiling login, company registration documents, Power of Attorney.'
  },
  {
    id: 'payg_inc_reg',
    code: 'PAYG-10',
    category: 'payg',
    title: 'Personal Liability Company (Inc) Registration',
    subtitle: 'For legal, medical, accounting & engineering professionals',
    description: 'Full incorporation of an Incorporated (Inc) entity with CIPC, tailored MOI, and official share certificates.',
    type: 'turnaround',
    turnaround: '7–10 days',
    regularPrice: 2200,
    specialPrice: 1600,
    savingsLabel: 'Save R600',
    modules: ['Name Reservation', 'Specialised MOI', 'CIPC Filing', 'Share Certificates'],
    requirements: 'Certified director/shareholder IDs, 3-4 name choices, business address.'
  },
  {
    id: 'payg_share_certs',
    code: 'PAYG-11',
    category: 'payg',
    title: 'Share Certificates & Securities Register',
    subtitle: 'Legally compliant ownership documentation',
    description: 'Drafting of formal, legally valid share certificates, securities register, and board approval resolutions.',
    type: 'turnaround',
    turnaround: '1–2 days',
    regularPrice: 350,
    specialPrice: 200,
    savingsLabel: 'Save R150',
    modules: ['Securities Register', 'Official Certificates', 'Board Resolution'],
    requirements: 'Company registration number, shareholder details, share breakdown, MOI copy.'
  },
  {
    id: 'payg_sars_obj',
    code: 'PAYG-12',
    category: 'payg',
    title: 'SARS Objection (Section 104)',
    subtitle: 'Dispute unfair or erroneous tax assessments',
    description: 'Drafting and filing of formal legal dispute documents against incorrect SARS audits or penalty assessments.',
    type: 'turnaround',
    turnaround: '5–7 days',
    regularPrice: 4500,
    specialPrice: 3200,
    savingsLabel: 'Save R1,300',
    modules: ['Legal Assessment Review', 'Grounds for Objection Draft', 'SARS eFiling Filing'],
    requirements: 'Assessment notice, dispute background, supporting accounting evidence.'
  },
  {
    id: 'payg_debt_compromise',
    code: 'PAYG-13',
    category: 'payg',
    title: 'SARS Debt Compromise (Section 200)',
    subtitle: 'Negotiate reduction or restructuring of tax debt',
    description: 'Structured proposal to SARS to write off or reduce unmanageable tax liabilities based on genuine financial hardship.',
    type: 'turnaround',
    turnaround: '14–30 days',
    regularPrice: 6000,
    specialPrice: 4500,
    savingsLabel: 'High Impact',
    modules: ['Hardship Assessment', 'Settlement Proposal Drafting', 'SARS Debt Office Liaison'],
    requirements: 'Full management accounts, 12m bank statements, statement of assets & liabilities.'
  }
];

// 4. Consultations & Diagnostics
export const CONSULTATION_SERVICES: ServiceItem[] = [
  {
    id: 'cons_consultation',
    code: 'CONS-01',
    category: 'consultation',
    title: 'Strategy Consultation',
    subtitle: 'Speak directly with a Chartered Business Accountant',
    description: 'One-on-one advisory session on your finances, compliance, tax or growth strategy. Billed per hour.',
    type: 'turnaround',
    turnaround: 'Same day',
    regularPrice: 500,
    specialPrice: 500,
    savingsLabel: 'Per hour',
    modules: ['Financial & Tax Advisory', 'Compliance Review', 'Action Plan'],
    requirements: 'Your latest financials or a summary of your question.'
  },
  {
    id: 'cons_diagnosis',
    code: 'CONS-02',
    category: 'consultation',
    title: 'Diagnosis / Assessment',
    subtitle: 'Full financial health & compliance check-up',
    description: 'Structured diagnostic of your business: cash flow, compliance exposure, tax risk and a prioritised action plan.',
    type: 'turnaround',
    turnaround: '3–5 days',
    regularPrice: 1500,
    specialPrice: 1500,
    modules: ['Financial Health Score', 'Risk & Compliance Expos', 'Written Battle Plan'],
    requirements: 'Management accounts or bank statements, entity registration documents.'
  }
];

// Why This Works & Risks Data (From Playbook)
export const WHY_THIS_WORKS = [
  {
    title: 'We Fixed the Pricing Problem',
    tag: 'Transparent & Fixed',
    desc: 'Traditional accountants bill by the hour so you hesitate to call. We offer fixed monthly plans and upfront prices with zero surprise bills.'
  },
  {
    title: 'We Fixed the Distance Problem',
    tag: '100% Cloud & Digital',
    desc: "You don't need to drive to an office or sit in traffic. Upload from your phone, get signed financials delivered to your inbox anywhere in South Africa."
  },
  {
    title: 'We Fixed the "I Forgot" Problem',
    tag: 'Automated Deadline Shield',
    desc: 'We track every SARS, CIPC, and Labour deadline. We alert you early, calculate cleanly, and submit on time so penalties never snowball.'
  },
  {
    title: 'We Fixed the Founder-Dependency Problem',
    tag: 'Documented Cloud Systems',
    desc: 'We set up organized cloud books and documented workflows so your company runs smoothly without you micromanaging every single slip.'
  }
];

export const RISKS_TABLE = [
  { risk: 'Late SARS Payments', consequence: 'Penalties + compounding daily interest', solution: 'We track deadlines and submit before due date' },
  { risk: 'Missed CIPC Annual Return', consequence: 'Company deregistered, bank accounts frozen', solution: 'We file annually & monitor CIPC status live' },
  { risk: 'COIDA Non-Compliance', consequence: 'Employee injury lawsuits & lost tenders', solution: 'We maintain your Letter of Good Standing' },
  { risk: 'EMP501 Mismatch', consequence: 'SARS audit & payroll penalties', solution: 'Monthly reconciliations ensure clean year-ends' },
  { risk: 'Expired Tax Clearance', consequence: 'Disqualified from tenders & corporate RFPs', solution: 'Active TCS PIN monitoring and renewal' }
];

