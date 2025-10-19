import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { Chat } from '@google/genai';
import { LessonData, ChatMessage, ChatRole, Quiz } from '../types';
import { createChatSession, textToSpeech, sanitizeForTTS } from '../services/geminiService';
import { decode, decodeAudioData } from '../utils/audioUtils';
import ChatMessageComponent from './ChatMessage';
import Avatar from './Avatar';
import BackIcon from './icons/BackIcon';
import SendIcon from './icons/SendIcon';
import MicrophoneIcon from './icons/MicrophoneIcon';
import SoundOnIcon from './icons/SoundOnIcon';
import SoundOffIcon from './icons/SoundOffIcon';
import QuizIcon from './icons/QuizIcon';
import QuizOverlay from './QuizOverlay';
import StarIcon from './icons/StarIcon';
import StarFilledIcon from './icons/StarFilledIcon';
import LogoutIcon from './icons/LogoutIcon';

interface ChatScreenProps {
  lessonData: LessonData;
  onReset: () => void;
  onSaveLesson: (lesson: LessonData, messages: ChatMessage[]) => void;
  isLessonSaved: boolean;
  onLogout: () => void;
}

const ChatScreen: React.FC<ChatScreenProps> = ({ lessonData, onReset, onSaveLesson, isLessonSaved, onLogout }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [audioQueue, setAudioQueue] = useState<AudioBuffer[]>([]);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  
  const [sessionQuizzes, setSessionQuizzes] = useState<Quiz[]>([]);
  const [currentQuizIndex, setCurrentQuizIndex] = useState(0);
  const [isQuizVisible, setIsQuizVisible] = useState(false);

  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved'>(isLessonSaved ? 'saved' : 'idle');

  const chatSessionRef = useRef<Chat | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const currentAudioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const { story, characterName, characterPronoun, studentPronoun, characterGender, characterAge, chatHistory } = lessonData;

  useEffect(() => {
    setSaveStatus(isLessonSaved ? 'saved' : 'idle');
  }, [isLessonSaved]);

  useEffect(() => {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    audioContextRef.current = audioCtx;

    const resumeAudio = () => {
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
    };
    document.addEventListener('click', resumeAudio, { once: true });
    document.addEventListener('touchstart', resumeAudio, { once: true });

    return () => {
      if (audioCtx.state !== 'closed') {
        audioCtx.close().catch(console.error);
      }
      document.removeEventListener('click', resumeAudio);
      document.removeEventListener('touchstart', resumeAudio);
    };
  }, []);

  const processTextForAudio = useCallback(async (text: string) => {
    const trimmedText = text.trim();
    if (isMuted || !trimmedText || !audioContextRef.current || audioContextRef.current.state === 'closed') return;
  
    try {
      const base64Audio = await textToSpeech(trimmedText, characterGender, characterAge);
      
      if (!base64Audio || !audioContextRef.current || audioContextRef.current.state === 'closed') {
        return;
      }

      const audioData = decode(base64Audio);
      const audioBuffer = await decodeAudioData(audioData, audioContextRef.current, 24000, 1);
      
      setAudioQueue(prev => [...prev, audioBuffer]);
    } catch (error) {
      console.error(`Failed to process text for audio: "${trimmedText}"`, error);
    }
  }, [characterGender, characterAge, isMuted]);

  useEffect(() => {
    if (isAudioPlaying || audioQueue.length === 0 || !audioContextRef.current) {
      return;
    }

    const audioCtx = audioContextRef.current;
    if (audioCtx.state === 'closed') return;

    const nextAudioBuffer = audioQueue[0];

    setIsAudioPlaying(true);
    setIsSpeaking(true);

    const source = audioCtx.createBufferSource();
    source.buffer = nextAudioBuffer;
    source.connect(audioCtx.destination);
    source.start();
    currentAudioSourceRef.current = source;

    source.onended = () => {
      currentAudioSourceRef.current = null;
      setIsAudioPlaying(false);
      setAudioQueue(prev => {
        const newQueue = prev.slice(1);
        if (newQueue.length === 0) {
          setIsSpeaking(false);
        }
        return newQueue;
      });
    };
  }, [audioQueue, isAudioPlaying]);

  useEffect(() => {
    chatSessionRef.current = createChatSession(story, characterName, characterPronoun, studentPronoun, chatHistory);
    
    if (chatHistory && chatHistory.length > 0) {
        setMessages(chatHistory);
    } else {
        const initializeChat = async () => {
          setIsLoading(true);
          setMessages([{ role: ChatRole.MODEL, text: '...' }]);
          try {
            const response = await chatSessionRef.current!.sendMessage({ 
              message: `Hãy bắt đầu cuộc trò chuyện. Giới thiệu bản thân và mời ${studentPronoun} đặt câu hỏi về câu chuyện.`
            });
            const data = JSON.parse(response.text);
            const sanitizedAnswer = sanitizeForTTS(data.answer);
            
            const initialMessage: ChatMessage = {
              role: ChatRole.MODEL,
              text: sanitizedAnswer,
            };
            setMessages([initialMessage]);
            processTextForAudio(sanitizedAnswer);

          } catch (e) {
            console.error("Failed to initialize chat:", e);
            setMessages([{ role: ChatRole.MODEL, text: `Xin chào! Có lỗi xảy ra, ${studentPronoun} thử lại sau nhé.` }]);
          } finally {
            setIsLoading(false);
          }
        };
        initializeChat();
    }
    
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'vi-VN';

        recognition.onresult = (event: any) => {
            let finalTranscript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                finalTranscript += event.results[i][0].transcript;
            }
            setUserInput(finalTranscript);
        };
        
        recognition.onstart = () => setIsRecording(true);
        recognition.onend = () => setIsRecording(false);
        recognition.onerror = (event: any) => {
          console.error("Speech recognition error:", event.error);
          setIsRecording(false);
        };
        recognitionRef.current = recognition;
    }

    return () => {
        recognitionRef.current?.abort();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story, characterName, characterPronoun, studentPronoun, chatHistory]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  const handleToggleMute = () => {
    const newMutedState = !isMuted;
    setIsMuted(newMutedState);

    if (newMutedState) {
      if (currentAudioSourceRef.current) {
        currentAudioSourceRef.current.stop();
        currentAudioSourceRef.current = null;
      }
      setAudioQueue([]);
      setIsAudioPlaying(false);
      setIsSpeaking(false);
    }
  };

  const handleSendMessage = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedInput = userInput.trim();
    if (!trimmedInput || isLoading || !chatSessionRef.current) return;

    if (isRecording) {
      recognitionRef.current?.stop();
    }
    
    if (currentAudioSourceRef.current) {
        currentAudioSourceRef.current.stop();
        currentAudioSourceRef.current = null;
    }
    setAudioQueue([]);
    setIsAudioPlaying(false);
    setIsSpeaking(false);

    const userMessage: ChatMessage = { role: ChatRole.USER, text: trimmedInput };
    setMessages(prev => [...prev, userMessage]);
    setUserInput('');
    setIsLoading(true);
    setMessages(prev => [...prev, { role: ChatRole.MODEL, text: '...' }]);

    try {
      const response = await chatSessionRef.current.sendMessage({ message: trimmedInput });
      
      const responseData = JSON.parse(response.text);
      const sanitizedAnswer = sanitizeForTTS(responseData.answer);

      const modelMessage: ChatMessage = {
        role: ChatRole.MODEL,
        text: sanitizedAnswer,
      };

      setMessages(prev => {
        const newMessages = [...prev];
        newMessages[newMessages.length - 1] = modelMessage;
        return newMessages;
      });

      processTextForAudio(sanitizedAnswer);

    } catch (error) {
      console.error("Error sending message:", error);
      const errorMessage: ChatMessage = { role: ChatRole.MODEL, text: "Tớ xin lỗi, tớ không thể trả lời ngay bây giờ. Bạn thử lại sau nhé." };
      setMessages(prev => {
        const newMessages = [...prev];
        newMessages[newMessages.length - 1] = errorMessage;
        return newMessages;
      });
    } finally {
      setIsLoading(false);
    }
  }, [userInput, isLoading, isRecording, processTextForAudio]);
  
  const handleSaveClick = () => {
      onSaveLesson(lessonData, messages);
      setSaveStatus('saved');
  };

  const handleOpenQuiz = () => {
    if (lessonData.quizzes && lessonData.quizzes.length > 0) {
      setSessionQuizzes(lessonData.quizzes.map(q => ({ ...q, userAnswerIndex: undefined })));
      setCurrentQuizIndex(0);
      setIsQuizVisible(true);
    } else {
      alert("Không có câu hỏi nào được tạo cho câu chuyện này.");
    }
  };

  const handleQuizAnswer = (optionIndex: number) => {
    if (currentQuizIndex >= sessionQuizzes.length) return;

    setSessionQuizzes(prevQuizzes => {
      const newQuizzes = [...prevQuizzes];
      newQuizzes[currentQuizIndex] = {
        ...newQuizzes[currentQuizIndex],
        userAnswerIndex: optionIndex,
      };
      return newQuizzes;
    });

    setTimeout(() => {
      setCurrentQuizIndex(prevIndex => prevIndex + 1);
    }, 1500);
  };

  const handleCloseQuiz = () => setIsQuizVisible(false);

  const handleMicClick = () => {
    if (!recognitionRef.current) return;
    if (audioContextRef.current?.state === 'suspended') {
        audioContextRef.current.resume();
    }
    if (isRecording) {
      recognitionRef.current.stop();
    } else {
      setUserInput('');
      recognitionRef.current.start();
    }
  };

  return (
    <div className="flex flex-col h-[70vh]">
      <header className="flex items-center justify-between p-4 border-b border-rose-200">
        <div className="flex items-center gap-2">
            <button onClick={onReset} className="p-2 rounded-full hover:bg-rose-100 transition-colors" aria-label="Quay lại">
              <BackIcon />
            </button>
            <button onClick={handleToggleMute} className="p-2 rounded-full hover:bg-rose-100 transition-colors text-gray-600" aria-label={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}>
              {isMuted ? <SoundOffIcon /> : <SoundOnIcon />}
            </button>
            <button onClick={handleOpenQuiz} className="p-2 rounded-full hover:bg-rose-100 transition-colors text-gray-600" title="Câu hỏi trắc nghiệm" aria-label="Mở câu hỏi trắc nghiệm">
              <QuizIcon />
            </button>
            <button onClick={handleSaveClick} className="p-2 rounded-full hover:bg-rose-100 transition-colors text-gray-600" title={saveStatus === 'saved' ? "Đã lưu bài học" : "Lưu bài học"} aria-label="Lưu bài học">
               {saveStatus === 'saved' ? <StarFilledIcon /> : <StarIcon />}
            </button>
             <button onClick={onLogout} className="p-2 rounded-full hover:bg-rose-100 transition-colors text-gray-600" title="Đăng xuất" aria-label="Đăng xuất">
              <LogoutIcon />
            </button>
        </div>
        <div className="text-center">
            <h2 className="font-bold text-lg">{lessonData.characterName}</h2>
            <p className="text-sm text-pink-500 font-medium">Sẵn sàng trò chuyện!</p>
        </div>
        <div className="w-10 h-10 flex-shrink-0">
          <img src={lessonData.avatarUrl} alt="avatar" className="w-10 h-10 rounded-full" />
        </div>
      </header>
      
      <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-rose-50/30">
        <div className="flex flex-col items-center mb-6">
          <Avatar imageUrl={lessonData.avatarUrl} isSpeaking={isSpeaking} />
          <p className="mt-4 text-center text-gray-600">
            Trò chuyện với <strong>{lessonData.characterName}</strong> để tìm hiểu thêm về câu chuyện nhé!
          </p>
        </div>
        {messages.map((msg, index) => (
          <ChatMessageComponent
            key={index}
            message={msg}
            avatarUrl={lessonData.avatarUrl}
          />
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 border-t border-rose-200 bg-white/70">
        <form onSubmit={handleSendMessage} className="flex items-center gap-3">
          <button 
            type="button"
            onClick={handleMicClick}
            className={`w-12 h-12 flex-shrink-0 flex items-center justify-center rounded-full transition-colors ${
              isRecording 
              ? 'bg-red-500 text-white animate-pulse' 
              : 'bg-rose-100 hover:bg-rose-200'
            }`}
            disabled={isLoading}
            aria-label={isRecording ? 'Dừng ghi âm' : 'Bắt đầu ghi âm'}
          >
            <MicrophoneIcon />
          </button>
          <input
            type="text"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder={isRecording ? 'Đang lắng nghe...' : `Hỏi ${lessonData.characterName} điều gì đó...`}
            className="flex-1 p-3 bg-rose-100/70 border-transparent rounded-full focus:ring-2 focus:ring-pink-500 focus:outline-none transition"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !userInput.trim()}
            className="w-12 h-12 flex items-center justify-center bg-pink-500 text-white rounded-full hover:bg-pink-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Gửi tin nhắn"
          >
            <SendIcon />
          </button>
        </form>
      </div>
       {isQuizVisible && (
        <QuizOverlay 
            quiz={sessionQuizzes[currentQuizIndex]}
            currentQuestionIndex={currentQuizIndex}
            totalQuestions={sessionQuizzes.length}
            onClose={handleCloseQuiz}
            onAnswer={handleQuizAnswer}
        />
      )}
    </div>
  );
};

export default ChatScreen;