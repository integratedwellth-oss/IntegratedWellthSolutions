import React from 'react';
import { Facebook, Instagram, ArrowRight, Users, Globe, Linkedin, Youtube } from 'lucide-react';
import { openCookieSettings } from '../src/consent';
import { useContactInfo, useSiteSettings } from '../src/cms/ContentProvider';

const TikTokIcon = ({ size = 20 }: { size?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
  </svg>
);

function SocialIcon({ platform, size }: { platform: string; size: number }) {
  switch ((platform || '').toLowerCase()) {
    case 'facebook':
      return <Facebook size={size} />;
    case 'instagram':
      return <Instagram size={size} />;
    case 'tiktok':
      return <TikTokIcon size={size} />;
    case 'linkedin':
      return <Linkedin size={size} />;
    case 'youtube':
      return <Youtube size={size} />;
    default:
      return <Globe size={size} />;
  }
}

const Footer: React.FC = () => {
  const settings = useSiteSettings();
  const contact = useContactInfo();
  const { footer } = settings;

  return (
    <footer className="bg-[#0f172a] text-white pt-20 pb-10">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
          <div className="space-y-6">
            <div className="text-3xl font-bold tracking-tighter">
              {settings.brandName}
            </div>
            <p className="text-gray-400 text-sm leading-relaxed max-w-xs font-medium">
              {footer.blurb || settings.shortDescription}
            </p>
            <div className="space-y-2 text-sm text-gray-400">
              <p>
                <a href={`mailto:${contact.email}`} className="hover:text-brand-gold transition-colors">
                  {contact.email}
                </a>
              </p>
              <p>
                <a href={`tel:${contact.phone.replace(/\s+/g, '')}`} className="hover:text-brand-gold transition-colors">
                  {contact.phone}
                </a>
              </p>
              <p>
                <a href={contact.website} target="_blank" rel="noopener noreferrer" className="hover:text-brand-gold transition-colors">
                  {contact.website}
                </a>
              </p>
              <p className="leading-relaxed">{contact.address}</p>
            </div>
          </div>

          <div>
            <h4 className="font-bold text-xl mb-6 text-white tracking-tight">Quick Links</h4>
            <ul className="space-y-4 text-gray-400 text-sm font-bold">
              {settings.navLinks.map(link => (
                <li key={link.hash}>
                  <a href={link.hash} className="hover:text-brand-gold transition-colors">{link.label}</a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-xl mb-6 text-white tracking-tight">Legal</h4>
            <ul className="space-y-4 text-gray-400 text-sm font-bold">
              {(footer.legalLinks || []).map((link) => (
                <li key={`${link.hash}-${link.label}`}>
                  {link.hash === '#cookies' || /cookie/i.test(link.label) ? (
                    <button onClick={openCookieSettings} className="hover:text-brand-gold transition-colors">
                      {link.label}
                    </button>
                  ) : (
                    <a href={link.hash} className="hover:text-brand-gold transition-colors">{link.label}</a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-8">
            <h4 className="font-bold text-xl mb-6 text-white tracking-tight">Connect</h4>
            <div className="flex flex-wrap gap-4">
              {settings.socialLinks.map((social, index) => (
                <a
                  key={`${social.platform}-${index}`}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.platform}
                  className="bg-white/10 p-3 rounded-full hover:bg-brand-gold hover:text-brand-900 transition-all"
                >
                  <SocialIcon platform={social.platform} size={20} />
                </a>
              ))}
            </div>

            <a href={footer.ctaHash || '#accountability'} className="group flex items-center gap-4 bg-brand-gold text-brand-900 px-6 py-4 rounded-full shadow-[0_15px_40px_rgba(212,175,55,0.2)] hover:scale-105 transition-all w-fit">
              <div className="w-10 h-10 bg-brand-900/10 rounded-full flex items-center justify-center">
                <Users size={20} />
              </div>
              <div className="text-left">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 leading-none mb-1">{footer.ctaLabel}</p>
                <p className="font-sora font-extrabold text-sm leading-none whitespace-nowrap">{footer.ctaTitle}</p>
              </div>
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </a>
          </div>
        </div>

        <div className="border-t border-white/5 pt-10 text-center text-[11px] font-bold text-gray-500 uppercase tracking-widest">
          <p>© {new Date().getFullYear()} {settings.brandName}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
