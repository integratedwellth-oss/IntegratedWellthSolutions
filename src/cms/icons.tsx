import React from 'react';
import {
  Activity,
  BookOpen,
  Brain,
  Briefcase,
  Building2,
  Calculator,
  Clock,
  Cpu,
  DollarSign,
  FileBarChart,
  FileText,
  Globe,
  HeartHandshake,
  Key,
  Landmark,
  LayoutGrid,
  PenTool,
  PieChart,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  UserCheck,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';

/** Icons selectable in CMS icon fields (mirrors CMS_ICON_OPTIONS). */
export const CMS_LUCIDE_ICONS: Record<string, LucideIcon> = {
  ShieldCheck,
  ShieldAlert,
  Calculator,
  Brain,
  UserCheck,
  Users,
  Briefcase,
  TrendingUp,
  Sparkles,
  Target,
  Cpu,
  Zap,
  HeartHandshake,
  Building2,
  FileText,
  LayoutGrid,
  Activity,
  Scale,
  BookOpen,
  PieChart,
  FileBarChart,
  Globe,
  Search,
  PenTool,
  Key,
  DollarSign,
  Landmark,
  Clock,
};

/** Renders the lucide icon chosen in the CMS, falling back to ShieldCheck. */
export const CmsIcon: React.FC<{
  name: string;
  size?: number;
  className?: string;
}> = ({ name, size = 24, className }) => {
  const Icon = CMS_LUCIDE_ICONS[name] || ShieldCheck;
  return <Icon size={size} className={className} />;
};
