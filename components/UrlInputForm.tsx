import React, { useState, useEffect } from 'react';
import { SearchConfig, JournalPreset } from '../types';
import { constructSearchUrl } from '../services/natureCrawler';
import { AlertCircle, Link as LinkIcon, Calendar, Play, RefreshCw, History } from 'lucide-react';

interface Props {
  isLoading: boolean;
  onStart: (config: SearchConfig) => void;
}

// Helper to format enum keys for display (e.g., MACHINE_INTEL -> Machine Intel)
const formatPresetName = (key: string) => {
  return key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
};

export const UrlInputForm: React.FC<Props> = ({ isLoading, onStart }) => {
  const [url, setUrl] = useState('');
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [urlError, setUrlError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [history, setHistory] = useState<SearchConfig[]>([]);

  // Load history on mount
  useEffect(() => {
    const saved = localStorage.getItem('natureAggregatorHistory');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load history");
      }
    }
  }, []);

  // Real-time validation and preview construction
  useEffect(() => {
    if (!url) {
      setPreviewUrl('');
      setUrlError(null);
      return;
    }

    if (!url.includes('nature.com')) {
      setUrlError('URL must be from nature.com domain');
      setPreviewUrl('');
      return;
    }

    // Basic structure check
    try {
      const parsed = new URL(url);
      if (!parsed.pathname.includes('/research-articles') && !parsed.pathname.includes('/articles')) {
         // Warning but not blocking, as some lists might differ
      }
      setUrlError(null);
      const constructed = constructSearchUrl({ baseUrl: url, year }, 1);
      setPreviewUrl(constructed);
    } catch (e) {
      setUrlError('Invalid URL format');
      setPreviewUrl('');
    }
  }, [url, year]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (urlError || !url) return;

    const config = { baseUrl: url, year };
    
    // Save to history
    const newHistory = [config, ...history.filter(h => h.baseUrl !== config.baseUrl)].slice(0, 5);
    setHistory(newHistory);
    localStorage.setItem('natureAggregatorHistory', JSON.stringify(newHistory));

    onStart(config);
  };

  const loadHistoryItem = (item: SearchConfig) => {
    setUrl(item.baseUrl);
    setYear(item.year);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-nature-border p-6 mb-8">
      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* URL Input Section */}
        <div>
          <label className="block text-sm font-semibold text-nature-dark mb-2">
            Journal List URL
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <LinkIcon className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="url"
              className={`block w-full pl-10 pr-3 py-3 border ${urlError ? 'border-nature-red focus:ring-nature-red' : 'border-gray-300 focus:ring-blue-500'} rounded-lg focus:outline-none focus:ring-2 focus:border-transparent transition-all`}
              placeholder="e.g. https://www.nature.com/natbiomedeng/research-articles"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
          </div>
          
          {/* Quick Presets */}
          <div className="mt-3">
             <span className="text-xs text-gray-500 py-1 block mb-1">Popular Journals:</span>
             <div className="flex flex-wrap gap-2">
               {Object.entries(JournalPreset).map(([key, val]) => (
                 <button
                  key={key}
                  type="button"
                  onClick={() => setUrl(val)}
                  className="text-[11px] bg-gray-50 hover:bg-blue-50 text-gray-600 hover:text-blue-700 border border-gray-200 hover:border-blue-200 px-2.5 py-1.5 rounded-full transition-all duration-200"
                 >
                   {formatPresetName(key)}
                 </button>
               ))}
             </div>
          </div>

          {urlError && (
            <p className="mt-2 text-sm text-nature-red flex items-center gap-1">
              <AlertCircle size={14} /> {urlError}
            </p>
          )}
        </div>

        {/* Year Input Section */}
        <div className="flex gap-4 items-start">
          <div className="w-1/3">
            <label className="block text-sm font-semibold text-nature-dark mb-2">
              Year
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Calendar className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="number"
                min="1900"
                max="2100"
                className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="w-2/3">
             <label className="block text-sm font-semibold text-nature-dark mb-2">
              Generated URL Preview
            </label>
            <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 text-xs font-mono text-gray-600 truncate h-[46px] flex items-center">
              {previewUrl || 'Waiting for valid input...'}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-between items-center pt-2">
          {history.length > 0 && (
             <div className="flex items-center gap-2">
               <History size={16} className="text-gray-400" />
               <div className="flex -space-x-2">
                 {history.slice(0,3).map((h, i) => (
                    <button 
                      key={i}
                      type="button"
                      onClick={() => loadHistoryItem(h)}
                      title={`${h.baseUrl} (${h.year})`}
                      className="w-8 h-8 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-xs text-blue-600 hover:bg-blue-100 hover:z-10 transition-colors"
                    >
                      {h.year.slice(2)}
                    </button>
                 ))}
               </div>
             </div>
          )}

          <button
            type="submit"
            disabled={isLoading || !!urlError || !url}
            className={`flex items-center gap-2 px-8 py-3 rounded-lg font-bold text-white shadow-md transition-all transform active:scale-95 ml-auto
              ${isLoading || !!urlError || !url 
                ? 'bg-gray-400 cursor-not-allowed' 
                : 'bg-nature-red hover:bg-red-700 hover:shadow-lg'}`}
          >
            {isLoading ? (
              <>
                <RefreshCw className="animate-spin h-5 w-5" />
                Processing...
              </>
            ) : (
              <>
                <Play className="h-5 w-5 fill-current" />
                Start Aggregation
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};