import React from 'react';
import TrashIcon from './icons/TrashIcon';

interface StudyNotesOverlayProps {
  notes: string[];
  onRemove: (note: string) => void;
  onClose: () => void;
}

const StudyNotesOverlay: React.FC<StudyNotesOverlayProps> = ({ notes, onRemove, onClose }) => {
  return (
    <div 
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg relative transform transition-all duration-300 scale-95 opacity-0 animate-fade-in-scale flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="p-6 md:p-8 border-b border-rose-100 relative text-center">
            <button onClick={onClose} className="absolute top-1/2 -translate-y-1/2 right-6 text-gray-400 hover:text-gray-600 transition-colors z-10">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
            <h2 className="text-2xl font-bold text-gray-800">Ghi chú học tập</h2>
        </header>
        
        <div className="flex-1 overflow-y-auto p-6 md:p-8">
          {notes.length > 0 ? (
            <ul className="space-y-4">
              {notes.map((note, index) => (
                <li key={index} className="flex items-start gap-4 p-4 bg-rose-50 rounded-lg group">
                  <span className="flex-shrink-0 mt-1 w-2 h-2 bg-pink-400 rounded-full"></span>
                  <p className="flex-1 text-gray-700">{note}</p>
                  <button 
                    onClick={() => onRemove(note)}
                    className="text-gray-400 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                    aria-label="Xóa ghi chú"
                  >
                    <TrashIcon />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-center py-10">
              <p className="text-gray-500">Bạn chưa lưu ghi chú nào.</p>
              <p className="text-sm text-gray-400 mt-2">Nhấn vào biểu tượng lưu bên cạnh câu trả lời của nhân vật để bắt đầu!</p>
            </div>
          )}
        </div>

        <footer className="p-4 border-t border-rose-100">
            <button 
                onClick={onClose} 
                className="w-full py-3 px-6 bg-rose-100 text-rose-800 font-bold rounded-lg hover:bg-rose-200 transition-colors duration-300"
            >
                Đóng
            </button>
        </footer>
      </div>
      <style>{`
        @keyframes fade-in-scale {
            from { opacity: 0; transform: scale(0.95); }
            to { opacity: 1; transform: scale(1); }
        }
        .animate-fade-in-scale {
            animation: fade-in-scale 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default StudyNotesOverlay;