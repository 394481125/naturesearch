import React, { useState } from 'react';
import { Article, VisibleFields } from '../types';
import { ExternalLink, ChevronDown, ChevronUp, Users, Calendar } from 'lucide-react';

interface Props {
  article: Article;
  viewMode: 'normal' | 'compact' | 'list';
  visibleFields: VisibleFields;
}

export const ArticleCard: React.FC<Props> = ({ article, viewMode, visibleFields }) => {
  const [expanded, setExpanded] = useState(false);
  const isList = viewMode === 'list';
  const isCompact = viewMode === 'compact';

  // Format date nicely
  const formattedDate = new Date(article.pubDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  // --- List View Implementation ---
  if (isList) {
    return (
      <div className="bg-white rounded border border-nature-border hover:border-nature-red/40 hover:shadow-sm transition-all duration-200 group overflow-hidden">
        <div className="flex items-center gap-3 p-2 pr-4">
           {/* OA Indicator */}
           {visibleFields.oaStatus && (
             <div className={`w-1 self-stretch rounded-full ${article.isOpenAccess ? 'bg-orange-400' : 'bg-nature-dark'} opacity-60 group-hover:opacity-100 my-1 ml-1`}></div>
           )}

           {/* Main Info */}
           <div className="flex-grow min-w-0 py-1">
             <div className="flex items-baseline gap-2 mb-0.5">
                {visibleFields.title && (
                  <h3 className="text-sm font-bold text-nature-dark truncate group-hover:text-nature-red">
                    <a href={article.url} target="_blank" rel="noopener noreferrer">{article.title}</a>
                  </h3>
                )}
                {visibleFields.oaStatus && article.isOpenAccess && <span className="text-[9px] px-1 rounded border border-orange-200 text-orange-600 bg-orange-50 font-medium hidden sm:inline-block flex-shrink-0">OA</span>}
             </div>
             
             <div className="flex items-center gap-2 text-xs text-gray-500">
               {visibleFields.journal && <span className="font-semibold text-gray-600 truncate max-w-[150px]">{article.journal}</span>}
               {visibleFields.journal && visibleFields.authors && <span className="text-gray-300">|</span>}
               {visibleFields.authors && <span className="truncate max-w-[300px]">{article.authors.join(', ')}</span>}
             </div>
           </div>

           {/* Meta & Actions (Right aligned) */}
           <div className="flex items-center gap-4 flex-shrink-0">
              {visibleFields.date && <span className="text-xs text-gray-400 font-mono hidden md:block">{formattedDate}</span>}
              
              <div className="flex items-center gap-1">
                 {visibleFields.abstract && (
                   <button 
                    onClick={() => setExpanded(!expanded)}
                    className={`p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-blue-600 transition-colors ${expanded ? 'bg-blue-50 text-blue-600' : ''}`}
                    title={expanded ? "Hide Abstract" : "Show Abstract"}
                  >
                    {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                 )}
                 {visibleFields.links && (
                  <a 
                    href={article.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-nature-red transition-colors"
                  >
                    <ExternalLink size={14} />
                  </a>
                 )}
              </div>
           </div>
        </div>

        {visibleFields.abstract && expanded && (
           <div className="bg-gray-50 px-4 py-3 border-t border-gray-100 ml-5 text-xs text-gray-700 animate-fadeIn">
              <div className="font-semibold text-gray-900 mb-1">Abstract</div>
              <div className="w-full whitespace-pre-line text-justify leading-relaxed">
                  {article.abstract}
              </div>
           </div>
        )}
      </div>
    );
  }

  // --- Grid / Compact View Implementation ---
  return (
    <div className={`bg-white rounded-lg border border-nature-border hover:shadow-md transition-shadow duration-200 overflow-hidden flex flex-col h-full group ${isCompact ? 'text-sm' : ''}`}>
      
      {/* Card Header (Meta) */}
      <div className={`${isCompact ? 'p-3' : 'p-5'} flex-grow`}>
        <div className="flex justify-between items-start mb-2 gap-2 h-6">
          {visibleFields.type && (
            <span className={`inline-flex items-center rounded-full font-medium bg-gray-100 text-gray-800 uppercase tracking-wide ${isCompact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-xs'}`}>
              {article.type}
            </span>
          )}
          {visibleFields.oaStatus && article.isOpenAccess && (
            <span className={`inline-flex items-center rounded-full font-medium bg-orange-100 text-orange-800 border border-orange-200 ${isCompact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-xs'}`}>
              OA
            </span>
          )}
        </div>

        {visibleFields.title && (
          <h3 className={`font-serif font-bold text-nature-dark leading-tight group-hover:text-nature-red transition-colors ${isCompact ? 'text-sm mb-1.5' : 'text-lg mb-3'}`}>
            <a href={article.url} target="_blank" rel="noopener noreferrer">
              {article.title}
            </a>
          </h3>
        )}

        {visibleFields.authors && (
          <div className={`flex items-start gap-2 text-gray-600 ${isCompact ? 'text-xs mb-2' : 'text-sm mb-4'}`}>
             <Users size={isCompact ? 12 : 16} className={`flex-shrink-0 text-gray-400 ${isCompact ? 'mt-0.5' : 'mt-1'}`} />
             <p className="line-clamp-2">{article.authors.join(', ')}</p>
          </div>
        )}
      </div>

      {/* Abstract Toggle */}
      {visibleFields.abstract && (
        <div className={`${isCompact ? 'px-3 pb-1' : 'px-5 pb-2'}`}>
          <button 
            onClick={() => setExpanded(!expanded)}
            className={`font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 focus:outline-none ${isCompact ? 'text-[10px]' : 'text-xs'}`}
          >
            {expanded ? (
              <><ChevronUp size={isCompact ? 12 : 14} /> Hide Summary</>
            ) : (
              <><ChevronDown size={isCompact ? 12 : 14} /> Show Summary</>
            )}
          </button>
        </div>
      )}

      {visibleFields.abstract && expanded && (
        <div className={`${isCompact ? 'px-3 py-2 text-xs' : 'px-5 py-3 text-sm'} bg-gray-50 border-t border-b border-gray-100 text-gray-700 leading-relaxed animate-fadeIn`}>
          <div className="w-full whitespace-pre-line text-justify">
             {article.abstract}
          </div>
        </div>
      )}

      {/* Card Footer */}
      <div className={`${isCompact ? 'px-3 py-2 mt-2' : 'px-5 py-4 mt-auto'} bg-gray-50 border-t border-gray-100 flex justify-between items-center h-12`}>
        <div className="flex flex-col">
            {visibleFields.journal && (
              <span className={`font-bold text-gray-500 uppercase tracking-wider ${isCompact ? 'text-[10px]' : 'text-xs'}`}>
                {article.journal}
              </span>
            )}
            {visibleFields.date && (
              <span className={`text-gray-500 flex items-center gap-1 ${isCompact ? 'text-[10px]' : 'text-xs'}`}>
                {formattedDate}
              </span>
            )}
        </div>
        
        {visibleFields.links && (
          <a 
            href={article.url} 
            target="_blank" 
            rel="noopener noreferrer"
            className={`flex items-center gap-1 font-semibold text-nature-dark hover:text-nature-red transition-colors ${isCompact ? 'text-xs' : 'text-sm'}`}
          >
            Read <ExternalLink size={isCompact ? 12 : 14} />
          </a>
        )}
      </div>
    </div>
  );
};
