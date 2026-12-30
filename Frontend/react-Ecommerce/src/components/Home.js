import { useEffect } from 'react';
import { useCatalog } from '../app/useCatalog';
import CategorySection from './HomeComponents/CategorySection';
import Hero from './HomeComponents/Hero';
import PolicyStrip from './HomeComponents/PolicyStrip';
import ReviewSection from './HomeComponents/ReviewSection';
import { DeskSection, FamilySection, FeaturedSection, GamingSection, HomewareSection, LatestSection, SportsSection } from './HomeComponents/PhotoSections';
import { AccountSection, OrderSteps, PriceSection, QuestionSection, SearchSection, ShopsSection, WhySection } from './HomeComponents/InfoSections';
import '../style/store.css';
import '../style/landing.css';

export default function Home({ openAccount }) {
  const { products, ratings, names } = useCatalog();

  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0);
    document.title = 'VibeMart - Home';
  }, []);

  return (
    <main className="store landing">
      <Hero />
      <FeaturedSection />
      <LatestSection />
      <CategorySection products={products} />
      <SearchSection products={products} />
      <FamilySection />
      <DeskSection />
      <HomewareSection />
      <GamingSection />
      <SportsSection />
      <PriceSection products={products} ratings={ratings} names={names} />
      <ShopsSection products={products} names={names} />
      <WhySection />
      <OrderSteps />
      <ReviewSection products={products} onLogin={() => openAccount('login')} />
      <PolicyStrip />
      <QuestionSection />
      <AccountSection openAccount={openAccount} />
    </main>
  );
}
