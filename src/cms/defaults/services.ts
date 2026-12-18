import type { SeedEntryInput } from '../../../functions/src/cms/schema';
import {
  CONSULTATION_SERVICES,
  CORE_PACKAGES,
  PAYG_SERVICES,
  RISKS_TABLE,
  SOVEREIGNTY_PATHWAYS,
  WHY_THIS_WORKS,
  type PathwayPlan,
  type ServiceItem,
} from './servicesCatalog';

function servicePackageEntry(item: ServiceItem, order: number): SeedEntryInput {
  const values: Record<string, unknown> = {
    code: item.code,
    category: item.category === 'pathway' ? 'core' : item.category,
    title: item.title,
    subtitle: item.subtitle,
    description: item.description,
    type: item.type,
    regularPrice: item.regularPrice,
    specialPrice: item.specialPrice,
    modules: item.modules,
    order,
  };
  if (item.turnaround) values.turnaround = item.turnaround;
  if (item.savingsLabel) values.savingsLabel = item.savingsLabel;
  if (item.isRecommended) values.isRecommended = true;
  if (item.requirements) values.requirements = item.requirements;
  if (item.bestFor) values.bestFor = item.bestFor;
  return { id: item.id, status: 'published', values };
}

function pathwayEntry(plan: PathwayPlan, order: number): SeedEntryInput {
  const values: Record<string, unknown> = {
    name: plan.name,
    turnoverLimit: plan.turnoverLimit,
    badge: plan.badge,
    monthlyPrice: plan.monthlyPrice,
    targetDescription: plan.targetDescription,
    simpleHeadline: plan.simpleHeadline,
    features: plan.features,
    plainEnglishBenefit: plan.plainEnglishBenefit,
    order,
  };
  if (plan.isPopular) values.isPopular = true;
  return { id: plan.id, status: 'published', values };
}

export const SERVICE_PACKAGE_DEFAULTS: SeedEntryInput[] = [
  ...CORE_PACKAGES.map((item, index) => servicePackageEntry(item, index)),
  ...PAYG_SERVICES.map((item, index) => servicePackageEntry(item, CORE_PACKAGES.length + index)),
  ...CONSULTATION_SERVICES.map((item, index) =>
    servicePackageEntry(item, CORE_PACKAGES.length + PAYG_SERVICES.length + index)
  ),
];

export const PATHWAY_DEFAULTS: SeedEntryInput[] = SOVEREIGNTY_PATHWAYS.map((plan, index) =>
  pathwayEntry(plan, index)
);

export const VALUE_PROP_DEFAULTS: SeedEntryInput[] = WHY_THIS_WORKS.map((item, index) => ({
  id: `value-prop-${index + 1}`,
  status: 'published' as const,
  values: {
    title: item.title,
    tag: item.tag,
    description: item.desc,
    order: index,
  },
}));

export const RISK_ROW_DEFAULTS: SeedEntryInput[] = RISKS_TABLE.map((row, index) => ({
  id: `risk-row-${index + 1}`,
  status: 'published' as const,
  values: {
    risk: row.risk,
    consequence: row.consequence,
    solution: row.solution,
    order: index,
  },
}));

export {
  CONSULTATION_SERVICES,
  CORE_PACKAGES,
  PAYG_SERVICES,
  RISKS_TABLE,
  SOVEREIGNTY_PATHWAYS,
  WHY_THIS_WORKS,
};
