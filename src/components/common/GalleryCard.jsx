import React from "react";
import { motion } from "framer-motion";
import { ZoomIn } from "lucide-react";

/**
 * Reusable GalleryCard component.
 *
 * Props:
 *   image    – image object { id, image, title, category }
 *   onOpen   – callback (image) → opens lightbox
 *   index    – index in the grid (used for animation delay)
 *   size     – 'normal' | 'large' (large spans 2 columns)
 */
const GalleryCard = ({
  image,
  onOpen,
  index = 0,
  size = "normal",
  className = "",
}) => {
  if (!image) return null;

  const delay = (index % 8) * 0.05;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.4, delay }}
      className={`group relative overflow-hidden rounded-sm cursor-pointer bg-gray-100 ${
        size === "large" ? "col-span-2 row-span-2" : ""
      } ${className}`}
      onClick={() => onOpen && onOpen(image)}
    >
      <img
        src={image.image}
        alt={image.title}
        loading="lazy"
        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
      />

      {/* Overlay */}
      <div className="absolute inset-0 bg-navy-950/0 group-hover:bg-navy-950/55 transition-all duration-300 flex items-center justify-center">
        <div className="opacity-0 group-hover:opacity-100 transition-all duration-300 transform scale-90 group-hover:scale-100">
          <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center border-2 border-white/50">
            <ZoomIn className="text-white" size={20} />
          </div>
        </div>
      </div>

      {/* Title strip */}
      <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-navy-950/90 to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-300">
        <p className="font-sans text-xs font-semibold text-white truncate">
          {image.title}
        </p>
        <p className="font-sans text-xs text-gold-400 capitalize mt-0.5">
          {image.category}
        </p>
      </div>
    </motion.div>
  );
};

export default GalleryCard;
