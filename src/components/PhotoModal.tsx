import React, { useState } from 'react';
import { X, ChevronLeft, ChevronRight, Download, Image as ImageIcon, ExternalLink } from 'lucide-react';
import { openCompactPopup } from '../utils/popupUtils';

interface PhotoModalProps {
  isOpen: boolean;
  onClose: () => void;
  photos: string[];
  title: string;
}

export const PhotoModal: React.FC<PhotoModalProps> = ({
  isOpen,
  onClose,
  photos,
  title,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  if (!isOpen || !photos || photos.length === 0) return null;

  const currentPhoto = photos[currentIndex] || photos[0];

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % photos.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-slate-50 px-5 py-3 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900 truncate">{title}</h3>
            <span className="text-xs bg-slate-200 text-slate-800 px-2 py-0.5 rounded-full font-mono font-semibold">
              {currentIndex + 1} / {photos.length}
            </span>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Photo View */}
        <div className="relative flex-1 bg-slate-900 flex items-center justify-center overflow-hidden min-h-[350px] p-4">
          <img
            src={currentPhoto}
            alt={`Saha Fotoğrafı ${currentIndex + 1}`}
            className="max-h-[65vh] w-auto max-w-full object-contain rounded-lg shadow-lg"
          />

          {/* Navigation Arrows */}
          {photos.length > 1 && (
            <>
              <button
                onClick={handlePrev}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-2.5 bg-slate-800/80 hover:bg-slate-700 text-white rounded-full border border-slate-600 transition-all shadow-lg"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              <button
                onClick={handleNext}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-2.5 bg-slate-800/80 hover:bg-slate-700 text-white rounded-full border border-slate-600 transition-all shadow-lg"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}
        </div>

        {/* Thumbnails Footer */}
        <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2 overflow-x-auto">
            {photos.map((imgUrl, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className={`w-14 h-14 rounded-lg overflow-hidden border-2 transition-all ${
                  currentIndex === idx ? 'border-emerald-600 scale-105 shadow-sm' : 'border-slate-300 opacity-60 hover:opacity-100'
                }`}
              >
                <img src={imgUrl} alt="Thumbnail" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <a
              href={currentPhoto}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => openCompactPopup(currentPhoto, e)}
              className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
              title="Fotoğrafı ortalanmış pencerede aç"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Linke Git</span>
            </a>

            <a
              href={currentPhoto}
              target="_blank"
              rel="noreferrer"
              download
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all shadow-sm"
            >
              <Download className="w-4 h-4" />
              <span>Orijinalini İndir</span>
            </a>
          </div>
        </div>

      </div>
    </div>
  );
};
