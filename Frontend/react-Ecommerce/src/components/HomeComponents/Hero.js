import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaPause, FaPlay } from 'react-icons/fa';
import { productsUrl } from '../../app/catalog';
import Photo from './Photo';

const SECONDS = 6.5;
const SLIDES = [
  { category: 'Clothing', title: 'Effortlessly you.', text: 'Shirts, shoes, nightwear and jewellery for men, women and kids.', photo: 'hoodie', at: '50% 34%' },
  { category: 'Home', title: 'Decorate your dreams.', text: 'Decor for the living room and storage for the kitchen.', photo: 'living-room', at: '30% 60%' },
  { category: 'Electronics', title: 'Explore the latest gadgets.', text: 'Laptops, tablets, mobiles, cameras and smartwatches.', photo: 'electronics', at: '40% 50%' },
  { category: 'Gaming', title: 'Because life is a game.', text: 'Consoles, controllers and lights for your setup.', photo: 'gaming', at: '62% 50%' },
];

export default function Hero() {
  const [[current, previous], setSlide] = useState([0, null]);
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [loadAll, setLoadAll] = useState(false); // the first photo loads before the others

  const show = (index) => setSlide(([shown, before]) => (index === shown ? [shown, before] : [index, shown]));

  useEffect(() => {
    const timer = setTimeout(() => setLoadAll(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = setTimeout(() => setSlide([(current + 1) % SLIDES.length, current]), SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [playing, current]);

  return (
    <section aria-label="Collections" className={`lp-hero on-dark ${playing ? 'is-playing' : ''}`} style={{ '--slide-time': `${SECONDS}s` }}>
      <div className="lp-hero-text">
        <div className="lp-hero-slides">
          {SLIDES.map((slide, index) => {
            const Title = index === 0 ? 'h1' : 'h2';
            return (
              <article key={slide.category} className={index === current ? 'is-on' : ''}>
                <Title>{slide.title}</Title>
                <p>{slide.text}</p>
                <Link to={productsUrl({ category: slide.category })} className="tape-button">Shop {slide.category.toLowerCase()}</Link>
              </article>
            );
          })}
        </div>
        <div className="lp-hero-tabs">
          {SLIDES.map((slide, index) => (
            <button key={slide.category} type="button" aria-pressed={index === current} onClick={() => { setPlaying(false); show(index); }}>
              <i aria-hidden="true" />{slide.category}
            </button>
          ))}
          <button type="button" aria-label={playing ? 'Pause slides' : 'Play slides'} onClick={() => setPlaying(!playing)} className="lp-hero-pause">
            {playing ? <FaPause aria-hidden="true" /> : <FaPlay aria-hidden="true" />}
          </button>
        </div>
      </div>
      <div className="lp-hero-photos">
        {SLIDES.map((slide, index) => (index === current || loadAll) && (
          <Photo key={slide.photo} name={slide.photo} at={slide.at} eager className={index === current ? `is-on ${previous === null ? 'is-first' : ''}` : index === previous ? 'is-previous' : ''} />
        ))}
      </div>
    </section>
  );
}
