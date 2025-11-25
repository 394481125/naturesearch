import React, { useState } from 'react';
import { UrlInputForm } from './components/UrlInputForm';
import { Dashboard } from './components/Dashboard';
import { Article, SearchConfig, CrawlStatus } from './types';
import { crawlArticles } from './services/natureCrawler';
import { BookOpen, AlertTriangle, Network } from 'lucide-react';

const App: React.FC = () => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [status, setStatus] = useState<CrawlStatus>({
    state: 'idle',
    message: '',
    progress: 0,
    totalArticles: 0,
    totalPages: 0,
    currentPage: 0
  });

  const handleStartCrawl = async (config: SearchConfig) => {
    setArticles([]); // Clear previous results
    
    try {
      const results = await crawlArticles(config, (newStatus) => {
        setStatus(newStatus);
      });
      setArticles(results);
    } catch (error) {
      console.error(error);
      // Status is already updated to error in the service catch block
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-nature-dark font-sans selection:bg-nature-red selection:text-white">
      
      {/* Header */}
      <header className="bg-nature-dark text-white pt-8 pb-16 px-6 shadow-md relative overflow-hidden">
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="bg-nature-red p-2 rounded-lg">
              <BookOpen className="text-white h-6 w-6" />
            </div>
            <span className="text-xs font-bold tracking-widest uppercase text-gray-400">Research Tools</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-serif font-bold mb-4">
            Nature Journal Aggregator
          </h1>
          <p className="text-gray-300 max-w-2xl text-sm md:text-base leading-relaxed">
            A powerful tool to crawl, parse, and visualize research articles directly from Nature journals.
            Supports custom URLs, year filtering, and full-pagination aggregation using real-time data.
          </p>
        </div>
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-nature-red opacity-10 rounded-full blur-3xl"></div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 -mt-10 relative z-20 pb-20">
        
        <UrlInputForm 
          isLoading={status.state === 'crawling' || status.state === 'validating'} 
          onStart={handleStartCrawl} 
        />

        {/* Status / Progress Bar Area */}
        {status.state !== 'idle' && (
          <div className="mb-8 animate-fadeIn">
            <div className="flex justify-between text-sm font-medium text-gray-600 mb-2">
              <div className="flex items-center gap-2">
                 {status.state === 'crawling' && <Network className="animate-pulse w-4 h-4 text-nature-red" />}
                 <span>{status.message}</span>
              </div>
              <span>{status.progress}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
              <div 
                className={`h-2.5 rounded-full transition-all duration-500 ease-out ${status.state === 'error' ? 'bg-red-500' : 'bg-nature-red'}`}
                style={{ width: `${status.progress}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-xs text-gray-500 mt-2">
              <span>Articles found: {status.totalArticles}</span>
              {status.state === 'crawling' && (
                <span>Page {status.currentPage} / {status.totalPages || '?'}</span>
              )}
            </div>
          </div>
        )}

        {/* Error Message */}
        {status.state === 'error' && (
           <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-8 rounded-r-lg flex items-start gap-3">
             <AlertTriangle className="text-red-500 flex-shrink-0 mt-0.5" />
             <div>
               <p className="font-bold text-red-700">Aggregation Failed</p>
               <p className="text-sm text-red-600">{status.message}</p>
             </div>
           </div>
        )}

        {/* Results Area */}
        <Dashboard articles={articles} />
        
        {/* Empty State / Intro */}
        {status.state === 'idle' && articles.length === 0 && (
          <div className="text-center py-16 opacity-60">
            <div className="inline-block p-4 bg-gray-100 rounded-full mb-4">
              <BookOpen size={48} className="text-gray-400" />
            </div>
            <h3 className="text-xl font-serif font-bold text-gray-600 mb-2">Ready to Crawl Real Data</h3>
            <p className="text-gray-500 max-w-md mx-auto">
              Enter a valid Nature journal URL above (e.g. Nature Medicine) to start fetching live articles.
              <br/><span className="text-xs text-gray-400 mt-2 block">(Note: This uses a public proxy to bypass CORS. Speed depends on network conditions.)</span>
            </p>
          </div>
        )}
      </main>

      <footer className="bg-white border-t border-gray-200 py-8 text-center text-xs text-gray-400">
        <p>© {new Date().getFullYear()} Research Aggregator Tool. Not affiliated with Nature Portfolio.</p>
        <p className="mt-1">For educational and personal research management purposes only.</p>
      </footer>
    </div>
  );
};

export default App;
