import React from 'react';
import { X, MapPin, ExternalLink, Navigation } from 'lucide-react';
import { openCompactPopup } from '../utils/popupUtils';

interface LocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  location: string;
  addressInfo: string;
}

export const LocationModal: React.FC<LocationModalProps> = ({
  isOpen,
  onClose,
  location,
  addressInfo,
}) => {
  if (!isOpen) return null;

  // Google Maps URL
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    location || addressInfo
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl">
        
        {/* Header */}
        <div className="bg-slate-50 px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-100 text-indigo-700 rounded-xl border border-indigo-200">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">İş Sahası Konumu</h3>
              <p className="text-xs text-slate-500">{addressInfo}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Map Representation Body */}
        <div className="p-6 space-y-4">
          <div className="bg-slate-50 border border-indigo-200 rounded-xl p-6 flex flex-col items-center justify-center text-center space-y-3 min-h-[200px] relative overflow-hidden">
            
            {/* Background grid design */}
            <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:16px_16px]" />

            <div className="p-3 bg-indigo-100 text-indigo-700 rounded-full border border-indigo-300 animate-bounce relative z-10 shadow-sm">
              <MapPin className="w-8 h-8" />
            </div>

            <div className="relative z-10">
              <div className="text-xs font-mono font-bold text-indigo-800">
                Koordinat / Adres: {location}
              </div>
              <div className="text-sm font-bold text-slate-900 mt-1">
                {addressInfo}
              </div>
              <p className="text-xs text-slate-500 mt-2 max-w-md">
                Saha çalışması sırasında kaydedilen GPS veya mahalle/sokak adresi konum bilgisi.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
            >
              Kapat
            </button>

            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => openCompactPopup(googleMapsUrl, e)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md transition-all cursor-pointer"
            >
              <Navigation className="w-4 h-4" />
              <span>Google Haritalar'da Aç</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
            </a>
          </div>
        </div>

      </div>
    </div>
  );
};
