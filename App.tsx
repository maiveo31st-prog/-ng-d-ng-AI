import React, { useState, useCallback, useEffect } from 'react';
import { generateAvatar, generateQuizzes, analyzeCharacter } from './services/geminiService';
import { getCurrentUser, registerUser, loginUser, logout } from './services/authService';
import SetupScreen from './components/SetupScreen';
import ChatScreen from './components/ChatScreen';
import LoadingOverlay from './components/LoadingOverlay';
import AuthScreen from './components/AuthScreen';
import type { LessonData, ChatMessage, User } from './types';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [lessonData, setLessonData] = useState<LessonData | null>(null);
  const [savedLessons, setSavedLessons] = useState<LessonData[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');

  useEffect(() => {
    // Register the service worker for PWA capabilities
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
          .then(registration => {
            console.log('ServiceWorker registration successful with scope: ', registration.scope);
          })
          .catch(error => {
            console.log('ServiceWorker registration failed: ', error);
          });
      });
    }

    const user = getCurrentUser();
    if (user) {
      setCurrentUser(user);
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      try {
        const key = `savedLessons_${currentUser.username}`;
        const storedLessons = localStorage.getItem(key);
        setSavedLessons(storedLessons ? JSON.parse(storedLessons) : []);
      } catch (error) {
        console.error("Failed to load lessons for user:", error);
        setSavedLessons([]);
      }
    } else {
      setSavedLessons([]);
    }
  }, [currentUser]);

  const handleRegister = (username: string, pass: string): boolean => {
      if (registerUser(username, pass)) {
          setCurrentUser({ username });
          return true;
      }
      return false;
  };
  
  const handleLogin = (username: string, pass: string, rememberMe: boolean): boolean => {
      if (loginUser(username, pass, rememberMe)) {
          setCurrentUser({ username });
          return true;
      }
      return false;
  };
  
  const handleLogout = () => {
      logout();
      setCurrentUser(null);
      setLessonData(null);
  };

  const handleCreateLesson = useCallback(async (story: string, characterName: string, characterPronoun: string, studentPronoun: string, characterGender: 'male' | 'female' | 'other') => {
    setIsLoading(true);
    setLoadingMessage('Đang phân tích câu chuyện, tạo nhân vật và bộ câu hỏi...');
    try {
      const [avatarUrl, quizzes, characterAge] = await Promise.all([
        generateAvatar(story, characterName),
        generateQuizzes(story),
        analyzeCharacter(story, characterName)
      ]);
      
      const shuffledQuizzes = [...quizzes].sort(() => Math.random() - 0.5);
      
      const newLesson: LessonData = {
        id: Date.now().toString(),
        story,
        characterName,
        avatarUrl,
        characterPronoun,
        studentPronoun,
        characterGender,
        characterAge,
        quizzes: shuffledQuizzes,
        chatHistory: [],
      };
      setLessonData(newLesson);

    } catch (error) {
      console.error("Failed to create lesson:", error);
      alert("Đã xảy ra lỗi khi tạo bài học. Vui lòng thử lại.");
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  }, []);
  
  const handleSaveLesson = useCallback((currentLesson: LessonData, messages: ChatMessage[]) => {
    if (!currentUser) return;
    const key = `savedLessons_${currentUser.username}`;

    setSavedLessons(prevLessons => {
        const lessonToSave = { ...currentLesson, chatHistory: messages, savedAt: Date.now() };
        const existingIndex = prevLessons.findIndex(lesson => lesson.id === lessonToSave.id);
        
        let updatedLessons;
        if (existingIndex > -1) {
            updatedLessons = [...prevLessons];
            updatedLessons[existingIndex] = lessonToSave;
        } else {
            updatedLessons = [...prevLessons, lessonToSave];
        }

        try {
            localStorage.setItem(key, JSON.stringify(updatedLessons));
        } catch (error) {
            console.error("Failed to save lessons to localStorage:", error);
            alert("Không thể lưu bài học. Bộ nhớ có thể đã đầy.");
        }
        return updatedLessons;
    });
  }, [currentUser]);

  const handleLoadLesson = useCallback((lessonId: string) => {
    const lessonToLoad = savedLessons.find(lesson => lesson.id === lessonId);
    if (lessonToLoad) {
      setLessonData(lessonToLoad);
    }
  }, [savedLessons]);

  const handleDeleteLesson = useCallback((lessonId: string) => {
    if (!currentUser) return;
    const key = `savedLessons_${currentUser.username}`;
    setSavedLessons(prevLessons => {
        const updatedLessons = prevLessons.filter(lesson => lesson.id !== lessonId);
        try {
            localStorage.setItem(key, JSON.stringify(updatedLessons));
        } catch (error) {
            console.error("Failed to update localStorage after deletion:", error);
        }
        return updatedLessons;
    });
  }, [currentUser]);

  const handleReset = useCallback(() => {
    setLessonData(null);
  }, []);
  
  const renderContent = () => {
      if (!currentUser) {
          return <AuthScreen onLogin={handleLogin} onRegister={handleRegister} />;
      }
      if (!lessonData) {
          return (
              <SetupScreen 
                username={currentUser.username}
                onCreateLesson={handleCreateLesson} 
                isLoading={isLoading}
                savedLessons={savedLessons}
                onLoadLesson={handleLoadLesson}
                onDeleteLesson={handleDeleteLesson}
                onLogout={handleLogout}
              />
          );
      }
      return (
          <ChatScreen 
            lessonData={lessonData} 
            onReset={handleReset}
            onSaveLesson={handleSaveLesson}
            isLessonSaved={savedLessons.some(l => l.id === lessonData.id && l.savedAt !== undefined)}
            onLogout={handleLogout}
          />
      );
  };

  return (
    <div className="bg-rose-50 min-h-screen text-gray-800 transition-colors duration-300 font-sans">
      <div className="container mx-auto p-4 max-w-4xl">
        <header className="text-center my-8">
            <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-purple-500">
                Vạn Kính Văn Học
            </h1>
        </header>
        <main className="bg-white/70 backdrop-blur-xl rounded-2xl shadow-lg overflow-y-auto min-h-[70vh] border border-white">
          {isLoading && <LoadingOverlay message={loadingMessage} />}
          {renderContent()}
        </main>
        <footer className="text-center py-6 text-sm text-gray-500">
          <p>Cung cấp bởi Gemini API & React. Thiết kế cho trải nghiệm học tập sáng tạo.</p>
        </footer>
      </div>
    </div>
  );
};

export default App;