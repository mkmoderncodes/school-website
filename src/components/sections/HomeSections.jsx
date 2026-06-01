import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import {
  CheckCircle,
  ArrowRight,
  Star,
  Calendar,
  BookOpen,
  Award,
  Users,
  Globe,
  ChevronRight,
} from "lucide-react";
import { SCHOOL, PROGRAMS } from "../../constants";
import {
  MOCK_TESTIMONIALS,
  MOCK_EVENTS,
  MOCK_BLOG_POSTS,
} from "../../data/mockData";
import { formatDate, truncateText } from "../../utils/helpers";

const FadeIn = ({ children, delay = 0, className = "" }) => {
  const [ref, inView] = useInView({ triggerOnce: true, threshold: 0.1 });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

// ─── Welcome Section ──────────────────────────────────────────────────────────
export const WelcomeSection = () => (
  <section className="section-padding bg-white">
    <div className="container-max">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
        <FadeIn>
          <div>
            <p className="section-label">Welcome to {SCHOOL.name}</p>
            <h2 className="section-title mb-4">
              A Legacy of Academic
              <br />
              <span className="text-gold-600 italic">Excellence</span>
            </h2>
            <div className="gold-divider" />
            <p className="font-sans text-gray-600 leading-relaxed mb-5">
              Founded in {SCHOOL.founded}, {SCHOOL.name} has been at the
              forefront of quality education in Ghana for over two decades. We
              nurture curious, confident, and compassionate individuals who are
              equipped to thrive in an ever-changing world.
            </p>
            <p className="font-sans text-gray-600 leading-relaxed mb-8">
              From our nurturing Crèche to our rigorous Junior High School
              programme, every level of our curriculum is carefully designed to
              challenge, inspire, and support each learner.
            </p>
            <div className="space-y-3 mb-8">
              {[
                "GES-accredited curriculum with international enrichment",
                "Expert teachers with proven academic credentials",
                "State-of-the-art ICT, Science, and STEM facilities",
                "Strong focus on character and values education",
              ].map((point) => (
                <div key={point} className="flex items-start gap-3">
                  <CheckCircle
                    size={18}
                    className="text-gold-600 flex-shrink-0 mt-0.5"
                  />
                  <span className="font-sans text-sm text-gray-700">
                    {point}
                  </span>
                </div>
              ))}
            </div>
            <Link
              to="/about"
              className="btn-outline inline-flex items-center gap-2"
            >
              Learn More About Us <ArrowRight size={16} />
            </Link>
          </div>
        </FadeIn>

        <FadeIn delay={0.2}>
          <div className="relative">
            <div className="grid grid-cols-2 gap-4">
              <img
                src="https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=600&q=80"
                alt="Students learning"
                className="rounded-sm w-full h-64 object-cover"
              />
              <img
                src="https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=600&q=80"
                alt="Classroom"
                className="rounded-sm w-full h-64 object-cover mt-8"
              />
              <img
                src="https://images.unsplash.com/photo-1532094349884-543559c17c86?w=600&q=80"
                alt="Lab"
                className="rounded-sm w-full h-48 object-cover -mt-4"
              />
              <img
                src="https://images.unsplash.com/photo-1577896851231-70ef18881754?w=600&q=80"
                alt="Teacher"
                className="rounded-sm w-full h-48 object-cover mt-4"
              />
            </div>
            <div className="absolute -bottom-6 -left-6 bg-navy-900 text-white p-6 rounded-sm shadow-xl">
              <div className="font-serif text-4xl text-gold-400">20+</div>
              <div className="font-sans text-xs text-gray-300 uppercase tracking-wide mt-1">
                Years of Excellence
              </div>
            </div>
          </div>
        </FadeIn>
      </div>
    </div>
  </section>
);

// ─── Why Choose Us ────────────────────────────────────────────────────────────
export const WhyChooseUsSection = () => {
  const reasons = [
    {
      icon: Award,
      title: "Academic Excellence",
      description:
        "Consistently high BECE pass rates and national competition achievements driven by passionate, expert educators.",
    },
    {
      icon: Users,
      title: "Holistic Development",
      description:
        "Sport, arts, debate, clubs, and community service complement academics for well-rounded personal growth.",
    },
    {
      icon: BookOpen,
      title: "Modern Curriculum",
      description:
        "GES curriculum enriched with international standards, STEM, coding, and critical thinking methodologies.",
    },
    {
      icon: Globe,
      title: "Global Perspective",
      description:
        "Partnerships with international schools, exchange programmes, and a globally minded teaching philosophy.",
    },
    {
      icon: CheckCircle,
      title: "Safe & Nurturing",
      description:
        "A fully safeguarded, inclusive campus where every child feels safe, respected, and genuinely valued.",
    },
    {
      icon: Star,
      title: "Proven Track Record",
      description:
        "Thousands of graduates in leading SHS institutions, universities, and professions across Ghana and beyond.",
    },
  ];

  return (
    <section className="section-padding bg-gray-50">
      <div className="container-max">
        <FadeIn className="text-center max-w-2xl mx-auto mb-14">
          <p className="section-label">Why Families Choose Us</p>
          <h2 className="section-title">{`The ${SCHOOL.name} Difference`}</h2>
          <div className="gold-divider-center" />
          <p className="section-subtitle mx-auto text-center">
            We don't just educate — we inspire, challenge, and equip every
            student with the tools to lead a purposeful life.
          </p>
        </FadeIn>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reasons.map((reason, i) => {
            const Icon = reason.icon;
            return (
              <FadeIn key={reason.title} delay={i * 0.08}>
                <div className="bg-white p-8 border border-gray-200 hover:border-gold-400 hover:shadow-lg transition-all duration-300 group card-hover">
                  <div className="w-12 h-12 bg-navy-50 rounded-sm flex items-center justify-center mb-5 group-hover:bg-navy-900 transition-colors">
                    <Icon
                      size={22}
                      className="text-navy-800 group-hover:text-gold-400 transition-colors"
                    />
                  </div>
                  <h3 className="font-serif text-lg text-navy-900 mb-3">
                    {reason.title}
                  </h3>
                  <p className="font-sans text-sm text-gray-600 leading-relaxed">
                    {reason.description}
                  </p>
                </div>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
};

// ─── Programs Section ─────────────────────────────────────────────────────────
export const ProgramsSection = () => (
  <section className="section-padding bg-white">
    <div className="container-max">
      <FadeIn className="text-center max-w-2xl mx-auto mb-14">
        <p className="section-label">Our Academic Programmes</p>
        <h2 className="section-title">Education for Every Stage</h2>
        <div className="gold-divider-center" />
        <p className="section-subtitle mx-auto text-center">
          From first steps to final exams, our programmes are designed to meet
          learners exactly where they are.
        </p>
      </FadeIn>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {PROGRAMS.map((prog, i) => (
          <FadeIn key={prog.id} delay={i * 0.08}>
            <Link
              to={`/academics/${prog.slug}`}
              className="group block overflow-hidden border border-gray-200 hover:border-navy-300 hover:shadow-xl transition-all duration-300 rounded-sm"
            >
              <div className="relative h-48 overflow-hidden">
                <img
                  src={prog.image}
                  alt={prog.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-navy-950/30 group-hover:bg-navy-950/20 transition-colors" />
                <div className="absolute top-4 left-4">
                  <span className="font-sans text-xs font-600 text-white bg-gold-600 px-3 py-1 rounded-sm uppercase tracking-wide">
                    {prog.ageRange}
                  </span>
                </div>
              </div>
              <div className="p-6">
                <h3 className="font-serif text-xl text-navy-900 mb-2 group-hover:text-gold-700 transition-colors">
                  {prog.name}
                </h3>
                <p className="font-sans text-sm text-gray-600 leading-relaxed mb-4">
                  {prog.description}
                </p>
                <div className="flex items-center gap-1 font-sans text-xs font-600 text-navy-700 group-hover:text-gold-600 transition-colors">
                  Learn more{" "}
                  <ChevronRight
                    size={14}
                    className="group-hover:translate-x-1 transition-transform"
                  />
                </div>
              </div>
            </Link>
          </FadeIn>
        ))}

        {/* Enroll CTA card */}
        <FadeIn delay={PROGRAMS.length * 0.08}>
          <div className="bg-navy-950 p-8 flex flex-col justify-between rounded-sm h-full min-h-[300px]">
            <div>
              <p className="font-sans text-xs text-gold-400 uppercase tracking-widest mb-3">
                Ready to Join?
              </p>
              <h3 className="font-serif text-2xl text-white mb-4">
                Begin Your Child's Journey With Us
              </h3>
              <p className="font-sans text-sm text-gray-400 leading-relaxed">
                Applications for the 2025/2026 academic year are open. Spaces
                are limited across all levels.
              </p>
            </div>
            <Link
              to="/admissions"
              className="btn-primary mt-6 inline-flex items-center gap-2"
            >
              Apply Now <ArrowRight size={16} />
            </Link>
          </div>
        </FadeIn>
      </div>
    </div>
  </section>
);

// ─── Statistics Section ───────────────────────────────────────────────────────
export const StatisticsSection = () => {
  const stats = [
    {
      value: SCHOOL.stats.students,
      label: "Students Enrolled",
      description: "Across all levels",
    },
    {
      value: SCHOOL.stats.teachers,
      label: "Qualified Educators",
      description: "Certified professionals",
    },
    {
      value: SCHOOL.stats.graduateRate,
      label: "Graduation Rate",
      description: "Annual completion",
    },
    {
      value: SCHOOL.stats.universities,
      label: "Partner Institutions",
      description: "SHS & Universities",
    },
  ];

  return (
    <section className="py-20 bg-navy-900 relative overflow-hidden">
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=1400&q=60')`,
          backgroundSize: "cover",
        }}
      />
      <div className="container-max px-4 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {stats.map((stat, i) => (
            <FadeIn key={stat.label} delay={i * 0.1} className="text-center">
              <div className="font-serif text-5xl lg:text-6xl text-gold-400 mb-2">
                {stat.value}
              </div>
              <div className="font-sans text-sm font-600 text-white uppercase tracking-wide mb-1">
                {stat.label}
              </div>
              <div className="font-sans text-xs text-gray-500">
                {stat.description}
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
};

// ─── Testimonials Section ─────────────────────────────────────────────────────
export const TestimonialsSection = () => (
  <section className="section-padding bg-gray-50">
    <div className="container-max">
      <FadeIn className="text-center max-w-2xl mx-auto mb-14">
        <p className="section-label">Parent Testimonials</p>
        <h2 className="section-title">What Our Families Say</h2>
        <div className="gold-divider-center" />
      </FadeIn>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {MOCK_TESTIMONIALS.map((t, i) => (
          <FadeIn key={t.id} delay={i * 0.1}>
            <div className="bg-white p-8 border border-gray-200 card-hover rounded-sm">
              <div className="flex gap-1 mb-4">
                {[...Array(t.rating)].map((_, j) => (
                  <Star
                    key={j}
                    size={14}
                    className="fill-gold-500 text-gold-500"
                  />
                ))}
              </div>
              <blockquote className="font-serif text-lg text-navy-800 italic leading-relaxed mb-6">
                "{truncateText(t.quote, 200)}"
              </blockquote>
              <div className="flex items-center gap-4 pt-4 border-t border-gray-100">
                <img
                  src={t.avatar}
                  alt={t.name}
                  className="w-12 h-12 rounded-full object-cover"
                />
                <div>
                  <div className="font-sans text-sm font-600 text-navy-900">
                    {t.name}
                  </div>
                  <div className="font-sans text-xs text-gray-500">
                    {t.role}
                  </div>
                </div>
              </div>
            </div>
          </FadeIn>
        ))}
      </div>
    </div>
  </section>
);

// ─── Events Section ───────────────────────────────────────────────────────────
export const EventsSection = () => {
  const upcoming = MOCK_EVENTS.slice(0, 3);
  return (
    <section className="section-padding bg-white">
      <div className="container-max">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
          <FadeIn>
            <p className="section-label">School Calendar</p>
            <h2 className="section-title">Upcoming Events</h2>
            <div className="gold-divider" />
          </FadeIn>
          <FadeIn>
            <Link
              to="/events"
              className="btn-outline text-sm inline-flex items-center gap-2"
            >
              View All Events <ArrowRight size={16} />
            </Link>
          </FadeIn>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {upcoming.map((event, i) => (
            <FadeIn key={event.id} delay={i * 0.1}>
              <div className="group border border-gray-200 rounded-sm overflow-hidden hover:shadow-lg transition-all duration-300">
                <div className="relative h-44 overflow-hidden">
                  <img
                    src={event.image}
                    alt={event.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-4 left-4 bg-navy-950 text-white px-3 py-1.5 rounded-sm text-center min-w-[60px]">
                    <div className="font-serif text-xl leading-tight">
                      {new Date(event.date).getDate()}
                    </div>
                    <div className="font-sans text-xs uppercase tracking-wide">
                      {new Date(event.date).toLocaleString("en", {
                        month: "short",
                      })}
                    </div>
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar size={12} className="text-gold-600" />
                    <span className="font-sans text-xs text-gold-600 uppercase tracking-wide">
                      {event.category}
                    </span>
                  </div>
                  <h3 className="font-serif text-base text-navy-900 mb-2 group-hover:text-gold-700 transition-colors">
                    {event.title}
                  </h3>
                  <p className="font-sans text-xs text-gray-500">
                    {event.location} · {event.time}
                  </p>
                </div>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
};

// ─── News Section ─────────────────────────────────────────────────────────────
export const NewsSection = () => {
  const posts = MOCK_BLOG_POSTS.slice(0, 3);
  return (
    <section className="section-padding bg-gray-50">
      <div className="container-max">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
          <FadeIn>
            <p className="section-label">Latest News</p>
            <h2 className="section-title">From Our School</h2>
            <div className="gold-divider" />
          </FadeIn>
          <FadeIn>
            <Link
              to="/news"
              className="btn-outline text-sm inline-flex items-center gap-2"
            >
              All News <ArrowRight size={16} />
            </Link>
          </FadeIn>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {posts.map((post, i) => (
            <FadeIn key={post.id} delay={i * 0.1}>
              <Link
                to={`/news/${post.slug}`}
                className="group block bg-white border border-gray-200 rounded-sm overflow-hidden hover:shadow-lg transition-all duration-300"
              >
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={post.image}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-4 left-4">
                    <span className="font-sans text-xs font-600 bg-gold-600 text-white px-3 py-1 rounded-sm uppercase tracking-wide capitalize">
                      {post.category}
                    </span>
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="font-sans text-xs text-gray-400">
                      {formatDate(post.publishedAt)}
                    </span>
                    <span className="text-gray-300">·</span>
                    <span className="font-sans text-xs text-gray-400">
                      {post.readTime}
                    </span>
                  </div>
                  <h3 className="font-serif text-base text-navy-900 mb-3 group-hover:text-gold-700 transition-colors leading-snug">
                    {post.title}
                  </h3>
                  <p className="font-sans text-xs text-gray-500 leading-relaxed">
                    {truncateText(post.excerpt, 100)}
                  </p>
                </div>
              </Link>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
};

// ─── Admissions CTA Section ───────────────────────────────────────────────────
export const AdmissionsCTASection = () => (
  <section className="py-20 bg-navy-900 relative overflow-hidden">
    <div
      className="absolute inset-0 opacity-15"
      style={{
        backgroundImage: `url('https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=1400&q=60')`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    />
    <div className="container-max px-4 relative z-10 text-center">
      <FadeIn>
        <p className="font-sans text-xs text-gold-400 uppercase tracking-widest mb-4">
          2025 / 2026 Academic Year
        </p>
        <h2 className="font-serif text-4xl md:text-5xl text-white mb-6">
          Give Your Child the
          <br />
          <span className="text-gold-400 italic">Education They Deserve</span>
        </h2>
        <p className="font-sans text-gray-300 max-w-xl mx-auto mb-8 leading-relaxed">
          Admissions are now open for all levels. Join a community of
          excellence, integrity, and ambition. Spaces are limited — apply today.
        </p>
        <div className="flex flex-wrap gap-4 justify-center">
          <Link to="/admissions" className="btn-primary">
            Begin Application
          </Link>
          <Link to="/contact" className="btn-secondary">
            Book a School Tour
          </Link>
        </div>
      </FadeIn>
    </div>
  </section>
);
