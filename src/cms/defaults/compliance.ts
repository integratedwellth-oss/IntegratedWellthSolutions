import { FAQS, SCHEDULE } from '../../../components/ComplianceCalendarData';
import type { SeedEntryInput } from '../../../functions/src/cms/schema';

interface ScheduleDeadline {
  day: string;
  date: string;
  entity: string;
  task: string;
  risk: string;
  desc: string;
}

interface ScheduleMonth {
  month: string;
  deadlines: ScheduleDeadline[];
}

/** Flattens the monthly schedule groups into individual deadline entries. */
export const COMPLIANCE_DEADLINE_DEFAULTS: SeedEntryInput[] = (
  SCHEDULE as ScheduleMonth[]
).flatMap((monthGroup, monthIndex) =>
  monthGroup.deadlines.map((deadline, deadlineIndex) => ({
    id: `deadline-${String(monthIndex + 1).padStart(2, '0')}-${String(deadlineIndex + 1).padStart(2, '0')}`,
    status: 'published' as const,
    values: {
      month: monthGroup.month,
      day: deadline.day,
      dueDate: deadline.date,
      entity: deadline.entity,
      task: deadline.task,
      risk: deadline.risk,
      description: deadline.desc,
      order: monthIndex * 100 + deadlineIndex,
    },
  }))
);

export const COMPLIANCE_FAQ_DEFAULTS: SeedEntryInput[] = FAQS.map((faq, index) => ({
  id: `faq-compliance-${String(index + 1).padStart(2, '0')}`,
  status: 'published' as const,
  values: {
    question: faq.q,
    answer: faq.a,
    category: 'Compliance',
    order: index,
  },
}));
