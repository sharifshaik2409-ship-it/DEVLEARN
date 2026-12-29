import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  sanitizeDocId,
  testConnection,
} from '../lib/firebase';
import { BASE_CAREERS } from '../data/careers';
import { normalizeVideoEntry } from '../lib/youtube';
import type {
  CareerRole,
  ProgressStatus,
  ResumeData,
  UserProfile,
  VideoLanguage,
  YouTubeVideoItem,
} from '../types';

export interface ProgressEntry {
  careerId: string;
  skillId: string;
  skillTitle: string;
  status: ProgressStatus;
  notes?: string;
}

export interface ActivityEntry {
  id: string;
  type: 'skill_completed' | 'video_saved' | 'video_completed' | 'resume_saved' | 'career_viewed' | 'ai_query';
  label: string;
  href?: string;
  createdAt?: string;
}

export interface CuratedVideoDoc {
  videoId: string;
  title: string;
  description?: string;
  channelTitle: string;
  thumbnailUrl?: string;
  duration?: string;
  videoUrl: string;
  careerId: string;
  skillId: string;
  language: VideoLanguage;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  status: 'pending' | 'approved' | 'rejected';
}

interface IntegrationHealth {
  geminiConfigured: boolean;
  youtubeConfigured: boolean;
  youtubeUnitsUsed: number;
  youtubeDailyLimit: number;
}

