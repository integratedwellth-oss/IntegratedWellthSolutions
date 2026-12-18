import React, { useMemo } from 'react';
// Re-import Swiper modules for carousel functionality
import { Swiper, SwiperSlide } from 'swiper/react';
import { Pagination, Navigation, Autoplay } from 'swiper/modules';
import { ArrowUpRight, ArrowLeft, ArrowRight } from 'lucide-react';
import RevealOnScroll from './RevealOnScroll';
import { useCmsValues } from '../src/cms/ContentProvider';

interface GalleryItemValues {
  [key: string]: unknown;
  title: string;
  description: string;
  image: string;
  alt?: string;
  order?: number;
}

const Gallery: React.FC = () => {
  const rawItems = useCmsValues<GalleryItemValues>('galleryItems');
  const IMAGES = useMemo(
    () =>
      [...rawItems].sort(
        (a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER)
      ),
    [rawItems]
  );

  if (IMAGES.length === 0) return null;

  return (
    // BROWN BACKGROUND
    <section id="gallery" className="py-24" style={{ backgroundColor: "#3E2723" }}>
      <div className="max-w-[1600px] mx-auto px-6">
        <RevealOnScroll>
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-black text-white font-sora tracking-tighter mb-2">WELLTH IN ACTION</h2>
            <p className="text-brand-gold/80 mt-4 text-lg font-medium">Workshops, strategy sessions, and community impact.</p>
          </div>
        </RevealOnScroll>

        {/* CAROUSEL CONTAINER */}
        <div className="relative group">
          <Swiper
            modules={[Pagination, Navigation, Autoplay]}
            slidesPerView={1.2}
            centeredSlides={true}
            spaceBetween={20}
            loop={IMAGES.length > 2}
            autoplay={{
              delay: 3500,
              disableOnInteraction: false,
            }}
            pagination={{ clickable: true, el: '.swiper-pagination-gallery' }}
            navigation={{
              nextEl: '.custom-next-gallery',
              prevEl: '.custom-prev-gallery',
            }}
            breakpoints={{
              640: { slidesPerView: 1.5, spaceBetween: 30 },
              1024: { slidesPerView: 2.5, spaceBetween: 40 }, // Show 2.5 slides for context
            }}
            className="!pb-16 h-[500px]"
          >
            {IMAGES.map((img, idx) => (
              <SwiperSlide key={idx} className="h-full">
                {({ isActive }) => (
                  <div className={`
                    relative rounded-[2rem] overflow-hidden shadow-2xl transition-all duration-500 h-full w-full
                    ${isActive ? 'scale-100 opacity-100' : 'scale-90 opacity-70'}
                  `}>
                    <img
                      src={img.image}
                      alt={img.alt || img.title}
                      className="w-full h-full object-cover"
                    />
                    <div className={`
                      absolute inset-0 bg-gradient-to-t from-brand-900/90 via-brand-900/20 to-transparent
                      flex flex-col justify-end p-8
                      transition-opacity duration-300
                      ${isActive ? 'opacity-100' : 'opacity-0'}
                    `}>
                      <h3 className="text-2xl font-black text-white mb-1 font-sora uppercase leading-none">{img.title}</h3>
                      <p className="text-brand-gold text-xs font-bold tracking-widest mb-4 opacity-100">{img.description}</p>
                      <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white backdrop-blur-md border border-white/20">
                         <ArrowUpRight size={18} />
                      </div>
                    </div>
                  </div>
                )}
              </SwiperSlide>
            ))}
          </Swiper>

          {/* Custom Navigation Buttons (Hidden by default, shown on hover/desktop) */}
          <button className="custom-prev-gallery absolute left-4 top-1/2 -translate-y-1/2 z-20 bg-white/90 p-4 rounded-full text-brand-900 hover:bg-brand-gold transition-all opacity-0 group-hover:opacity-100" aria-label="Previous gallery image">
            <ArrowLeft size={24} />
          </button>
          <button className="custom-next-gallery absolute right-4 top-1/2 -translate-y-1/2 z-20 bg-white/90 p-4 rounded-full text-brand-900 hover:bg-brand-gold transition-all opacity-0 group-hover:opacity-100" aria-label="Next gallery image">
            <ArrowRight size={24} />
          </button>

          <div className="swiper-pagination-gallery flex justify-center mt-8 w-full absolute bottom-0"></div>
        </div>
      </div>
    </section>
  );
};

export default Gallery;
