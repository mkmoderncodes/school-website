import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ZoomIn, ChevronLeft, ChevronRight } from "lucide-react";
import { GALLERY_CATEGORIES } from "../../constants";
import { MOCK_GALLERY } from "../../data/mockData";
import { galleryService } from "../../services/supabaseService";

const GalleryPage = () => {
  const [activeCategory, setActiveCategory] = useState("all");
  const [images, setImages] = useState(MOCK_GALLERY);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  useEffect(() => {
    const fetchImages = async () => {
      try {
        const data = await galleryService.getAll({});
        if (data && data.length > 0) setImages(data);
      } catch {
        // Use mock data as fallback
      }
    };
    fetchImages();
  }, []);

  const filtered =
    activeCategory === "all"
      ? images
      : images.filter((i) => i.category === activeCategory);

  const openLightbox = (index) => {
    setLightboxIndex(index);
    document.body.style.overflow = "hidden";
  };
  const closeLightbox = () => {
    setLightboxIndex(null);
    document.body.style.overflow = "";
  };

  useEffect(() => {
    const handleKey = (e) => {
      if (lightboxIndex === null) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft")
        setLightboxIndex((i) => (i - 1 + filtered.length) % filtered.length);
      if (e.key === "ArrowRight")
        setLightboxIndex((i) => (i + 1) % filtered.length);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxIndex, filtered.length]);

  return (
    <div>
      {/* Hero */}
      <div className="relative h-64 overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1400&q=80"
          alt="Gallery"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-navy-950/75" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          <p className="font-sans text-xs text-gold-400 uppercase tracking-widest mb-2">
            Our Visual Story
          </p>
          <h1 className="font-serif text-4xl md:text-5xl text-white">
            Photo Gallery
          </h1>
        </div>
      </div>

      <section className="section-padding bg-white">
        <div className="container-max">
          {/* Filters */}
          <div className="flex flex-wrap gap-2 justify-center mb-12">
            {GALLERY_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`font-sans text-sm px-5 py-2 rounded-sm border transition-all duration-200 ${
                  activeCategory === cat.id
                    ? "bg-navy-900 text-white border-navy-900"
                    : "border-gray-300 text-gray-600 hover:border-navy-700 hover:text-navy-700"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Grid */}
          <motion.div
            layout
            className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 space-y-4"
          >
            <AnimatePresence>
              {filtered.map((image, index) => (
                <motion.div
                  key={image.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.3 }}
                  className="break-inside-avoid cursor-pointer group relative overflow-hidden rounded-sm"
                  onClick={() => openLightbox(index)}
                >
                  <img
                    src={image.image}
                    alt={image.title}
                    loading="lazy"
                    className="w-full h-auto object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-navy-950/0 group-hover:bg-navy-950/50 transition-all duration-300 flex items-center justify-center">
                    <ZoomIn
                      className="text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                      size={28}
                    />
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-navy-950/80 to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                    <p className="font-sans text-xs text-white">
                      {image.title}
                    </p>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>

          {filtered.length === 0 && (
            <p className="text-center font-sans text-gray-400 py-16">
              No images in this category yet.
            </p>
          )}
        </div>
      </section>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center"
            onClick={closeLightbox}
          >
            <button
              onClick={closeLightbox}
              className="absolute top-4 right-4 text-white/70 hover:text-white p-2"
            >
              <X size={28} />
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex(
                  (i) => (i - 1 + filtered.length) % filtered.length,
                );
              }}
              className="absolute left-4 text-white/70 hover:text-white p-3 bg-white/10 rounded-sm hover:bg-white/20 transition-colors"
            >
              <ChevronLeft size={24} />
            </button>

            <motion.div
              key={lightboxIndex}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-5xl max-h-[85vh] px-16"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={filtered[lightboxIndex]?.image}
                alt={filtered[lightboxIndex]?.title}
                className="max-w-full max-h-[80vh] object-contain rounded-sm mx-auto"
              />
              <div className="text-center mt-4">
                <p className="font-serif text-white text-lg">
                  {filtered[lightboxIndex]?.title}
                </p>
                <p className="font-sans text-xs text-gray-400 mt-1 capitalize">
                  {filtered[lightboxIndex]?.category}
                </p>
                <p className="font-sans text-xs text-gray-600 mt-2">
                  {lightboxIndex + 1} / {filtered.length}
                </p>
              </div>
            </motion.div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((i) => (i + 1) % filtered.length);
              }}
              className="absolute right-4 text-white/70 hover:text-white p-3 bg-white/10 rounded-sm hover:bg-white/20 transition-colors"
            >
              <ChevronRight size={24} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default GalleryPage;
