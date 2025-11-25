import React, { useState, useMemo } from 'react';
import { Article, VisibleFields } from '../types';
import { ArticleCard } from './ArticleCard';
import { AnalysisView } from './AnalysisView';
import { Search, Filter, Download, LayoutGrid, Rows, List, Settings2, Check, BarChart3, FileText } from 'lucide-react';

interface Props {
  articles: Article[];
}

export const Dashboard: React.FC<Props> = ({ articles }) => {
  const [activeTab, setActiveTab] = useState<'articles' | 'analytics'>('articles');
  
  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [onlyOpenAccess, setOnlyOpenAccess] = useState(false);
  
  // View State
  const [viewMode, setViewMode] = useState<'normal' | 'compact' | 'list'>('normal');
  const [showSettings, setShowSettings] = useState(false);
  const [visibleFields, setVisibleFields] = useState<VisibleFields>({
    title: true,
    authors: true,
    abstract: true,
    date: true,
    journal: true,
    type: true,
    oaStatus: true,
    links: true
  });

  const toggleField = (field: keyof VisibleFields) => {
    setVisibleFields(prev => ({ ...prev, [field]: !prev[field] }));
  };

  // Derive unique article types for filter dropdown
  const articleTypes = useMemo(() => {
    const types = new Set(articles.map(a => a.type));
    return ['All', ...Array.from(types)];
  }, [articles]);

  // Filtering Logic
  const filteredArticles = useMemo(() => {
    const lowerTerm = searchTerm.toLowerCase();
    return articles.filter(article => {
      // Logic: Search in Title OR Authors OR Abstract
      const matchesSearch = 
        article.title.toLowerCase().includes(lowerTerm) ||
        article.authors.some(a => a.toLowerCase().includes(lowerTerm)) ||
        article.abstract.toLowerCase().includes(lowerTerm);
      
      const matchesType = filterType === 'All' || article.type === filterType;
      const matchesOA = !onlyOpenAccess || article.isOpenAccess;

      return matchesSearch && matchesType && matchesOA;
    });
  }, [articles, searchTerm, filterType, onlyOpenAccess]);

  const handleExport = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
        + "Title,Authors,Journal,Date,Type,URL\n"
        + filteredArticles.map(e => `"${e.title.replace(/"/g, '""')}","${e.authors.join('; ')}","${e.journal}","${e.pubDate}","${e.type}","${e.url}"`).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "nature_articles_export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (articles.length === 0) return null;

  return (
    <div className="mt-8 space-y-6">
      
      {/* Main Navigation Tabs */}
      <div className="flex items-center gap-6 border-b border-gray-200 mb-6">
        <button
          onClick={() => setActiveTab('articles')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 transition-all ${
            activeTab === 'articles' 
              ? 'text-nature-red border-b-2 border-nature-red' 
              : 'text-gray-500 hover:text-nature-dark'
          }`}
        >
          <FileText size={18} />
          Article List
          <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs">{filteredArticles.length}</span>
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 transition-all ${
            activeTab === 'analytics' 
              ? 'text-nature-red border-b-2 border-nature-red' 
              : 'text-gray-500 hover:text-nature-dark'
          }`}
        >
          <BarChart3 size={18} />
          Trends & Analysis
        </button>
      </div>

      {activeTab === 'articles' ? (
        <>
          {/* Controls Bar */}
          <div className="sticky top-4 z-20 bg-white/95 backdrop-blur-md border border-nature-border shadow-lg rounded-xl p-3 md:p-4 flex flex-col xl:flex-row gap-4 justify-between items-center transition-all">
            
            {/* Search */}
            <div className="relative w-full xl:w-80 group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-gray-400 group-focus-within:text-nature-red transition-colors" />
              </div>
              <input
                type="text"
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-nature-red focus:border-nature-red sm:text-sm transition-shadow"
                placeholder="Search articles..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* Filters & Actions */}
            <div className="flex flex-wrap items-center justify-end gap-3 w-full xl:w-auto">
              
              <div className="flex items-center gap-2">
                <Filter size={16} className="text-gray-500" />
                <select
                  className="block pl-2 pr-8 py-1.5 text-sm border border-gray-300 focus:outline-none focus:ring-nature-red focus:border-nature-red rounded-md bg-white max-w-[120px]"
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                >
                  {articleTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              <div className="h-6 w-px bg-gray-300 mx-1 hidden md:block"></div>

              {/* View Mode Toggles */}
              <div className="flex bg-gray-100 rounded-lg p-1 border border-gray-200">
                 <button 
                    onClick={() => setViewMode('normal')}
                    title="Grid View"
                    className={`p-1.5 rounded-md transition-all ${viewMode === 'normal' ? 'bg-white text-nature-dark shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                 >
                    <LayoutGrid size={16} />
                 </button>
                 <button 
                    onClick={() => setViewMode('compact')}
                    title="Compact Grid"
                    className={`p-1.5 rounded-md transition-all ${viewMode === 'compact' ? 'bg-white text-nature-dark shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                 >
                    <Rows size={16} />
                 </button>
                 <button 
                    onClick={() => setViewMode('list')}
                    title="List View"
                    className={`p-1.5 rounded-md transition-all ${viewMode === 'list' ? 'bg-white text-nature-dark shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                 >
                    <List size={16} />
                 </button>
              </div>

              {/* Settings Toggle */}
              <div className="relative">
                <button
                  onClick={() => setShowSettings(!showSettings)}
                  className={`flex items-center gap-2 px-3 py-1.5 border rounded-md text-sm font-medium transition-colors ${showSettings ? 'bg-gray-100 border-gray-400 text-nature-dark' : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50'}`}
                >
                  <Settings2 size={14} />
                  Customize
                </button>

                {/* Settings Dropdown Popover */}
                {showSettings && (
                  <div className="absolute right-0 top-full mt-2 w-56 bg-white border border-gray-200 rounded-xl shadow-xl p-4 z-50 animate-fadeIn">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Visible Fields</h4>
                    <div className="space-y-2">
                      {Object.keys(visibleFields).map((key) => {
                        const fieldKey = key as keyof VisibleFields;
                        return (
                          <label key={key} className="flex items-center gap-3 cursor-pointer group">
                             <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${visibleFields[fieldKey] ? 'bg-nature-red border-nature-red' : 'border-gray-300 bg-white'}`}>
                                {visibleFields[fieldKey] && <Check size={10} className="text-white" />}
                             </div>
                             <input 
                               type="checkbox" 
                               checked={visibleFields[fieldKey]}
                               onChange={() => toggleField(fieldKey)}
                               className="hidden"
                             />
                             <span className="text-sm text-gray-700 capitalize group-hover:text-nature-dark">
                               {key.replace(/([A-Z])/g, ' $1').trim()}
                             </span>
                          </label>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="h-6 w-px bg-gray-300 mx-1 hidden md:block"></div>

              <button 
                onClick={handleExport}
                className="flex items-center gap-2 px-4 py-1.5 bg-nature-dark hover:bg-black text-white rounded-md text-sm font-medium transition-colors ml-auto md:ml-0 shadow-sm"
              >
                <Download size={14} /> Export
              </button>
            </div>
          </div>

          {/* Grid */}
          <div className={`grid grid-cols-1 ${
              viewMode === 'list' 
              ? 'gap-2' 
              : viewMode === 'compact' 
                ? 'md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4' 
                : 'md:grid-cols-2 lg:grid-cols-3 gap-6'
              } pb-20`}>
            {filteredArticles.map((article) => (
              <ArticleCard 
                key={article.id} 
                article={article} 
                viewMode={viewMode}
                visibleFields={visibleFields}
              />
            ))}
          </div>

          {filteredArticles.length === 0 && (
            <div className="text-center py-20 bg-white border border-dashed border-gray-300 rounded-xl">
              <p className="text-gray-500">No articles match your filters.</p>
              <button 
                onClick={() => {setSearchTerm(''); setFilterType('All'); setOnlyOpenAccess(false);}}
                className="mt-2 text-nature-red font-medium hover:underline"
              >
                Clear filters
              </button>
            </div>
          )}
        </>
      ) : (
        <AnalysisView articles={filteredArticles} />
      )}
    </div>
  );
};
