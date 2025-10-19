import React from 'react';

interface LoadingOverlayProps {
    message: string;
}

const LoadingSpinner: React.FC = () => (
    <div className="w-12 h-12 border-4 border-t-pink-500 border-gray-200 rounded-full animate-spin"></div>
);

const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ message }) => {
  return (
    <div className="absolute inset-0 bg-white/80 flex flex-col items-center justify-center z-50 backdrop-blur-sm">
      <LoadingSpinner />
      <p className="mt-4 text-lg font-medium text-gray-700">{message}</p>
    </div>
  );
};

export default LoadingOverlay;