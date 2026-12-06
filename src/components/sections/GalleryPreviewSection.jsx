import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { ArrowRight, ZoomIn } from "lucide-react";
import { MOCK_GALLERY } from "../../data/mockData";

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

const GalleryPreviewSection = () => {
  const preview = MOCK_GALLERY.slice(0, 8);

  return (
    <section className="section-padding bg-navy-950">
      <div className="container-max">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
          <FadeIn>
            <p className="font-sans text-xs text-gold-400 uppercase tracking-widest mb-2">
              Campus Life
            </p>
            <h2 className="font-serif text-4xl md:text-5xl text-white leading-tight">
              Life at{" "}
              <span className="text-gold-400 italic">Awutuman Preparatory School</span>
            </h2>
            <div className="w-16 h-0.5 bg-gold-600 mt-4" />
          </FadeIn>
          <FadeIn delay={0.1}>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-2 border-2 border-white/30 text-white font-sans text-sm font-medium px-6 py-3 rounded-sm hover:border-gold-500 hover:text-gold-400 transition-all duration-300 uppercase tracking-wide"
            >
              View Full Gallery <ArrowRight size={16} />
            </Link>
          </FadeIn>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {preview.map((item, i) => (
            <FadeIn key={item.id} delay={i * 0.06}>
              <Link
                to="/gallery"
                className={`group relative overflow-hidden rounded-sm block ${
                  i === 0 || i === 5 ? "md:col-span-2 md:row-span-2" : ""
                }`}
              >
                <div
                  className={`relative overflow-hidden ${
                    i === 0 || i === 5 ? "h-64 md:h-full min-h-[240px]" : "h-44"
                  }`}
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-navy-950/0 group-hover:bg-navy-950/50 transition-all duration-300 flex items-center justify-center">
                    <ZoomIn
                      className="text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                      size={24}
                    />
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-navy-950/80 to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                    <p className="font-sans text-xs text-white truncate">
                      {item.title}
                    </p>
                    <p className="font-sans text-xs text-gold-400 capitalize">
                      {item.category}
                    </p>
                  </div>
                </div>
              </Link>
            </FadeIn>
          ))}
        </div>

        <FadeIn delay={0.3} className="text-center mt-10">
          <p className="font-sans text-sm text-gray-500">
            Explore hundreds of photos from campus life, events, sports, and
            academics.
          </p>
        </FadeIn>
      </div>
    </section>
  );
};

export default GalleryPreviewSection;
