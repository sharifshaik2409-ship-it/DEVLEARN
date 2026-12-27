import React from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { CareerDetailsPage, CareersPage } from './pages/CareersPage';
import { LanguageDetailsPage, LanguagesPage } from './pages/LanguagesPage';
import { RoadmapsPage, SkillLearningPage } from './pages/RoadmapsPage';
import { AcademyPage } from './pages/AcademyPage';
import { ResumeBuilderPage, ResumeLibraryPage } from './pages/ResumesPage';
import { CompareCareersPage, InterviewsPage } from './pages/CompareAndInterviewPage';
import { AssistantPage } from './pages/AssistantPage';
import { DashboardPage, ProfilePage, ProgressPage, SavedResourcesPage } from './pages/StudentWorkspacePages';
import { AboutPage, AuthPage, ContactPage, PricingPage } from './pages/AuthAndInfoPages';
import { AdminPage } from './pages/AdminPage';
import {
  BranchDetailsPage,
  EngineeringBranchesPage,
  GovernmentJobsPage,
  IndustryExplorerPage,
  SkillsExplorerPage,
  TrendingSalariesPage,
} from './pages/EngineeringHubPages';

function AppRouter() {
  const { route } = useApp();
  const [rawPath, queryString] = route.split('?');
  const path = rawPath || '/';

  const renderPage = () => {
    if (path === '/') return <HomePage />;
    if (path === '/careers') return <CareersPage />;
    if (path.startsWith('/careers/')) return <CareerDetailsPage careerId={path.slice('/careers/'.length)} />;
    if (path === '/languages') return <LanguagesPage />;
    if (path.startsWith('/languages/')) return <LanguageDetailsPage languageId={path.slice('/languages/'.length)} />;
    if (path === '/roadmaps') return <RoadmapsPage />;
    if (path.startsWith('/skill/')) return <SkillLearningPage skillId={path.slice('/skill/'.length)} />;
    if (path === '/academy') return <AcademyPage queryString={queryString} />;
    if (path === '/resumes') return <ResumeLibraryPage />;
    if (path === '/resume-builder') return <ResumeBuilderPage queryString={queryString} />;
    if (path === '/compare') return <CompareCareersPage />;
    if (path === '/interviews') return <InterviewsPage queryString={queryString} />;
    if (path === '/assistant') return <AssistantPage queryString={queryString} />;
    if (path === '/dashboard') return <DashboardPage />;
    if (path === '/progress') return <ProgressPage />;
    if (path === '/saved') return <SavedResourcesPage />;
    if (path === '/profile') return <ProfilePage />;
    if (path === '/login') return <AuthPage mode="login" />;
    if (path === '/register') return <AuthPage mode="register" />;
    if (path === '/pricing') return <PricingPage />;
    if (path === '/about') return <AboutPage />;
    if (path === '/contact') return <ContactPage />;
    if (path === '/admin') return <AdminPage />;
    if (path === '/engineering') return <EngineeringBranchesPage />;
    if (path.startsWith('/engineering/')) return <BranchDetailsPage slug={path.slice('/engineering/'.length)} />;
    if (path === '/industries') return <IndustryExplorerPage queryString={queryString} />;
    if (path === '/govt-jobs') return <GovernmentJobsPage queryString={queryString} />;
    if (path === '/skills') return <SkillsExplorerPage queryString={queryString} />;
    if (path === '/trending') return <TrendingSalariesPage />;
    return <HomePage />;
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={route}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      >
        {renderPage()}
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <AppProvider>
          <Layout>
            <AppRouter />
          </Layout>
        </AppProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}
