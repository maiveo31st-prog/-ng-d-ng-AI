import React from 'react';

interface AvatarProps {
  imageUrl: string;
  isSpeaking: boolean;
}

const Avatar: React.FC<AvatarProps> = ({ imageUrl, isSpeaking }) => {
  return (
    <div className="relative w-48 h-48">
        <div className="absolute inset-0 bg-gradient-to-br from-pink-300 to-purple-300 rounded-full animate-pulse opacity-50 blur-xl"></div>
        <img
            src={imageUrl}
            alt="Character Avatar"
            className={`relative w-full h-full object-cover rounded-full shadow-lg border-4 border-white transition-transform duration-300 ${
              isSpeaking ? 'animate-speak' : 'animate-float'
            }`}
            style={{ animationDuration: isSpeaking ? '1.5s' : '6s' }}
        />
        <style>{`
            @keyframes float {
                0% { transform: translateY(0px); }
                50% { transform: translateY(-10px); }
                100% { transform: translateY(0px); }
            }
            @keyframes speak {
                0% { transform: scale(1); }
                50% { transform: scale(1.03); }
                100% { transform: scale(1); }
            }
            .animate-float {
              animation-name: float;
              animation-timing-function: ease-in-out;
              animation-iteration-count: infinite;
            }
            .animate-speak {
              animation-name: speak;
              animation-timing-function: ease-in-out;
              animation-iteration-count: infinite;
            }
        `}</style>
    </div>
  );
};

export default Avatar;