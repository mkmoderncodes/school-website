import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Calendar, Clock, ArrowRight } from "lucide-react";
import { formatDate, truncateText } from "../../utils/helpers";

/**
 * Reusable BlogCard component.
 *
 * Props:
 *   post     – blog post object
 *   variant  – 'default' | 'featured' | 'compact' | 'horizontal'
 *   animate  – enable entrance animation (default true)
 */
const BlogCard = ({
  post,
  variant = "default",
  animate = true,
  className = "",
}) => {
  if (!post) return null;

  const card = (
    <Link
      to={`/news/${post.slug}`}
      className={`group block bg-white border border-gray-200 rounded-sm overflow-hidden
        hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 ${className}`}
    >
      {/* Horizontal layout */}
      {variant === "horizontal" ? (
        <div className="flex">
          <div className="relative overflow-hidden w-2/5 flex-shrink-0">
            <img
              src={post.image}
              alt={post.title}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <CategoryBadge category={post.category} />
          </div>
          <div className="flex-1 p-6 flex flex-col justify-center">
            <Meta publishedAt={post.publishedAt} readTime={post.readTime} />
            <h3 className="font-serif text-xl text-navy-900 group-hover:text-gold-700 transition-colors leading-snug mt-2 mb-3">
              {post.title}
            </h3>
            <p className="font-sans text-sm text-gray-500 leading-relaxed mb-4">
              {truncateText(post.excerpt, 120)}
            </p>
            <ReadMore />
          </div>
        </div>
      ) : variant === "featured" ? (
        /* Featured – large image, bigger text */
        <div className="md:flex">
          <div className="relative overflow-hidden md:w-1/2 h-64 md:h-auto">
            <img
              src={post.image}
              alt={post.title}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <CategoryBadge category={post.category} />
            {post.featured && (
              <span className="absolute top-4 right-4 font-sans text-xs font-semibold bg-gold-600 text-white px-3 py-1 rounded-sm uppercase tracking-wide">
                Featured
              </span>
            )}
          </div>
          <div className="flex-1 p-8 flex flex-col justify-center">
            <Meta publishedAt={post.publishedAt} readTime={post.readTime} />
            <h3 className="font-serif text-2xl md:text-3xl text-navy-900 group-hover:text-gold-700 transition-colors leading-tight mt-3 mb-4">
              {post.title}
            </h3>
            <p className="font-sans text-base text-gray-500 leading-relaxed mb-5">
              {truncateText(post.excerpt, 180)}
            </p>
            <ReadMore />
          </div>
        </div>
      ) : variant === "compact" ? (
        /* Compact – no image, text only */
        <div className="p-5">
          <Meta publishedAt={post.publishedAt} readTime={post.readTime} />
          <h3 className="font-serif text-base text-navy-900 group-hover:text-gold-700 transition-colors leading-snug mt-2 mb-2">
            {post.title}
          </h3>
          <p className="font-sans text-xs text-gray-500 leading-relaxed">
            {truncateText(post.excerpt, 80)}
          </p>
        </div>
      ) : (
        /* Default card */
        <>
          <div className="relative h-52 overflow-hidden">
            <img
              src={post.image}
              alt={post.title}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <CategoryBadge category={post.category} />
          </div>
          <div className="p-5">
            <Meta publishedAt={post.publishedAt} readTime={post.readTime} />
            <h3 className="font-serif text-base text-navy-900 group-hover:text-gold-700 transition-colors leading-snug mt-2 mb-3">
              {post.title}
            </h3>
            <p className="font-sans text-sm text-gray-500 leading-relaxed mb-4">
              {truncateText(post.excerpt, 100)}
            </p>
            <ReadMore />
          </div>
        </>
      )}
    </Link>
  );

  if (!animate) return card;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.5 }}
    >
      {card}
    </motion.div>
  );
};

// ─── Sub-components ──────────────────────────────────────────────────────────

const CategoryBadge = ({ category }) => (
  <div className="absolute top-4 left-4">
    <span className="font-sans text-xs font-semibold bg-gold-600 text-white px-3 py-1 rounded-sm uppercase tracking-wide capitalize">
      {category}
    </span>
  </div>
);

const Meta = ({ publishedAt, readTime }) => (
  <div className="flex items-center gap-3">
    <div className="flex items-center gap-1 text-gray-400">
      <Calendar size={12} />
      <span className="font-sans text-xs">{formatDate(publishedAt)}</span>
    </div>
    {readTime && (
      <>
        <span className="text-gray-300">·</span>
        <div className="flex items-center gap-1 text-gray-400">
          <Clock size={12} />
          <span className="font-sans text-xs">{readTime}</span>
        </div>
      </>
    )}
  </div>
);

const ReadMore = () => (
  <div className="flex items-center gap-1 font-sans text-xs font-semibold text-navy-700 group-hover:text-gold-600 transition-colors">
    Read More{" "}
    <ArrowRight
      size={12}
      className="group-hover:translate-x-1 transition-transform"
    />
  </div>
);

export default BlogCard;
