import React from 'react';
import Hero from '../Hero';
import TrustedBy from '../TrustedBy';
import Services from '../Services';
import RevealOnScroll from '../RevealOnScroll';
import Button from '../Button';
import NewsTicker from '../NewsTicker';
import { Sparkles, HeartHandshake } from 'lucide-react';
import StrategicJourney from '../StrategicJourney';
import Testimonials from '../Testimonials';
import Gallery from '../Gallery';
import { useContactInfo } from '../../src/cms/ContentProvider';

interface HomeProps {
  onOpenAssessment: () => void;
}

const Home: React.FC<HomeProps> = ({ onOpenAssessment }) => {
  const CONTACT_INFO = useContactInfo();
  return (
    <div className="space-y-0 bg-white">
      <Hero />

      {/* Vision & Mission */}
      <section id="vision-mission" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-8">
          <RevealOnScroll>
            <div className="h-full p-10 rounded-[2rem] border border-brand-900/10 bg-brand-50/50">
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-brand-gold mb-4">The Vision</p>
              <h2 className="text-2xl font-black text-brand-900 mb-4 tracking-tight">Where We Are Going</h2>
              <p className="text-brand-900/70 leading-relaxed">
                To be the leading holistic empowerment partner in Africa, driving financial confidence, emotional resilience, and professional excellence.
              </p>
            </div>
          </RevealOnScroll>
          <RevealOnScroll delay={0.15}>
            <div className="h-full p-10 rounded-[2rem] border border-brand-900/10 bg-brand-900 text-white">
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-brand-gold mb-4">The Mission</p>
              <h2 className="text-2xl font-black mb-4 tracking-tight">What We Do Every Day</h2>
              <p className="text-white/70 leading-relaxed">
                To empower clients with integrated solutions that blend high-tech financial management, behavioral intelligence, and professional development.
              </p>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      <TrustedBy />
      <NewsTicker />

      <Testimonials />

      <div id="services-anchor">
        <Services />
      </div>

      <div id="protocol">
        <StrategicJourney />
      </div>

      <section className="py-40 bg-brand-900 relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="flex flex-col items-center text-center">
            <RevealOnScroll>
              <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full border border-white/10 bg-white/5 backdrop-blur-md mb-12 text-brand-gold">
                <HeartHandshake size={18} />
                <span className="text-[10px] font-black uppercase tracking-[0.4em]">Sovereign Accountability</span>
              </div>
            </RevealOnScroll>
            <RevealOnScroll delay={0.2}>
              <h2 className="text-5xl md:text-7xl lg:text-8xl font-sora font-extrabold text-white tracking-tighter leading-[0.9] mb-12">
                THE "LONELY <br/> JOURNEY" <span className="text-brand-gold italic">ENDS HERE.</span>
              </h2>
            </RevealOnScroll>
            <RevealOnScroll delay={0.6}>
              <div className="flex flex-col sm:flex-row gap-6">
                <Button 
                  onClick={() => window.location.hash = '#accountability'}
                  size="lg" 
                  className="rounded-full px-16 py-8 text-xl bg-brand-gold text-brand-900 font-black uppercase tracking-widest hover:bg-white transition-all shadow-2xl"
                >
                  Enter Sovereignty
                </Button>
              </div>
            </RevealOnScroll>
          </div>
        </div>
      </section>

      <Gallery />
      
      <section className="py-40 bg-white relative flex flex-col items-center justify-center text-center px-6 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.05] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#134e4a 1px, transparent 1px)', backgroundSize: '80px 80px' }}></div>
        
        <RevealOnScroll>
          <div className="space-y-12">
            <div className="flex justify-center mb-10">
              <div className="w-24 h-24 bg-brand-900 rounded-[2rem] flex items-center justify-center shadow-2xl animate-float">
                <Sparkles className="text-brand-gold" size={40} />
              </div>
            </div>
            <h2 className="text-6xl md:text-8xl lg:text-9xl font-sora font-black text-brand-900 tracking-tighter leading-[0.8]">
              LEGACY <br/> <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-900 via-brand-700 to-brand-gold italic">SECURED.</span>
            </h2>
            <div className="flex flex-col sm:flex-row justify-center items-center gap-8 pt-12">
              <Button 
                onClick={() => window.open(CONTACT_INFO.calendlyUrl, '_blank')}
                size="lg"
                className="rounded-full px-16 py-8 text-xl font-black bg-brand-900 shadow-2xl hover:bg-brand-gold hover:text-brand-900 transition-all border border-white/10 hover:scale-105"
              >
                CONSULT LEADERSHIP
              </Button>
            </div>
          </div>
        </RevealOnScroll>
      </section>
    </div>
  );
};

export default Home;
