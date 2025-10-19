import React from 'react';
import type { Quiz } from '../types';

interface QuizOverlayProps {
  quiz: Quiz | undefined; // Can be undefined when the quiz is over
  currentQuestionIndex: number;
  totalQuestions: number;
  onAnswer: (optionIndex: number) => void;
  onClose: () => void;
}

const QuizOverlay: React.FC<QuizOverlayProps> = ({ quiz, onAnswer, onClose, currentQuestionIndex, totalQuestions }) => {
  const hasAnswered = quiz?.userAnswerIndex !== undefined;

  const renderContent = () => {
    if (!quiz) {
      return (
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Hoàn thành!</h2>
          <p className="text-gray-600 mb-6">Bạn đã trả lời tất cả các câu hỏi. Làm tốt lắm!</p>
          <button onClick={onClose} className="w-full py-3 px-6 bg-gradient-to-r from-pink-500 to-purple-500 text-white font-bold rounded-lg shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300">
            Tuyệt vời!
          </button>
        </div>
      );
    }

    return (
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2 text-center">Câu hỏi trắc nghiệm</h2>
        <div className="text-center mb-6">
            <span className="text-sm font-medium text-gray-500 bg-rose-100 py-1 px-3 rounded-full">
                Câu hỏi {currentQuestionIndex + 1} / {totalQuestions}
            </span>
        </div>
        <p className="mb-4 text-lg text-gray-700">{quiz.question}</p>
        <div className="flex flex-col space-y-3">
          {quiz.options.map((option, index) => {
            const isCorrect = index === quiz.correctOptionIndex;
            const isSelected = index === quiz.userAnswerIndex;

            let buttonClass = 'bg-white hover:bg-rose-50 border-rose-200 text-gray-700'; // Default
            if (hasAnswered) {
              if (isCorrect) {
                buttonClass = 'bg-green-100 border-green-300 text-green-800 font-semibold'; // Correct
              } else if (isSelected) {
                buttonClass = 'bg-red-100 border-red-300 text-red-800'; // Incorrectly selected
              } else {
                buttonClass = 'bg-gray-100 border-gray-200 text-gray-500 opacity-70'; // Not selected
              }
            }
            
            const animationClass = isSelected && hasAnswered ? 'animate-answer-pop' : '';

            return (
              <button
                key={index}
                onClick={() => onAnswer(index)}
                disabled={hasAnswered}
                className={`w-full text-left p-4 border rounded-lg transition-all duration-300 disabled:cursor-not-allowed ${buttonClass} ${animationClass}`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div 
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-2xl shadow-2xl p-6 md:p-8 w-full max-w-lg relative transform transition-all duration-300 scale-95 opacity-0 animate-fade-in-scale"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors z-10">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
        {renderContent()}
      </div>
       <style>{`
        @keyframes fade-in-scale {
            from { opacity: 0; transform: scale(0.95); }
            to { opacity: 1; transform: scale(1); }
        }
        .animate-fade-in-scale {
            animation: fade-in-scale 0.3s ease-out forwards;
        }
        @keyframes answer-pop {
            0% { transform: scale(1); }
            50% { transform: scale(1.05); box-shadow: 0 4px 15px rgba(0,0,0,0.1); }
            100% { transform: scale(1); }
        }
        .animate-answer-pop {
            animation: answer-pop 0.4s ease-out;
        }
    `}</style>
    </div>
  );
};

export default QuizOverlay;