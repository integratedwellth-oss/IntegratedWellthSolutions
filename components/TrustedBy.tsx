import React, { useMemo } from 'react';
import RevealOnScroll from './RevealOnScroll';
import { useCmsValues } from '../src/cms/ContentProvider';
import { CmsIcon } from '../src/cms/icons';

interface TrustedByValues {
  [key: string]: unknown;
  name: string;
  label: string;
  caption?: string;
  iconName: string;
  order?: number;
}

const TrustedBy: React.FC = () => {
  const rawLogos = useCmsValues<TrustedByValues>('trustedBy');
  const logos = useMemo(
    () =>
      [...rawLogos].sort(
        (a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER)
      ),
    [rawLogos]
  );

  if (logos.length === 0) return null;

  return (
    <div className="bg-white border-b border-brand-900/5 py-12 md:py-16">
      <div className="max-w-7xl mx-auto px-6">
        <p className="text-center text-[10px] font-black text-brand-900/30 uppercase tracking-[0.5em] mb-12">
          Aligned with Industry Standards
        </p>

        <div className="flex flex-wrap justify-center gap-10 md:gap-24 items-center">
          {logos.map((logo, idx) => (
            <div
              key={idx}
              className="flex items-center gap-4 group cursor-default transition-all duration-500 opacity-40 hover:opacity-100"
            >
              <div className="w-12 h-12 rounded-full bg-brand-50 flex items-center justify-center text-brand-900 group-hover:bg-brand-900 group-hover:text-brand-gold transition-all duration-500 shadow-sm border border-brand-900/5">
                <CmsIcon name={logo.iconName} size={20} />
              </div>
              <div className="flex flex-col">
                <span className="text-xl md:text-2xl font-black text-brand-900 tracking-tighter uppercase leading-none">
                  {logo.name}
                </span>
                <span className="text-[8px] font-bold text-brand-900/40 uppercase tracking-widest mt-1">
                  {logo.caption || logo.label || 'Verified Entity'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TrustedBy;
