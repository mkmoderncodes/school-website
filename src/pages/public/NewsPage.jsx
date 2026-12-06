import React, { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, Calendar, ChevronLeft } from "lucide-react";
import { BLOG_CATEGORIES } from "../../constants";
import { formatDate } from "../../utils/helpers";
import { blogService } from "../../services/supabaseService";
import Pagination from "../../components/ui/Pagination";
import { usePagination } from "../../hooks";
import BlogCard from "../../components/cards/BlogCard";

// ─── News Listing Page ─────────────────────────────────────────────────────────
export const NewsPage = () => {
  const [posts, setPosts] = useState([]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const data = await blogService.getAll({ published: true });
        setPosts(data || []);
      } catch (err) {
        console.error("Error loading blog posts:", err);
      }
    };
    fetchPosts();
  }, []);

  const filtered = posts.filter((p) => {
    const matchCat = activeCategory === "all" || p.category === activeCategory;
    const matchSearch =
      !search ||
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.excerpt.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const featured = filtered.find((p) => p.featured);
  const rest = filtered.filter(
    (p) => !p.featured || filtered.indexOf(p) !== filtered.indexOf(featured),
  );

  const { currentPage, totalPages, currentItems, goToPage } = usePagination(
    rest,
    6,
  );

  return (
    <div>
      <div className="relative h-64 overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=1400&q=80"
          alt="News"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-navy-950/75" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          <p className="font-sans text-xs text-gold-400 uppercase tracking-widest mb-2">
            Stay Informed
          </p>
          <h1 className="font-serif text-4xl md:text-5xl text-white">
            News & Updates
          </h1>
        </div>
      </div>

      <section className="section-padding bg-white">
        <div className="container-max">
          {/* Search & Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-10">
            <div className="relative flex-1 max-w-md">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search news..."
                className="input-field pl-10"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {BLOG_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`font-sans text-xs px-4 py-2 rounded-sm border transition-all ${activeCategory === cat.id ? "bg-navy-900 text-white border-navy-900" : "border-gray-300 text-gray-600 hover:border-navy-700 hover:text-navy-700"}`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Featured */}
          {featured && activeCategory === "all" && !search && (
            <div className="mb-10">
              <p className="font-sans text-xs text-gold-600 uppercase tracking-widest mb-4">
                Featured Story
              </p>
              <BlogCard post={featured} variant="featured" />
            </div>
          )}

          {/* Grid */}
          {currentItems.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {currentItems.map((post) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                >
                  <BlogCard post={post} />
                </motion.div>
              ))}
            </div>
          ) : (
            <p className="text-center font-sans text-gray-400 py-16">
              No articles found matching your search.
            </p>
          )}

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={goToPage}
          />
        </div>
      </section>
    </div>
  );
};

