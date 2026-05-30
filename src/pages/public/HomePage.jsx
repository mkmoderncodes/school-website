import React from 'react';
import HeroSection from '../../components/sections/HeroSection';
import GalleryPreviewSection from '../../components/sections/GalleryPreviewSection';
import {
  WelcomeSection,
  WhyChooseUsSection,
  ProgramsSection,
  StatisticsSection,
  TestimonialsSection,
  EventsSection,
  NewsSection,
  AdmissionsCTASection,
} from '../../components/sections/HomeSections';

const HomePage = () => (
  <div>
    <HeroSection />
    <WelcomeSection />
    <WhyChooseUsSection />
    <ProgramsSection />
    <StatisticsSection />
    <GalleryPreviewSection />
    <TestimonialsSection />
    <EventsSection />
    <NewsSection />
    <AdmissionsCTASection />
  </div>
);

export default HomePage;
