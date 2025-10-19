import React from 'react';
import type { LessonData } from '../types';
import TrashIcon from './icons/TrashIcon';

interface SavedLessonsListProps {
  lessons: LessonData[];
  onLoad: (id: string) => void;
  onDelete: (id: string) => void;
}

const SavedLessonsList: React.FC<SavedLessonsListProps> = ({ lessons, onLoad, onDelete }) => {
  const sortedLessons = [...lessons].sort((a, b) => (b.savedAt ?? 0) - (a.savedAt ?? 0));

  const handleDeleteClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation(); // Prevent the onLoad event from firing
    if (window.confirm('Bạn có chắc muốn xóa bài học này không?')) {
      onDelete(id);
    }
  };

  return (
    <div className="mb-8 p-6 bg-rose-50 border border-rose-200 rounded-lg">
      <h3 className="text-xl font-bold text-gray-700 mb-4">Các bài học đã lưu</h3>
      <div className="space-y-3 max-h-48 overflow-y-auto pr-2">
        {sortedLessons.map((lesson) => (
          <div
            key={lesson.id}
            onClick={() => onLoad(lesson.id)}
            className="group flex items-center justify-between p-4 bg-white rounded-lg shadow-sm hover:shadow-md hover:bg-rose-100 cursor-pointer transition-all"
          >
            <div>
              <p className="font-semibold text-gray-800">{lesson.characterName}</p>
              <p className="text-sm text-gray-500">
                Đã lưu lúc: {lesson.savedAt ? new Date(lesson.savedAt).toLocaleString('vi-VN') : 'Chưa rõ'}
              </p>
            </div>
            <button
              onClick={(e) => handleDeleteClick(e, lesson.id)}
              className="p-2 rounded-full text-gray-400 hover:bg-red-100 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
              aria-label="Xóa bài học"
            >
              <TrashIcon />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SavedLessonsList;