import React, { useMemo, useState } from 'react';
import RevealOnScroll from '../RevealOnScroll';
import { Search, ArrowRight, Zap, Clock, Sparkles } from 'lucide-react';
import { useCmsValues } from '../../src/cms/ContentProvider';
import { Markdown } from '../../src/cms/markdown';

interface BlogPostValues {
  [key: string]: unknown;
  title: string;
  slug: string;
  category: string;
  date: string;
  publishedDate?: string;
  excerpt: string;
  content: string;
  image: string;
  imageAlt?: string;
  author: string;
  authorRole?: string;
  featured?: boolean;
  tags?: string[];
}

function sortPosts(posts: BlogPostValues[]): BlogPostValues[] {
  return [...posts].sort((a, b) => {
    const aFeatured = a.featured ? 1 : 0;
    const bFeatured = b.featured ? 1 : 0;
    if (aFeatured !== bFeatured) return bFeatured - aFeatured;
    const aDate = a.publishedDate ? Date.parse(a.publishedDate) : NaN;
    const bDate = b.publishedDate ? Date.parse(b.publishedDate) : NaN;
    if (!Number.isNaN(aDate) && !Number.isNaN(bDate) && aDate !== bDate) return bDate - aDate;
    return 0;
  });
}

const BlogPage: React.FC = () => {
  const rawPosts = useCmsValues<BlogPostValues>('blogPosts');
  const posts = useMemo(() => sortPosts(rawPosts), [rawPosts]);
  const [selectedPost, setSelectedPost] = useState<BlogPostValues | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(posts.map((p) => p.category).filter(Boolean)))],
    [posts]
  );

  const filteredPosts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return posts.filter((p) => {
      const matchesSearch =
        !query ||
        p.title.toLowerCase().includes(query) ||
        p.excerpt.toLowerCase().includes(query) ||
        (p.tags || []).some((tag) => tag.toLowerCase().includes(query));
      const matchesCategory = activeCategory === 'All' || p.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [posts, searchQuery, activeCategory]);

  if (selectedPost) {
    return (
      <div className="animate-fadeIn pb-20">
        <div className="pt-32 px-6">
          <div className="max-w-4xl mx-auto">
            <button
              onClick={() => setSelectedPost(null)}
              className="group flex items-center gap-2 text-brand-900/40 hover:text-brand-900 font-black uppercase tracking-widest text-[10px] mb-12"
            >
              <ArrowRight size={14} className="rotate-180 group-hover:-translate-x-1 transition-transform" /> Back to Intel Hub
            </button>
          </div>
          <article className="max-w-4xl mx-auto">
            <div className="text-center mb-16">
              <span className="inline-block px-4 py-1 bg-brand-gold text-brand-900 rounded-full text-[10px] font-black uppercase tracking-[0.2em] mb-6">
                {selectedPost.category}
              </span>
              <h1 className="text-4xl md:text-7xl font-sora font-extrabold text-brand-900 tracking-tighter leading-[0.95] mb-8">
                {selectedPost.title}
              </h1>
              <div className="flex flex-wrap items-center justify-center gap-6 md:gap-8 text-brand-900/40 font-bold uppercase tracking-widest text-[10px]">
                <span className="flex items-center gap-2"><Clock size={14} /> {selectedPost.date}</span>
                <span>By {selectedPost.author}</span>
              </div>
            </div>
            <div className="relative mb-20">
              <div className="absolute -inset-4 border-2 border-brand-gold/20 rounded-[3.5rem] -rotate-1" />
              <img
                src={selectedPost.image}
                className="w-full h-[40vh] md:h-[60vh] object-cover rounded-[3rem] relative z-10 shadow-2xl"
                alt={selectedPost.imageAlt || selectedPost.title}
              />
            </div>
            <div className="max-w-2xl mx-auto">
              <p className="text-2xl md:text-3xl text-brand-900/80 font-medium italic leading-relaxed mb-12 pb-12 border-b border-brand-900/10">
                {selectedPost.excerpt}
              </p>
              <Markdown content={selectedPost.content} />
              {selectedPost.author && (
                <div className="mt-16 pt-8 border-t border-brand-900/10">
                  <p className="font-black text-brand-900 uppercase tracking-widest text-xs">
                    About the Author: {selectedPost.author}
                  </p>
                  {selectedPost.authorRole && (
                    <p className="text-brand-900/50 text-sm font-medium mt-2">{selectedPost.authorRole}</p>
                  )}
                </div>
              )}
            </div>
          </article>
        </div>
      </div>
    );
  }

  const showFeatured = searchQuery.trim() === '' && activeCategory === 'All' && filteredPosts.length > 1;
  const featuredPost = showFeatured ? filteredPosts[0] : null;
  const gridPosts = showFeatured ? filteredPosts.slice(1) : filteredPosts;

  return (
    <div className="animate-fadeIn min-h-screen bg-white pb-32">
      <div className="bg-brand-900 text-white pt-40 pb-32 px-6 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <Zap size={800} className="absolute -left-40 -top-40 text-brand-gold" />
        </div>
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-3 px-6 py-2 rounded-full border border-white/10 bg-white/5 backdrop-blur-md">
              <Sparkles size={14} className="text-brand-gold" />
              <span className="text-[10px] font-black uppercase tracking-[0.5em]">Intel Distribution Hub</span>
            </div>
            <h1 className="text-6xl md:text-[9rem] font-sora font-extrabold tracking-tighter leading-[0.8] mb-6">
              MARKET <br /> <span className="text-brand-gold italic">INTELLIGENCE.</span>
            </h1>
            <p className="text-xl md:text-3xl text-brand-100 max-w-2xl font-light leading-relaxed">
              Navigating the 2026 Compliance Era with predictive clarity and behavioral foresight.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 -mt-16 relative z-20">
        <div className="bg-white rounded-[2.5rem] p-4 shadow-2xl border border-brand-900/5 flex flex-col md:flex-row gap-4 mb-10">
          <div className="flex-1 relative">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-brand-900/40" size={20} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Query intellectual property database..."
              className="w-full pl-16 pr-8 py-5 bg-brand-50 rounded-full text-sm font-bold text-brand-900 outline-none focus:ring-2 focus:ring-brand-gold"
            />
          </div>
        </div>

        {categories.length > 1 && (
          <div className="flex flex-wrap gap-2 mb-16">
            {categories.map((cat, i) => (
              <button
                key={i}
                onClick={() => setActiveCategory(cat)}
                className={`px-5 py-2.5 rounded-full text-xs font-black uppercase tracking-widest transition-all ${
                  activeCategory === cat
                    ? 'bg-brand-900 text-brand-gold shadow-md'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {filteredPosts.length > 0 ? (
          <>
            {featuredPost && (
              <div
                onClick={() => setSelectedPost(featuredPost)}
                className="group cursor-pointer mb-24 relative overflow-hidden rounded-[3.5rem] bg-brand-900 text-white min-h-[600px] flex items-end p-8 md:p-20 shadow-2xl"
              >
                <div className="absolute inset-0 z-0">
                  <img
                    src={featuredPost.image}
                    className="w-full h-full object-cover opacity-40 group-hover:scale-105 transition-transform duration-[2s]"
                    alt={featuredPost.imageAlt || featuredPost.title}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-900 via-brand-900/20 to-transparent" />
                </div>
                <div className="relative z-10 max-w-4xl space-y-8">
                  <span className="inline-block px-5 py-2 bg-brand-gold text-brand-900 rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
                    {featuredPost.category}
                  </span>
                  <h2 className="text-4xl md:text-8xl font-sora font-extrabold tracking-tighter leading-[0.9] group-hover:text-brand-gold transition-colors">
                    {featuredPost.title}
                  </h2>
                  <p className="text-xl md:text-2xl text-brand-100/60 max-w-2xl font-light leading-relaxed">
                    {featuredPost.excerpt}
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
              {gridPosts.map((post, i) => (
                <RevealOnScroll key={post.slug || post.title || i} delay={i * 0.1} width="100%">
                  <div
                    onClick={() => setSelectedPost(post)}
                    className="group cursor-pointer bg-white rounded-[3rem] border border-brand-900/5 hover:border-brand-gold hover:shadow-2xl transition-all flex flex-col h-full overflow-hidden"
                  >
                    <div className="aspect-[4/3] overflow-hidden relative">
                      <img
                        src={post.image}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                        alt={post.imageAlt || post.title}
                      />
                      <div className="absolute top-6 left-6">
                        <span className="px-4 py-1.5 bg-white/90 backdrop-blur-md rounded-full text-[9px] font-black uppercase tracking-widest text-brand-900 shadow-lg">
                          {post.category}
                        </span>
                      </div>
                    </div>
                    <div className="p-10 flex flex-col flex-grow space-y-6">
                      <h3 className="text-2xl font-black text-brand-900 leading-tight uppercase tracking-tighter group-hover:text-brand-gold transition-colors">
                        {post.title}
                      </h3>
                      <p className="text-brand-900/50 text-sm leading-relaxed flex-grow">{post.excerpt}</p>
                      <div className="flex items-center justify-between pt-6 border-t border-brand-900/5">
                        <div className="flex items-center gap-3 text-brand-900/30 text-[9px] font-black uppercase tracking-widest">
                          <Clock size={14} /> {post.date}
                        </div>
                        <ArrowRight size={16} className="text-brand-900/30 group-hover:text-brand-gold transition-colors" />
                      </div>
                    </div>
                  </div>
                </RevealOnScroll>
              ))}
            </div>
          </>
        ) : (
          <div className="py-20 text-center text-brand-900/40 font-bold uppercase tracking-widest">
            <Search size={40} className="mx-auto mb-4 opacity-50" />
            <p>No intelligence matching your query.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default BlogPage;
