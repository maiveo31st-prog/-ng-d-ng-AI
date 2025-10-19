import React from 'react';
import { ChatMessage, ChatRole } from '../types';

interface ChatMessageProps {
  message: ChatMessage;
  avatarUrl: string;
}

const ChatMessageComponent: React.FC<ChatMessageProps> = ({ message, avatarUrl }) => {
  const isModel = message.role === ChatRole.MODEL;

  const thinkingDots = (
    <div className="flex items-center space-x-1 h-5">
      <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></span>
      <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></span>
      <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{animationDelay: '0.3s'}}></span>
    </div>
  );

  return (
    <div className={`flex items-start gap-3 ${isModel ? '' : 'flex-row-reverse'}`}>
      {isModel && <img src={avatarUrl} alt="avatar" className="w-10 h-10 rounded-full flex-shrink-0" />}
      <div
        className={`relative group w-full max-w-xs md:max-w-md lg:max-w-lg px-4 py-3 rounded-2xl shadow-sm ${
          isModel
            ? 'bg-rose-100 text-gray-800 rounded-tl-none'
            : 'bg-purple-500 text-white rounded-br-none'
        }`}
      >
        {message.text === '...' && isModel ? thinkingDots : <p className="text-base whitespace-pre-wrap">{message.text}</p>}
      </div>
    </div>
  );
};

export default ChatMessageComponent;