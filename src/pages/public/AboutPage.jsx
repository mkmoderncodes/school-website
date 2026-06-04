import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { Shield, Target, Eye, Award } from "lucide-react";
import { SCHOOL } from "../../constants";
import { teacherService } from "../../services/supabaseService";

const FadeIn = ({ children, delay = 0, className = "" }) => {
  const [ref, inView] = useInView({ triggerOnce: true, threshold: 0.1 });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

const PageHero = ({ title, subtitle, image }) => (
  <div className="relative h-72 md:h-96 overflow-hidden">
    <img src={image} alt={title} className="w-full h-full object-cover" />
    <div className="absolute inset-0 bg-navy-950/75" />
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="font-sans text-xs text-gold-400 uppercase tracking-widest mb-3"
      >
        {subtitle}
      </motion.p>
      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="font-serif text-4xl md:text-5xl text-white"
      >
        {title}
      </motion.h1>
    </div>
  </div>
);

const AboutPage = () => {
  const [teachers, setTeachers] = useState([]);

  useEffect(() => {
    const fetchTeachers = async () => {
      try {
        const data = await teacherService.getAll();
        setTeachers(data || []);
      } catch (err) {
        console.error("Error loading teachers:", err);
      }
    };
    fetchTeachers();
  }, []);

  const leadership = teachers.filter((s) => s.isLeadership);

  return (
    <div>
      <PageHero
        title={`About ${SCHOOL.name}`}
        subtitle="Our Story"
        image="https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=1400&q=80"
      />

      {/* Mission & Vision */}
      <section id="vision" className="section-padding bg-white">
        <div className="container-max">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
            <FadeIn>
              <p className="section-label">Who We Are</p>
              <h2 className="section-title mb-4">Our Story & Heritage</h2>
              <div className="gold-divider" />
              <p className="font-sans text-gray-600 leading-relaxed mb-4">
                Established in {SCHOOL.founded}, {SCHOOL.name} began as a small
                institution with a bold vision: to create a school where
                academic excellence and strong moral character are inseparable.
                Over two decades later, that vision has shaped thousands of
                graduates who are making meaningful contributions across Ghana
                and the world.
              </p>
              <p className="font-sans text-gray-600 leading-relaxed mb-4">
                We operate from a modern, purpose-built campus equipped with
                science laboratories, an ICT centre, a library, sports
                facilities, and dedicated spaces for the arts and early
                childhood education.
              </p>
              <p className="font-sans text-gray-600 leading-relaxed">
                Today, {SCHOOL.name} is recognised as one of the leading basic
                schools in the region, known for consistently outstanding BECE
                results, a rich extracurricular culture, and a deep commitment
                to the holistic development of every learner.
              </p>
            </FadeIn>

            <FadeIn delay={0.2}>
              <div className="space-y-6">
                {[
                  {
                    icon: Eye,
                    title: "Our Vision",
                    text: SCHOOL.vision,
                    color: "bg-navy-900",
                  },
                  {
                    icon: Target,
                    title: "Our Mission",
                    text: SCHOOL.mission,
                    color: "bg-gold-600",
                  },
                  {
                    icon: Shield,
                    title: "Our Motto",
                    text: SCHOOL.motto,
                    color: "bg-navy-700",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="p-6 border border-gray-200 rounded-sm hover:shadow-md transition-shadow"
                    >
                      <div
                        className={`inline-flex items-center justify-center w-10 h-10 rounded-sm ${item.color} mb-4`}
                      >
                        <Icon size={18} className="text-white" />
                      </div>
                      <h3 className="font-serif text-lg text-navy-900 mb-2">
                        {item.title}
                      </h3>
                      <p className="font-sans text-sm text-gray-600 leading-relaxed">
                        {item.text}
                      </p>
                    </div>
                  );
                })}
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="section-padding bg-gray-50">
        <div className="container-max">
          <FadeIn className="text-center mb-12">
            <p className="section-label">What Guides Us</p>
            <h2 className="section-title">Our Core Values</h2>
            <div className="gold-divider-center" />
          </FadeIn>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              "Integrity",
              "Excellence",
              "Respect",
              "Innovation",
              "Inclusivity",
              "Service",
            ].map((value, i) => (
              <FadeIn key={value} delay={i * 0.07}>
                <div className="bg-white border border-gray-200 p-6 text-center rounded-sm hover:border-gold-400 hover:shadow-md transition-all">
                  <div className="w-10 h-10 rounded-full bg-navy-900 mx-auto mb-3 flex items-center justify-center">
                    <Award size={16} className="text-gold-400" />
                  </div>
                  <p className="font-serif text-sm text-navy-900">{value}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* Leadership */}
      <section id="leadership" className="section-padding bg-white">
        <div className="container-max">
          <FadeIn className="text-center mb-12">
            <p className="section-label">Our Leadership</p>
            <h2 className="section-title">Meet the Leadership Team</h2>
            <div className="gold-divider-center" />
          </FadeIn>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {leadership.map((member, i) => (
              <FadeIn key={member.id} delay={i * 0.1}>
                <div className="text-center group">
                  <div className="relative inline-block mb-5">
                    <img
                      src={member.image}
                      alt={member.name}
                      className="w-36 h-36 rounded-full object-cover mx-auto border-4 border-white shadow-lg group-hover:shadow-xl transition-shadow"
                    />
                    <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-gold-600 text-white text-xs font-600 px-3 py-1 rounded-full whitespace-nowrap">
                      {member.department}
                    </div>
                  </div>
                  <h3 className="font-serif text-xl text-navy-900 mt-4 mb-1">
                    {member.name}
                  </h3>
                  <p className="font-sans text-sm text-gold-700 mb-3">
                    {member.role}
                  </p>
                  <p className="font-sans text-xs text-gray-500 mb-3">
                    {member.qualification}
                  </p>
                  {member.bio && (
                    <p className="font-sans text-sm text-gray-600 leading-relaxed">
                      {member.bio}
                    </p>
                  )}
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* Achievements */}
      <section className="section-padding bg-navy-950 text-white">
        <div className="container-max">
          <FadeIn className="text-center mb-12">
            <p className="font-sans text-xs text-gold-400 uppercase tracking-widest mb-3">
              Recognition
            </p>
            <h2 className="font-serif text-4xl text-white">
              Awards & Achievements
            </h2>
            <div className="gold-divider-center" />
          </FadeIn>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                year: "2024",
                award: "Best Basic School – Greater Accra Region",
                body: "Ghana Education Service",
              },
              {
                year: "2023",
                award: "National STEM Excellence Award",
                body: "Ministry of Education",
              },
              {
                year: "2022",
                award: "Top BECE Performance – Regional",
                body: "WAEC Ghana",
              },
              {
                year: "2021",
                award: "School of the Year – Private Sector",
                body: "GNA Education Awards",
              },
            ].map((item, i) => (
              <FadeIn key={item.award} delay={i * 0.1}>
                <div className="border border-white/10 p-6 hover:border-gold-500 transition-colors rounded-sm">
                  <div className="font-sans text-3xl font-700 text-gold-400 mb-3">
                    {item.year}
                  </div>
                  <h3 className="font-serif text-sm text-white mb-2">
                    {item.award}
                  </h3>
                  <p className="font-sans text-xs text-gray-500">{item.body}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default AboutPage;