interface AppContextValue {
  theme: 'light' | 'dark';
  themePreference: 'light' | 'dark' | 'system';
  setThemePreference: (pref: 'light' | 'dark' | 'system') => void;
  toggleTheme: () => void;
  route: string;
  navigate: (path: string) => void;
  goBack: () => void;
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  careers: CareerRole[];
  curatedVideos: CuratedVideoDoc[];
  progressMap: Record<string, ProgressEntry>;
  savedVideos: YouTubeVideoItem[];
  savedResumes: ResumeData[];
  interviewMap: Record<string, 'bookmarked' | 'practiced' | 'confident'>;
  activities: ActivityEntry[];
  preferredLanguage: VideoLanguage;
  setPreferredLanguage: (lang: VideoLanguage) => void;
  health: IntegrationHealth | null;
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  signInWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, pass: string) => Promise<void>;
  sendReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUserPreferences: (patch: Partial<UserProfile>) => Promise<void>;
  setSkillProgress: (careerId: string, skillId: string, skillTitle: string, status: ProgressStatus, notes?: string) => Promise<void>;
  saveVideo: (video: YouTubeVideoItem) => Promise<void>;
  toggleVideoCompleted: (videoId: string, completed: boolean) => Promise<void>;
  removeSavedVideo: (videoId: string) => Promise<void>;
  saveResume: (resume: ResumeData) => Promise<string | null>;
  deleteResume: (id: string) => Promise<void>;
  setInterviewStatus: (questionId: string, careerId: string, status: 'bookmarked' | 'practiced' | 'confident') => Promise<void>;
  logActivity: (type: ActivityEntry['type'], label: string, href?: string) => Promise<void>;
  refreshPublicCatalog: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [themePreference, setThemePreferenceState] = useState<'light' | 'dark' | 'system'>(() => {
    const saved = localStorage.getItem('nexora_theme_pref') || localStorage.getItem('devlearn_theme_v2');
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    return 'dark'; // Dark mode strictly default for new users
  });
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true
  );
  const theme: 'light' | 'dark' =
    themePreference === 'system' ? (systemDark ? 'dark' : 'light') : themePreference;
  const [route, setRoute] = useState<string>(() => window.location.hash.slice(1) || '/');
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [customCareers, setCustomCareers] = useState<CareerRole[]>([]);
  const [curatedVideos, setCuratedVideos] = useState<CuratedVideoDoc[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, ProgressEntry>>({});
  const [savedVideos, setSavedVideos] = useState<YouTubeVideoItem[]>([]);
  const [savedResumes, setSavedResumes] = useState<ResumeData[]>([]);
  const [interviewMap, setInterviewMap] = useState<Record<string, 'bookmarked' | 'practiced' | 'confident'>>({});
  const [activities, setActivities] = useState<ActivityEntry[]>([]);
  const [preferredLanguage, setPreferredLanguageState] = useState<VideoLanguage>(() => {
    const stored = localStorage.getItem('devpath_video_lang');
    return stored === 'Hindi' || stored === 'Telugu' ? stored : 'English';
  });
  const [health, setHealth] = useState<IntegrationHealth | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 4000);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('nexora_theme_pref', themePreference);
    localStorage.setItem('devlearn_theme_v2', theme);
  }, [theme, themePreference]);

  const setThemePreference = useCallback((pref: 'light' | 'dark' | 'system') => {
    setThemePreferenceState(pref);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemePreferenceState((prev) => {
      const effective = prev === 'system' ? (systemDark ? 'dark' : 'light') : prev;
      return effective === 'dark' ? 'light' : 'dark';
    });
  }, [systemDark]);

  const routeHistoryRef = React.useRef<string[]>([window.location.hash.slice(1) || '/']);

  useEffect(() => {
    const onHash = () => {
      const next = window.location.hash.slice(1) || '/';
      setRoute(next);
      const stack = routeHistoryRef.current;
      if (stack[stack.length - 1] !== next) {
        stack.push(next);
        if (stack.length > 40) stack.shift();
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((path: string) => {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    if (window.location.hash.slice(1) === normalized) return;
    window.location.hash = normalized;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const goBack = useCallback(() => {
    const stack = routeHistoryRef.current;
    if (stack.length > 1) {
      stack.pop(); // remove current route
      const prev = stack[stack.length - 1] || '/';
      window.location.hash = prev;
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    if ((window.location.hash.slice(1) || '/') !== '/') {
      window.location.hash = '/';
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    window.history.back();
  }, []);

  useEffect(() => {
    testConnection();
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.integrations) {
          setHealth({
            geminiConfigured: Boolean(data.integrations.geminiConfigured),
            youtubeConfigured: Boolean(data.integrations.youtubeConfigured),
            youtubeUnitsUsed: Number(data.quota?.youtubeUnitsUsed || 0),
            youtubeDailyLimit: Number(data.quota?.youtubeDailyLimit || 10000),
          });
        }
      })
      .catch(() => null);
  }, []);

  const refreshPublicCatalog = useCallback(async () => {
    try {
      const rolesSnap = await getDocs(query(collection(db, 'career_roles'), limit(40)));
      const loadedRoles: CareerRole[] = rolesSnap.docs.map((d) => {
        const x = d.data() as Record<string, unknown>;
        return {
          id: String(x.id || d.id),
          title: String(x.title || 'Custom Role'),
          category: String(x.category || 'Software Development'),
          tagline: String(x.tagline || ''),
          overview: String(x.overview || ''),
          responsibilities: ['Build and maintain reliable systems aligned with this career track'],
          requiredSkills: Array.isArray(x.tools) ? (x.tools as string[]) : [],
          languages: Array.isArray(x.languages) ? (x.languages as string[]) : [],
          technologies: Array.isArray(x.tools) ? (x.tools as string[]) : [],
          tools: Array.isArray(x.tools) ? (x.tools as string[]) : [],
          estimatedDuration: String(x.estimatedDuration || '6–9 months'),
          roadmapShUrl: String(x.roadmapRefUrl || 'https://roadmap.sh/'),
          lastVerified: 'Admin-added',
          isCustom: true,
          roadmap: [
            {
              id: `${sanitizeDocId(String(x.id || d.id))}-core`,
              title: `${String(x.title || 'Role')} Foundations`,
              level: 'Beginner',
              summary: String(x.tagline || x.overview || 'Core concepts for this career pathway.'),
              explanation: String(x.overview || ''),
              subtopics: ['Core Fundamentals', 'Key Tooling', 'First Hands-On Project'],
              prerequisites: [],
              estimatedHours: '25–40 hrs',
              docLabel: 'Reference Roadmap',
              docUrl: String(x.roadmapRefUrl || 'https://roadmap.sh/'),
              youtubeQuery: `${String(x.title || 'Developer')} tutorial`,
              practiceExercises: ['Complete one guided mini-project'],
              projectIdea: `Portfolio starter project for ${String(x.title || 'this role')}`,
            },
          ],
          docs: [{ label: 'Reference Source', url: String(x.roadmapRefUrl || 'https://roadmap.sh/'), source: 'community' }],
          projects: [
            {
              title: `${String(x.title || 'Role')} Starter Project`,
              level: 'Beginner',
              description: String(x.tagline || 'Apply foundational skills in a small deployable project.'),
              stack: Array.isArray(x.tools) ? (x.tools as string[]).slice(0, 3) : ['Git'],
            },
          ],
          relatedRoles: ['software-engineer'],
        };
      });
      setCustomCareers(loadedRoles);
    } catch {
      // Optional public custom careers — fail quietly if none
    }

    try {
      const vidSnap = await getDocs(
        query(collection(db, 'curated_videos'), where('status', '==', 'approved'), limit(100))
      );
      const validCurated = vidSnap.docs
        .map((d): CuratedVideoDoc | null => {
          const raw = d.data() as CuratedVideoDoc;
          const normalized = normalizeVideoEntry(raw);
          if (!normalized) return null;
          return {
            ...raw,
            ...normalized,
            language: raw.language || 'English',
          };
        })
        .filter((v): v is CuratedVideoDoc => v !== null);
      setCuratedVideos(validCurated);
    } catch {
      // Ignore when no approved videos exist
    }
  }, []);

  useEffect(() => {
    refreshPublicCatalog();
  }, [refreshPublicCatalog]);

  const loadUserRecords = useCallback(async (u: User) => {
    const uid = u.uid;
    try {
      const userRef = doc(db, 'users', uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const data = snap.data() as UserProfile;
        setProfile(data);
        if (data.preferredVideoLanguage) {
          setPreferredLanguageState(data.preferredVideoLanguage);
        }
      } else if (u.emailVerified) {
        const newProfile = {
          uid,
          email: u.email || '',
          displayName: (u.displayName || u.email?.split('@')[0] || 'Student').slice(0, 120),
          photoURL: u.photoURL || '',
          role: 'student',
          planTier: 'free',
          preferredVideoLanguage: preferredLanguage,
          selectedCareers: ['ai-engineer', 'data-analyst'],
          selectedLanguages: ['python', 'sql'],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(userRef, newProfile);
        setProfile({
          uid,
          email: newProfile.email,
          displayName: newProfile.displayName,
          photoURL: newProfile.photoURL,
          role: 'student',
          planTier: 'free',
          preferredVideoLanguage: preferredLanguage,
          selectedCareers: newProfile.selectedCareers,
          selectedLanguages: newProfile.selectedLanguages,
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${uid}`);
    }

    const adminMatch = Boolean(u.emailVerified && u.email === BOOTSTRAP_ADMIN_EMAIL);
    setIsAdmin(adminMatch);
    if (!adminMatch) {
      try {
        const adminDoc = await getDoc(doc(db, 'admins', uid));
        if (adminDoc.exists()) setIsAdmin(true);
      } catch {
        // Not admin
      }
    }

    try {
      const pSnap = await getDocs(query(collection(db, 'roadmap_progress'), where('userId', '==', uid), limit(200)));
      const map: Record<string, ProgressEntry> = {};
      pSnap.forEach((d) => {
        const x = d.data() as ProgressEntry;
        map[x.skillId] = x;
      });
      setProgressMap(map);
    } catch (err) {
      console.error('Progress load error:', err);
    }

    try {
      const vSnap = await getDocs(query(collection(db, 'saved_videos'), where('userId', '==', uid), limit(100)));
      const normalizedSaved = vSnap.docs
        .map((d) => {
          const x = d.data() as Record<string, unknown>;
          const base = {
            videoId: String(x.videoId || d.id),
            title: String(x.title || ''),
            channelTitle: String(x.channelTitle || ''),
            description: String(x.description || ''),
            thumbnailUrl: String(x.thumbnailUrl || ''),
            videoUrl: String(x.videoUrl || ''),
            publishedAt: String(x.publishedAt || ''),
            duration: String(x.duration || ''),
            language: (x.language as VideoLanguage | 'Unverified') || 'Unverified',
            languageConfidence: x.language === 'Unverified' ? 'unverified' : 'verified',
            careerId: String(x.careerId || ''),
            skillId: String(x.skillId || ''),
            level: (x.level as 'Beginner' | 'Intermediate' | 'Advanced') || 'Beginner',
            source: 'youtube_api' as const,
            aiReason: x.completed ? 'completed' : '',
          };
          return normalizeVideoEntry(base) as (YouTubeVideoItem & { completed?: boolean }) | null;
        })
        .filter((v): v is YouTubeVideoItem & { completed?: boolean } => v !== null);
      setSavedVideos(normalizedSaved);
    } catch (err) {
      console.error('Saved videos load error:', err);
    }

    try {
      const rSnap = await getDocs(query(collection(db, 'saved_resumes'), where('userId', '==', uid), limit(30)));
      setSavedResumes(
        rSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ResumeData, 'id'>),
        }))
      );
    } catch (err) {
      console.error('Saved resumes load error:', err);
    }

    try {
      const iSnap = await getDocs(query(collection(db, 'interview_progress'), where('userId', '==', uid), limit(100)));
      const map: Record<string, 'bookmarked' | 'practiced' | 'confident'> = {};
      iSnap.forEach((d) => {
        const x = d.data() as { questionId: string; status: 'bookmarked' | 'practiced' | 'confident' };
        map[x.questionId] = x.status;
      });
      setInterviewMap(map);
    } catch (err) {
      console.error('Interview progress load error:', err);
    }

    try {
      const aSnap = await getDocs(
        query(collection(db, 'user_activity'), where('userId', '==', uid), orderBy('createdAt', 'desc'), limit(20))
      );
      setActivities(
        aSnap.docs.map((d) => {
          const x = d.data() as { type: ActivityEntry['type']; label: string; href?: string; createdAt?: { toDate?: () => Date } };
          return {
            id: d.id,
            type: x.type,
            label: x.label,
            href: x.href,
            createdAt: x.createdAt?.toDate ? x.createdAt.toDate().toISOString() : undefined,
          };
        })
      );
    } catch {
      // Index or empty collection
    }
  }, [preferredLanguage]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          await loadUserRecords(u);
        } catch (err) {
          console.error('Failed loading user records:', err);
        }
      } else {
        setProfile(null);
        setIsAdmin(false);
        setProgressMap({});
        setSavedVideos([]);
        setSavedResumes([]);
        setInterviewMap({});
        setActivities([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadUserRecords]);

  const setPreferredLanguage = useCallback(
    (lang: VideoLanguage) => {
      setPreferredLanguageState(lang);
      localStorage.setItem('devpath_video_lang', lang);
      if (user && user.emailVerified && profile) {
        updateDoc(doc(db, 'users', user.uid), {
          preferredVideoLanguage: lang,
          updatedAt: serverTimestamp(),
        }).catch(() => null);
      }
    },
    [user, profile]
  );

  const logActivity = useCallback(
    async (type: ActivityEntry['type'], label: string, href?: string) => {
      if (!user || !user.emailVerified) return;
      try {
        const ref = await addDoc(collection(db, 'user_activity'), {
          userId: user.uid,
          type,
          label: label.slice(0, 240),
          href: (href || '').slice(0, 240),
          createdAt: serverTimestamp(),
        });
        setActivities((prev) => [{ id: ref.id, type, label, href, createdAt: new Date().toISOString() }, ...prev].slice(0, 20));
      } catch {
        // Non-critical activity write
      }
    },
    [user]
  );

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
    showToast('Signed in to DEVPATH.', 'success');
  }, [showToast]);

  const loginWithEmail = useCallback(
    async (email: string, pass: string) => {
      await signInWithEmailAndPassword(auth, email.trim(), pass);
      showToast('Signed in successfully.', 'success');
    },
    [showToast]
  );

  const registerWithEmail = useCallback(
    async (name: string, email: string, pass: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), pass);
      await updateProfile(cred.user, { displayName: name.trim() });
      showToast('Account created. Verify your email in Firebase Auth to unlock cloud saves.', 'info');
    },
    [showToast]
  );

  const sendReset = useCallback(
    async (email: string) => {
      await sendPasswordResetEmail(auth, email.trim());
      showToast('Password reset email sent.', 'success');
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    showToast('Signed out.', 'info');
    navigate('/');
  }, [navigate, showToast]);

  const updateUserPreferences = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!user) {
        showToast('Sign in to save profile preferences.', 'info');
        return;
      }
      const ref = doc(db, 'users', user.uid);
      const allowed: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (patch.displayName !== undefined) allowed.displayName = patch.displayName.slice(0, 120);
      if (patch.preferredVideoLanguage !== undefined) allowed.preferredVideoLanguage = patch.preferredVideoLanguage;
      if (patch.college !== undefined) allowed.college = patch.college.slice(0, 160);
      if (patch.graduationYear !== undefined) allowed.graduationYear = patch.graduationYear.slice(0, 16);
      if (patch.bio !== undefined) allowed.bio = patch.bio.slice(0, 500);
      if (patch.selectedCareers !== undefined) allowed.selectedCareers = patch.selectedCareers.slice(0, 10);
      if (patch.selectedLanguages !== undefined) allowed.selectedLanguages = patch.selectedLanguages.slice(0, 10);

      try {
        await updateDoc(ref, allowed);
        setProfile((prev) => (prev ? { ...prev, ...patch } : prev));
        if (patch.preferredVideoLanguage) setPreferredLanguageState(patch.preferredVideoLanguage);
        showToast('Profile preferences saved.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [user, showToast]
  );

  const setSkillProgress = useCallback(
    async (careerId: string, skillId: string, skillTitle: string, status: ProgressStatus, notes = '') => {
      if (!user) {
        showToast('Sign in with Google to save your roadmap progress.', 'info');
        navigate('/login');
        return;
      }
      const docId = sanitizeDocId(`${user.uid}_${skillId}`);
      const ref = doc(db, 'roadmap_progress', docId);
      const exists = Boolean(progressMap[skillId]);
      try {
        if (exists) {
          await updateDoc(ref, {
            status,
            notes: notes.slice(0, 1200),
            skillTitle: skillTitle.slice(0, 160),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            userId: user.uid,
            careerId: sanitizeDocId(careerId),
            skillId: sanitizeDocId(skillId),
            skillTitle: skillTitle.slice(0, 160),
            status,
            notes: notes.slice(0, 1200),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setProgressMap((prev) => ({
          ...prev,
          [skillId]: { careerId, skillId, skillTitle, status, notes },
        }));
        if (status === 'completed') {
          showToast(`Completed "${skillTitle}"`, 'success');
          logActivity('skill_completed', `Completed ${skillTitle}`, `/skill/${skillId}`);
        } else {
          showToast(`Updated "${skillTitle}" to ${status.replace('_', ' ')}`, 'info');
        }
      } catch (err) {
        handleFirestoreError(err, exists ? OperationType.UPDATE : OperationType.CREATE, `roadmap_progress/${docId}`);
      }
    },
    [user, progressMap, showToast, navigate, logActivity]
  );

  const saveVideo = useCallback(
    async (video: YouTubeVideoItem) => {
      if (!user) {
        showToast('Sign in to save YouTube tutorials.', 'info');
        navigate('/login');
        return;
      }
      const docId = sanitizeDocId(`${user.uid}_${video.videoId}`);
      try {
        await setDoc(doc(db, 'saved_videos', docId), {
          userId: user.uid,
          videoId: sanitizeDocId(video.videoId),
          title: video.title.slice(0, 300),
          channelTitle: video.channelTitle.slice(0, 160),
          thumbnailUrl: (video.thumbnailUrl || '').slice(0, 600),
          videoUrl: video.videoUrl.slice(0, 400),
          language: video.language,
          careerId: (video.careerId || '').slice(0, 128),
          skillId: (video.skillId || '').slice(0, 128),
          level: video.level || 'Beginner',
          duration: (video.duration || '').slice(0, 40),
          publishedAt: (video.publishedAt || '').slice(0, 64),
          completed: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setSavedVideos((prev) => [video, ...prev.filter((v) => v.videoId !== video.videoId)]);
        showToast('Saved video to your dashboard.', 'success');
        logActivity('video_saved', `Saved ${video.title.slice(0, 80)}`, '/saved');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `saved_videos/${docId}`);
      }
    },
    [user, showToast, navigate, logActivity]
  );

  const toggleVideoCompleted = useCallback(
    async (videoId: string, completed: boolean) => {
      if (!user) return;
      const docId = sanitizeDocId(`${user.uid}_${videoId}`);
      try {
        await updateDoc(doc(db, 'saved_videos', docId), {
          completed,
          updatedAt: serverTimestamp(),
        });
        setSavedVideos((prev) =>
          prev.map((v) => (v.videoId === videoId ? { ...v, aiReason: completed ? 'completed' : '' } : v))
        );
        if (completed) {
          showToast('Marked tutorial as completed.', 'success');
          logActivity('video_completed', 'Completed a saved tutorial', '/saved');
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `saved_videos/${docId}`);
      }
    },
    [user, showToast, logActivity]
  );

  const removeSavedVideo = useCallback(
    async (videoId: string) => {
      if (!user) return;
      const docId = sanitizeDocId(`${user.uid}_${videoId}`);
      try {
        await deleteDoc(doc(db, 'saved_videos', docId));
        setSavedVideos((prev) => prev.filter((v) => v.videoId !== videoId));
        showToast('Removed saved video.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `saved_videos/${docId}`);
      }
    },
    [user, showToast]
  );

  const saveResume = useCallback(
    async (resume: ResumeData): Promise<string | null> => {
      if (!user) {
        showToast('Sign in to save your resume to your account.', 'info');
        navigate('/login');
        return null;
      }
      const resumeId = resume.id ? sanitizeDocId(resume.id) : `res-${Date.now()}`;
      const payload = {
        userId: user.uid,
        title: (resume.title || 'Untitled Resume').slice(0, 140),
        templateId: resume.templateId,
        roleCategory: resume.roleCategory.slice(0, 120),
        experienceLevel: resume.experienceLevel,
        fullName: resume.fullName.slice(0, 120),
        email: resume.email.slice(0, 200),
        phone: resume.phone.slice(0, 40),
        location: resume.location.slice(0, 120),
        linkedin: resume.linkedin.slice(0, 300),
        github: resume.github.slice(0, 300),
        portfolio: resume.portfolio.slice(0, 300),
        summary: resume.summary.slice(0, 1200),
        objective: resume.objective.slice(0, 800),
        skills: resume.skills.slice(0, 1200),
        education: resume.education.slice(0, 10),
        projects: resume.projects.slice(0, 12),
        experience: resume.experience.slice(0, 12),
        certifications: resume.certifications.slice(0, 1000),
        achievements: resume.achievements.slice(0, 1000),
        additionalInfo: resume.additionalInfo.slice(0, 800),
        updatedAt: serverTimestamp(),
      };
      try {
        if (resume.id) {
          await updateDoc(doc(db, 'saved_resumes', resumeId), payload);
        } else {
          await setDoc(doc(db, 'saved_resumes', resumeId), { ...payload, createdAt: serverTimestamp() });
        }
        const saved: ResumeData = { ...resume, id: resumeId, userId: user.uid };
        setSavedResumes((prev) => [saved, ...prev.filter((r) => r.id !== resumeId)]);
        showToast('Resume saved to your account.', 'success');
        logActivity('resume_saved', `Saved resume "${resume.title}"`, '/resume-builder');
        return resumeId;
      } catch (err) {
        handleFirestoreError(err, resume.id ? OperationType.UPDATE : OperationType.CREATE, `saved_resumes/${resumeId}`);
        return null;
      }
    },
    [user, showToast, navigate, logActivity]
  );

  const deleteResume = useCallback(
    async (id: string) => {
      if (!user) return;
      try {
        await deleteDoc(doc(db, 'saved_resumes', sanitizeDocId(id)));
        setSavedResumes((prev) => prev.filter((r) => r.id !== id));
        showToast('Resume deleted.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `saved_resumes/${id}`);
      }
    },
    [user, showToast]
  );

  const setInterviewStatus = useCallback(
    async (questionId: string, careerId: string, status: 'bookmarked' | 'practiced' | 'confident') => {
      if (!user) {
        showToast('Sign in to track interview prep progress.', 'info');
        navigate('/login');
        return;
      }
      const docId = sanitizeDocId(`${user.uid}_${questionId}`);
      const exists = Boolean(interviewMap[questionId]);
      try {
        if (exists) {
          await updateDoc(doc(db, 'interview_progress', docId), { status, updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(db, 'interview_progress', docId), {
            userId: user.uid,
            questionId: sanitizeDocId(questionId),
            careerId: sanitizeDocId(careerId),
            status,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setInterviewMap((prev) => ({ ...prev, [questionId]: status }));
        showToast(`Marked question as ${status}.`, 'success');
      } catch (err) {
        handleFirestoreError(err, exists ? OperationType.UPDATE : OperationType.CREATE, `interview_progress/${docId}`);
      }
    },
    [user, interviewMap, showToast, navigate]
  );

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  }, []);

  const careers = useMemo(() => {
    const baseIds = new Set(BASE_CAREERS.map((c) => c.id));
    return [...BASE_CAREERS, ...customCareers.filter((c) => !baseIds.has(c.id))];
  }, [customCareers]);

  return (
    <AppContext.Provider
      value={{
        theme,
        themePreference,
        setThemePreference,
        toggleTheme,
        route,
        navigate,
        goBack,
        user,
        profile,
        authReady,
        isAdmin,
        careers,
        curatedVideos,
        progressMap,
        savedVideos,
        savedResumes,
        interviewMap,
        activities,
        preferredLanguage,
        setPreferredLanguage,
        health,
        toast,
        showToast,
        signInWithGoogle,
        loginWithEmail,
        registerWithEmail,
        sendReset,
        logout,
        updateUserPreferences,
        setSkillProgress,
        saveVideo,
        toggleVideoCompleted,
        removeSavedVideo,
        saveResume,
        deleteResume,
        setInterviewStatus,
        logActivity,
        refreshPublicCatalog,
        getIdToken,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