// ─── News Detail Page ─────────────────────────────────────────────────────────
export const NewsDetailPage = () => {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const data = await blogService.getBySlug(slug);
        setPost(data);
        // Fetch related posts by category
        if (data?.category) {
          const relatedData = await blogService.getAll({
            published: true,
            category: data.category,
          });
          setRelated(
            (relatedData || []).filter((p) => p.slug !== slug).slice(0, 3),
          );
        }
      } catch {
        setPost(null);
        setRelated([]);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [slug]);

  if (loading)
    return (
      <div className="section-padding">
        <div className="container-max max-w-3xl">
          <div className="h-8 bg-gray-200 rounded animate-pulse mb-4 w-3/4" />
          <div className="h-64 bg-gray-200 rounded animate-pulse mb-6" />
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="h-4 bg-gray-100 rounded animate-pulse mb-3"
            />
          ))}
        </div>
      </div>
    );

  if (!post)
    return (
      <div className="section-padding text-center">
        <h2 className="font-serif text-2xl text-navy-900 mb-4">
          Article not found
        </h2>
        <Link to="/news" className="btn-outline text-sm">
          Back to News
        </Link>
      </div>
    );

  return (
    <div>
      {/* Hero */}
      <div className="relative h-72 md:h-96 overflow-hidden">
        <img
          src={post.image}
          alt={post.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-navy-950/65" />
        <div className="absolute inset-0 flex flex-col items-end justify-end p-8 md:p-14">
          <div className="max-w-3xl">
            <span className="font-sans text-xs font-600 bg-gold-600 text-white px-3 py-1 rounded-sm uppercase tracking-wide capitalize mb-3 inline-block">
              {post.category}
            </span>
            <h1 className="font-serif text-3xl md:text-4xl text-white leading-tight">
              {post.title}
            </h1>
          </div>
        </div>
      </div>

      <section className="section-padding bg-white">
        <div className="container-max">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            <div className="lg:col-span-2">
              <Link
                to="/news"
                className="inline-flex items-center gap-2 font-sans text-sm text-gray-500 hover:text-navy-700 mb-6 transition-colors"
              >
                <ChevronLeft size={16} /> Back to News
              </Link>

              <div className="flex items-center gap-4 mb-6 pb-4 border-b border-gray-100">
                <div className="flex items-center gap-1 text-gray-400">
                  <Calendar size={14} />
                  <span className="font-sans text-sm">
                    {formatDate(post.publishedAt)}
                  </span>
                </div>
                <span className="text-gray-300">·</span>
                <span className="font-sans text-sm text-gray-400">
                  {post.readTime}
                </span>
                <span className="text-gray-300">·</span>
                <span className="font-sans text-sm text-gray-400">
                  By {post.author}
                </span>
              </div>

              <div className="prose max-w-none">
                <p className="font-sans text-lg text-gray-700 leading-relaxed font-500 mb-6">
                  {post.excerpt}
                </p>
                <div className="font-sans text-gray-600 leading-relaxed space-y-4">
                  {(
                    post.content ||
                    `
                    ${post.excerpt}

                    Our school community continues to demonstrate excellence in every endeavour. This achievement reflects the dedication of our students, the expertise of our teachers, and the unwavering support of our parent community.

                    The results demonstrate not only academic proficiency but also the holistic development approach that Awutuman Preparatory School champions. Students are encouraged to think critically, collaborate effectively, and approach challenges with confidence and creativity.

                    Looking ahead, we remain committed to maintaining and surpassing these standards, ensuring that every student who passes through our doors is fully equipped for the opportunities and challenges that await them.

                    We extend our congratulations to all involved and our gratitude to the entire school community for their continued support and partnership in educating the next generation of leaders.
                  `
                  )
                    .split("\n\n")
                    .filter(Boolean)
                    .map((para, i) => (
                      <p key={i}>{para.trim()}</p>
                    ))}
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-8">
              <div>
                <h3 className="font-serif text-lg text-navy-900 mb-4 pb-2 border-b border-gray-200">
                  Related Articles
                </h3>
                <div className="space-y-4">
                  {related.map((r) => (
                    <Link
                      key={r.id}
                      to={`/news/${r.slug}`}
                      className="group flex gap-3 hover:opacity-80 transition-opacity"
                    >
                      <img
                        src={r.image}
                        alt={r.title}
                        className="w-20 h-14 object-cover rounded-sm flex-shrink-0"
                      />
                      <div>
                        <p className="font-sans text-xs text-gold-600 capitalize mb-1">
                          {r.category}
                        </p>
                        <p className="font-sans text-sm text-navy-900 group-hover:text-gold-700 transition-colors leading-snug">
                          {r.title}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="bg-navy-900 text-white p-6 rounded-sm">
                <h3 className="font-serif text-lg mb-3">Stay Updated</h3>
                <p className="font-sans text-sm text-gray-400 mb-4">
                  Subscribe for the latest school news and events.
                </p>
                <Link
                  to="/#newsletter"
                  className="btn-primary text-xs w-full justify-center"
                >
                  Subscribe Now
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default NewsPage;
