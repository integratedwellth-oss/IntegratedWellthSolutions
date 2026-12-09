import React from 'react';
import { ArrowLeft } from 'lucide-react';
import Button from './Button';

const PrivacyPolicy: React.FC = () => {
  return (
    <div className="pt-24 pb-20 bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <Button 
          variant="outline" 
          onClick={() => window.location.hash = '#home'} 
          className="mb-8 flex items-center gap-2"
        >
          <ArrowLeft size={16} /> Back to Home
        </Button>

        <h1 className="text-3xl font-bold text-gray-900 mb-8">Privacy Policy</h1>
        
        <div className="space-y-6 text-gray-600">
          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-2">1. Introduction</h2>
            <p>Integrated Wellth Solutions ("we", "us") is committed to protecting your personal information in accordance with the Protection of Personal Information Act (POPIA) and GDPR where applicable.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-2">2. Information We Collect</h2>
            <p>We may collect:</p>
            <ul className="list-disc ml-5 mt-2">
              <li>Contact details (Name, Email, Phone) via forms and Calendly.</li>
              <li>Business financial details provided during consultations.</li>
              <li>Usage data via cookies to improve website performance.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-2">3. How We Use Your Information</h2>
            <p>Your data is used to:</p>
            <ul className="list-disc ml-5 mt-2">
              <li>Provide requested consulting services.</li>
              <li>Communicate regarding appointments and workshops.</li>
              <li>Comply with SARS and other legal obligations.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-2">4. Your Rights</h2>
            <p>You have the right to request access to, correction of, or deletion of your personal data. Contact our Information Officer at info@integratedwellth.co.za.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-2">5. Cookies, Consent & Optional Vendors</h2>
            <p>
              We use strictly necessary first-party storage to run the site (for example, the initial
              loader state). With your explicit acceptance we load optional analytics: <strong>Google Analytics 4</strong>{' '}
              (Google Ireland Ltd / Google LLC), which sets cookies (such as <code>_ga</code>) and records pages
              visited, device and browser information, approximate location and interactions, to help us improve
              the website. Google Analytics is only loaded after you click Accept; declining means no Google
              Analytics request is made and no analytics cookie is set. Optional third-party scripts such as
              booking widgets follow the same rule. Fonts are self-hosted, so no third-party font request is made
              before consent. You can change your choice at any time via the footer&apos;s &quot;Cookie
              Settings&quot; control.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;