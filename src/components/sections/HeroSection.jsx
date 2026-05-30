import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { SCHOOL } from "../../constants";

const slides = [
  {
    image:
      "https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=1800&q=85",
    heading: "Shaping Tomorrow's",
    headingAccent: "Leaders Today",
    subtext:
      "A premier academic institution providing excellence in education from Crèche through Junior High School.",
  },
  {
    image:
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=1800&q=85",
    heading: "Excellence in",
    headingAccent: "Every Classroom",
    subtext:
      "Inspiring curious minds through rigorous academics, STEM innovation, and character-first education.",
  },
  {
    image:
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=1800&q=85",
    heading: "Where Potential",
    headingAccent: "Becomes Purpose",
    subtext:
      "Our holistic approach nurtures academic brilliance, leadership skills, and lifelong values in every student.",
  },
];

const HeroSection = () => {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(
      () => setCurrent((p) => (p + 1) % slides.length),
      6000,
    );
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="relative h-screen min-h-[600px] max-h-[900px] overflow-hidden">
      {/* Slides */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current}
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.2, ease: "easeInOut" }}
          className="absolute inset-0"
        >
          <img
            src={slides[current].image}
            alt="School campus"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-navy-950/85 via-navy-950/60 to-navy-950/20" />
        </motion.div>
      </AnimatePresence>

      {/* Content */}
      <div className="relative z-10 h-full flex items-center">
        <div className="container-max px-4 sm:px-6 lg:px-8 w-full">
          <div className="max-w-3xl">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.7 }}
              className="mb-4"
            >
              <span className="font-sans text-xs text-gold-400 tracking-widest uppercase bg-white/10 backdrop-blur-sm px-4 py-2 rounded-sm border border-white/20">
                Welcome to {SCHOOL.name}
              </span>
            </motion.div>

            <AnimatePresence mode="wait">
              <motion.div key={current}>
                <motion.h1
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ delay: 0.4, duration: 0.7 }}
                  className="font-serif text-5xl md:text-6xl lg:text-7xl text-white leading-[1.1] mb-4"
                >
                  {slides[current].heading}{" "}
                  <span className="text-gold-400 italic">
                    {slides[current].headingAccent}
                  </span>
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: 0.6, duration: 0.7 }}
                  className="font-sans text-lg text-gray-300 max-w-xl leading-relaxed mb-8"
                >
                  {slides[current].subtext}
                </motion.p>
              </motion.div>
            </AnimatePresence>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8, duration: 0.6 }}
              className="flex flex-wrap gap-4"
            >
              <Link to="/admissions" className="btn-primary">
                Apply for Admission
              </Link>
              <Link to="/about" className="btn-secondary">
                Discover Our School
              </Link>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Slide indicators */}
      <div className="absolute bottom-24 left-1/2 -translate-x-1/2 flex gap-2 z-10">
        {slides.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            className={`h-0.5 transition-all duration-500 rounded-full ${i === current ? "w-10 bg-gold-500" : "w-4 bg-white/40"}`}
          />
        ))}
      </div>

      {/* Stats bar */}
      <div className="absolute bottom-0 left-0 right-0 bg-navy-950/90 backdrop-blur-sm border-t border-white/10 z-10">
        <div className="container-max px-4 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Students Enrolled", value: SCHOOL.stats.students },
              { label: "Qualified Teachers", value: SCHOOL.stats.teachers },
              { label: "Academic Programmes", value: SCHOOL.stats.programs },
              { label: "Graduate Placement", value: SCHOOL.stats.graduateRate },
            ].map((stat) => (
              <div key={stat.label} className="text-center py-2">
                <div className="font-serif text-2xl text-gold-400">
                  {stat.value}
                </div>
                <div className="font-sans text-xs text-gray-400 uppercase tracking-wide">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        animate={{ y: [0, 8, 0] }}
        transition={{ repeat: Infinity, duration: 2 }}
        className="absolute bottom-28 right-8 text-white/50 hidden md:block z-10"
      >
        <ChevronDown size={24} />
      </motion.div>
    </section>
  );
};

export default HeroSection;
