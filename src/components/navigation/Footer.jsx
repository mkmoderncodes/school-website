import { FacebookIcon, TwitterIcon, InstagramIcon, YoutubeIcon, LinkedinIcon } from '../ui/SocialIcons';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, MapPin, Phone, Mail, ArrowRight } from 'lucide-react';
import { SCHOOL } from '../../constants';
import toast from 'react-hot-toast';

const Footer = () => {
  const [email, setEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email) return;
    setSubscribing(true);
    await new Promise((r) => setTimeout(r, 800));
    toast.success('Thank you for subscribing to our newsletter!');
    setEmail('');
    setSubscribing(false);
  };

  return (
    <footer className="bg-navy-950 text-white">
      {/* Main footer */}
      <div className="container-max section-padding pb-12 pt-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* School info */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 bg-white/10 rounded-sm flex items-center justify-center">
                <GraduationCap className="text-gold-500" size={24} />
              </div>
              <div>
                <div className="font-serif text-lg font-700 text-white leading-tight">{SCHOOL.name}</div>
                {SCHOOL.founded && <div className="font-sans text-xs text-gold-500 tracking-widest uppercase">Est. {SCHOOL.founded}</div>}
              </div>
            </div>
            <p className="font-sans text-sm text-gray-400 leading-relaxed mb-5">
              {SCHOOL.mission.substring(0, 160)}...
            </p>
            <div className="flex items-center gap-3">
              {[
                { icon: FacebookIcon, href: SCHOOL.social.facebook },
                { icon: TwitterIcon, href: SCHOOL.social.twitter },
                { icon: InstagramIcon, href: SCHOOL.social.instagram },
                { icon: YoutubeIcon, href: SCHOOL.social.youtube },
                { icon: LinkedinIcon, href: SCHOOL.social.linkedin },
              ].filter(({ href }) => href).map(({ icon: Icon, href }) => (
                <a key={href} href={href} target="_blank" rel="noreferrer"
                  className="w-8 h-8 rounded-sm bg-white/10 flex items-center justify-center text-gray-400 hover:bg-gold-600 hover:text-white transition-all duration-200">
                  <Icon size={14} />
                </a>
              ))}
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="font-serif text-base text-white mb-5">Quick Links</h4>
            <div className="w-10 h-0.5 bg-gold-600 mb-5" />
            <ul className="space-y-2.5">
              {[
                { label: 'About Us', path: '/about' },
                { label: 'Academic Programmes', path: '/academics' },
                { label: 'Admissions', path: '/admissions' },
                { label: 'School Gallery', path: '/gallery' },
                { label: 'News & Events', path: '/news' },
                { label: 'Contact Us', path: '/contact' },
                { label: 'Staff Directory', path: '/staff' },
                { label: 'Parent Portal', path: '/parent' },
              ].map((link) => (
                <li key={link.path}>
                  <Link to={link.path} className="font-sans text-sm text-gray-400 hover:text-gold-400 transition-colors flex items-center gap-1.5 group">
                    <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-serif text-base text-white mb-5">Contact Information</h4>
            <div className="w-10 h-0.5 bg-gold-600 mb-5" />
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <MapPin size={16} className="text-gold-500 flex-shrink-0 mt-0.5" />
                <span className="font-sans text-sm text-gray-400">{SCHOOL.address}</span>
              </li>
              {SCHOOL.phone.map((p) => (
                <li key={p} className="flex items-center gap-3">
                  <Phone size={16} className="text-gold-500 flex-shrink-0" />
                  <a href={`tel:${p}`} className="font-sans text-sm text-gray-400 hover:text-gold-400 transition-colors">{p}</a>
                </li>
              ))}
              {SCHOOL.email && (
                <li className="flex items-center gap-3">
                  <Mail size={16} className="text-gold-500 flex-shrink-0" />
                  <a href={`mailto:${SCHOOL.email}`} className="font-sans text-sm text-gray-400 hover:text-gold-400 transition-colors">{SCHOOL.email}</a>
                </li>
              )}
            </ul>
            <div className="mt-5 p-4 bg-white/5 rounded-sm">
              <p className="font-sans text-xs text-gray-300 font-600 mb-2">Office Hours</p>
              <p className="font-sans text-xs text-gray-500">{SCHOOL.officeHours.weekdays}</p>
              <p className="font-sans text-xs text-gray-500">{SCHOOL.officeHours.saturday}</p>
            </div>
          </div>

          {/* Newsletter */}
          <div>
            <h4 className="font-serif text-base text-white mb-5">Newsletter</h4>
            <div className="w-10 h-0.5 bg-gold-600 mb-5" />
            <p className="font-sans text-sm text-gray-400 mb-5 leading-relaxed">
              Subscribe to receive school news, event updates, and important announcements directly in your inbox.
            </p>
            <form onSubmit={handleSubscribe}>
              <div className="flex flex-col gap-3">
                <input
                  type="email"
                  placeholder="Your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full bg-white/10 border border-white/20 text-white placeholder-gray-500 font-sans text-sm px-4 py-3 rounded-sm focus:outline-none focus:border-gold-500 transition-colors"
                />
                <button type="submit" disabled={subscribing} className="btn-primary w-full justify-center py-3 text-xs">
                  {subscribing ? 'Subscribing...' : 'Subscribe Now'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="container-max px-4 py-5 flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="font-sans text-xs text-gray-500">
            © {new Date().getFullYear()} {SCHOOL.name}. All rights reserved.
          </p>
          <div className="flex items-center gap-5">
            {['Privacy Policy', 'Terms of Use', 'Safeguarding Policy'].map((item) => (
              <Link key={item} to="#" className="font-sans text-xs text-gray-500 hover:text-gold-400 transition-colors">
                {item}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
