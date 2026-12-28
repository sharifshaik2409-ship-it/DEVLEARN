import React, { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { WelcomeCeremony } from './components/WelcomeCeremony';
import { SecurityShield } from './components/SecurityShield';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { devlearnFetch } from './lib/studentClient';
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
import { AssessmentCenterPage, VerifyCertificatePage } from './pages/AssessmentCenterPage';
import {
  CareerGapAnalyzerPage,
  CareerPassportPage,
  ExecutionEnginePage,
  OpportunityMatcherPage,
  ProofOfSkillPage,
} from './pages/CareerIntelligencePages';
import { ProjectAcceleratorPage } from './pages/ProjectAcceleratorPage';

function AppRouter() {
  const { route, user, profile, progressMap, getIdToken } = useApp();
  const [rawPath, queryString] = route.split('?');
  const path = rawPath || '/';

  // Subtle 60-second learning time heartbeat for Admin analytics
  useEffect(() => {
    const completedCount = Object.values(progressMap).filter((p) => p.status === 'completed').length;
    const sendBeat = async () => {
      try {
        const token = await getIdToken();
        await devlearnFetch('/api/learning/heartbeat', {
          method: 'POST',
          idToken: token,
          studentName: profile?.displayName || user?.displayName || 'Student',
          body: JSON.stringify({ route: path, skillsCompleted: completedCount, deltaMinutes: 1 }),
        });
      } catch {
        // Non-critical telemetry
      }
    };
    const timer = window.setInterval(sendBeat, 60000);
    return () => window.clearInterval(timer);
  }, [path, progressMap, getIdToken, profile?.displayName, user?.displayName]);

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
    if (path === '/assessments') return <AssessmentCenterPage />;
    if (path === '/verify-certificate') return <VerifyCertificatePage />;
    if (path.startsWith('/verify-certificate/')) return <VerifyCertificatePage certId={decodeURIComponent(path.slice('/verify-certificate/'.length))} />;
    if (path === '/gap-analyzer') return <CareerGapAnalyzerPage />;
    if (path === '/proof-of-skill') return <ProofOfSkillPage />;
    if (path === '/execution-engine') return <ExecutionEnginePage />;
    if (path === '/opportunities') return <OpportunityMatcherPage />;
    if (path === '/passport') return <CareerPassportPage />;
    if (path.startsWith('/passport/')) return <CareerPassportPage handleParam={path.slice('/passport/'.length)} />;
    if (path === '/project-accelerator') return <ProjectAcceleratorPage />;
    if (path.startsWith('/project-accelerator/project/')) {
      return <ProjectAcceleratorPage projectIdParam={decodeURIComponent(path.slice('/project-accelerator/project/'.length))} />;
    }
    if (path.startsWith('/project-accelerator/')) {
      return <ProjectAcceleratorPage subPath={path.slice('/project-accelerator/'.length)} />;
    }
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
  const [showIntro, setShowIntro] = useState(() => {
    try {
      return localStorage.getItem('devlearn_intro_done') !== '1';
    } catch {
      return false;
    }
  });
  const [forcedReplay, setForcedReplay] = useState(false);

  useEffect(() => {
    const onReplay = () => {
      setForcedReplay(true);
      setShowIntro(true);
    };
    window.addEventListener('devlearn:replay-intro', onReplay);
    return () => window.removeEventListener('devlearn:replay-intro', onReplay);
  }, []);

  const finishIntro = () => {
    try {
      localStorage.setItem('devlearn_intro_done', '1');
    } catch {
      // ignore
    }
    setForcedReplay(false);
    setShowIntro(false);
  };

  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <AppProvider>
          <SecurityShield />
          <Layout>
            <AppRouter />
          </Layout>
          <CookieConsentBanner />
          <AnimatePresence>
            {showIntro && <WelcomeCeremony forceOpen={forcedReplay} onComplete={finishIntro} />}
          </AnimatePresence>
        </AppProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}
