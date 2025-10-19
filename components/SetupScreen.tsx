import React, { useState, useRef } from 'react';
import { extractTextFromImage } from '../services/geminiService';
import type { LessonData } from '../types';
import UploadIcon from './icons/UploadIcon';
import SavedLessonsList from './SavedLessonsList';
import LogoutIcon from './icons/LogoutIcon';

interface SetupScreenProps {
  onCreateLesson: (story: string, characterName: string, characterPronoun: string, studentPronoun: string, characterGender: 'male' | 'female' | 'other') => void;
  isLoading: boolean;
  savedLessons: LessonData[];
  onLoadLesson: (id: string) => void;
  onDeleteLesson: (id: string) => void;
  username: string;
  onLogout: () => void;
}

const SetupScreen: React.FC<SetupScreenProps> = ({ onCreateLesson, isLoading, savedLessons, onLoadLesson, onDeleteLesson, username, onLogout }) => {
  const [story, setStory] = useState('');
  const [characterName, setCharacterName] = useState('');
  const [characterPronoun, setCharacterPronoun] = useState('');
  const [studentPronoun, setStudentPronoun] = useState('');
  const [characterGender, setCharacterGender] = useState<'male' | 'female' | 'other'>('female');
  const [isExtractingText, setIsExtractingText] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (story.trim() && characterName.trim() && studentPronoun.trim() && characterPronoun.trim()) {
      onCreateLesson(story, characterName, characterPronoun, studentPronoun, characterGender);
    }
  };
  
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };
  
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsExtractingText(true);

    const promise = new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const result = reader.result as string;
            if (result) {
                resolve(result.split(',')[1]);
            } else {
                reject(new Error("Không thể đọc tệp dưới dạng Base64."));
            }
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });

    try {
        const base64String = await promise;
        const extractedText = await extractTextFromImage(base64String, file.type);
        setStory(prevStory => prevStory ? `${prevStory}\n\n${extractedText}`.trim() : extractedText);
    } catch (error) {
        console.error("Failed to extract text from image:", error);
        alert("Đã xảy ra lỗi khi trích xuất văn bản từ ảnh. Vui lòng thử lại.");
    } finally {
        setIsExtractingText(false);
    }
    
    if (e.target) {
        e.target.value = '';
    }
  };
  
  const LoadingSpinner: React.FC = () => (
    <div className="w-8 h-8 border-4 border-t-pink-500 border-gray-200 rounded-full animate-spin"></div>
  );

  return (
    <div className="p-6 md:p-10 flex flex-col items-center">
      <div className="w-full max-w-2xl">
        <div className="flex justify-between items-center w-full mb-8">
            <div className="text-center flex-grow">
                <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">Tạo Bài Học Tương Tác</h2>
                <p className="text-gray-600">Chào mừng, <span className="font-semibold text-pink-600">{username}</span>!</p>
            </div>
            <button onClick={onLogout} className="flex-shrink-0 p-2 rounded-full hover:bg-rose-100 transition-colors" aria-label="Đăng xuất">
              <LogoutIcon />
            </button>
        </div>
        
        {savedLessons.length > 0 && (
            <SavedLessonsList lessons={savedLessons} onLoad={onLoadLesson} onDelete={onDeleteLesson} />
        )}
        
        <form onSubmit={handleSubmit} className="space-y-6 mt-8">
          <div>
            <div className="flex justify-between items-center mb-2">
                <label htmlFor="story" className="block text-left text-sm font-medium text-gray-700">
                  Nội dung câu chuyện
                </label>
                <button
                  type="button"
                  onClick={handleUploadClick}
                  disabled={isExtractingText || isLoading}
                  className="flex items-center gap-2 text-sm font-semibold text-pink-600 hover:text-pink-800 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  <UploadIcon />
                  <span>{isExtractingText ? 'Đang trích xuất...' : 'Nhập từ ảnh'}</span>
                </button>
            </div>
            <textarea
              id="story"
              value={story}
              onChange={(e) => setStory(e.target.value)}
              placeholder="Ví dụ: Ngày xửa ngày xưa, có một chú rùa tên là Kiên Trì..."
              className="w-full h-40 p-4 bg-white/80 border border-rose-200 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition duration-200 resize-none"
              required
            />
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileSelect} 
              className="hidden" 
              accept="image/*"
            />
          </div>

          {isExtractingText && (
            <div className="w-full bg-rose-50 rounded-lg flex flex-col items-center justify-center text-center p-4 border border-dashed border-rose-200">
              <LoadingSpinner />
              <p className="mt-3 text-gray-600 font-medium">Đang đọc văn bản từ ảnh của bạn...</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="characterName" className="block text-left text-sm font-medium text-gray-700 mb-2">
                Tên nhân vật
              </label>
              <input
                id="characterName"
                type="text"
                value={characterName}
                onChange={(e) => setCharacterName(e.target.value)}
                placeholder="Ví dụ: Kiên Trì"
                className="w-full p-4 bg-white/80 border border-rose-200 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition duration-200"
                required
              />
            </div>
            <div>
              <label htmlFor="characterGender" className="block text-left text-sm font-medium text-gray-700 mb-2">
                Giới tính nhân vật
              </label>
              <select
                id="characterGender"
                value={characterGender}
                onChange={(e) => setCharacterGender(e.target.value as 'male' | 'female' | 'other')}
                className="w-full p-4 bg-white/80 border border-rose-200 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition duration-200"
              >
                <option value="female">Nữ</option>
                <option value="male">Nam</option>
                <option value="other">Khác</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="characterPronoun" className="block text-left text-sm font-medium text-gray-700 mb-2">
                Nhân vật tự xưng là
              </label>
              <input
                id="characterPronoun"
                type="text"
                value={characterPronoun}
                onChange={(e) => setCharacterPronoun(e.target.value)}
                placeholder="Ví dụ: tớ, cô, bà..."
                className="w-full p-4 bg-white/80 border border-rose-200 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition duration-200"
                required
              />
            </div>
            <div>
              <label htmlFor="studentPronoun" className="block text-left text-sm font-medium text-gray-700 mb-2">
                Nhân vật gọi học sinh là
              </label>
              <input
                id="studentPronoun"
                type="text"
                value={studentPronoun}
                onChange={(e) => setStudentPronoun(e.target.value)}
                placeholder="Ví dụ: bạn, em, con..."
                className="w-full p-4 bg-white/80 border border-rose-200 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition duration-200"
                required
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={isLoading || isExtractingText || !story.trim() || !characterName.trim() || !studentPronoun.trim() || !characterPronoun.trim()}
            className="w-full py-4 px-6 bg-gradient-to-r from-pink-500 to-purple-500 text-white font-bold rounded-lg shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
          >
            {isLoading ? 'Đang tạo...' : 'Bắt đầu bài học mới'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default SetupScreen;
