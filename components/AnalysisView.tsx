import React, { useMemo, useState } from 'react';
import { Article } from '../types';
import { 
  extractKeywords, 
  getMonthlyTrends, 
  getAuthorNetworkData, 
  getKeywordCorrelations 
} from '../utils/analysis';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Tag, Users, Activity } from 'lucide-react';

interface Props {
  articles: Article[];
}

export const AnalysisView: React.FC<Props> = ({ articles }) => {
  const keywords = useMemo(() => extractKeywords(articles), [articles]);
  const trends = useMemo(() => getMonthlyTrends(articles), [articles]);
  const authorData = useMemo(() => getAuthorNetworkData(articles), [articles]);
  
  const topKeywordsList = useMemo(() => keywords.slice(0, 10).map(k => k.text), [keywords]);
  const correlationMatrix = useMemo(() => getKeywordCorrelations(articles, topKeywordsList), [articles, topKeywordsList]);
  
  const topKeywords = keywords.slice(0, 10);

  // Normalize font size for word cloud
  const maxFreq = keywords[0]?.value || 1;
  const minFreq = keywords[keywords.length - 1]?.value || 1;

  const getFontSize = (value: number) => {
    const minSize = 0.8;
    const maxSize = 2.0;
    return minSize + ((value - minFreq) / (maxFreq - minFreq)) * (maxSize - minSize);
  };

  // --- Helpers for Author Network SVG ---
  const networkRadius = 140;
  const centerX = 200;
  const centerY = 180;
  
  const getCoords = (index: number, total: number) => {
    const angle = (index / total) * 2 * Math.PI - Math.PI / 2;
    return {
      x: centerX + networkRadius * Math.cos(angle),
      y: centerY + networkRadius * Math.sin(angle)
    };
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      
      {/* Row 1: Word Cloud & Keywords Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Word Cloud */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-nature-border p-6 shadow-sm">
          <h3 className="text-lg font-serif font-bold text-nature-dark mb-4 flex items-center gap-2">
            <Tag className="w-4 h-4 text-nature-red" />
            Hot Topics Cloud
          </h3>
          <div className="flex flex-wrap gap-x-4 gap-y-2 justify-center items-center p-4 min-h-[250px] bg-gray-50 rounded-lg border border-dashed border-gray-200">
            {keywords.map((kw, idx) => (
              <span 
                key={kw.text}
                className="inline-block transition-all hover:text-nature-red cursor-default font-medium"
                style={{ 
                  fontSize: `${getFontSize(kw.value)}rem`,
                  opacity: 0.6 + (kw.value / maxFreq) * 0.4,
                  color: idx < 5 ? '#E30613' : '#333'
                }}
                title={`${kw.value} occurrences`}
              >
                {kw.text}
              </span>
            ))}
          </div>
        </div>

        {/* Top Keywords Chart */}
        <div className="bg-white rounded-xl border border-nature-border p-6 shadow-sm">
          <h3 className="text-lg font-serif font-bold text-nature-dark mb-4">Top Keywords</h3>
          <div className="h-[250px] w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={topKeywords} margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                <XAxis type="number" hide />
                <YAxis dataKey="text" type="category" width={80} tick={{fontSize: 11}} />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  cursor={{fill: '#f3f4f6'}}
                />
                <Bar dataKey="value" fill="#E30613" radius={[0, 4, 4, 0]} barSize={15} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Author Network & Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Author Network Graph */}
        <div className="bg-white rounded-xl border border-nature-border p-6 shadow-sm overflow-hidden">
          <h3 className="text-lg font-serif font-bold text-nature-dark mb-4 flex items-center gap-2">
            <Users className="w-4 h-4 text-nature-red" />
            Core Author Network (Top 15)
          </h3>
          <div className="flex justify-center items-center bg-gray-50 rounded-lg border border-gray-100 min-h-[350px] relative">
            {authorData.nodes.length < 2 ? (
               <p className="text-gray-400 text-sm">Not enough data for network analysis</p>
            ) : (
              <svg width="400" height="360" viewBox="0 0 400 360" className="max-w-full">
                {/* Links */}
                {authorData.links.map((link, i) => {
                   const sourceIdx = authorData.nodes.findIndex(n => n.id === link.source);
                   const targetIdx = authorData.nodes.findIndex(n => n.id === link.target);
                   if (sourceIdx === -1 || targetIdx === -1) return null;
                   
                   const s = getCoords(sourceIdx, authorData.nodes.length);
                   const t = getCoords(targetIdx, authorData.nodes.length);
                   
                   return (
                     <line 
                       key={i} 
                       x1={s.x} y1={s.y} 
                       x2={t.x} y2={t.y} 
                       stroke="#E30613" 
                       strokeWidth={Math.min(link.value, 4)} 
                       opacity={0.3} 
                     />
                   );
                })}

                {/* Nodes */}
                {authorData.nodes.map((node, i) => {
                  const { x, y } = getCoords(i, authorData.nodes.length);
                  // Dynamic radius based on count, min 5 max 15
                  const r = Math.min(15, Math.max(5, node.count * 1.5));
                  
                  return (
                    <g key={node.id} className="group cursor-pointer">
                      <circle cx={x} cy={y} r={r} fill="white" stroke="#222" strokeWidth={2} className="group-hover:fill-nature-red group-hover:stroke-nature-red transition-colors" />
                      <title>{node.name}: {node.count} articles</title>
                      {/* Label with background for readability */}
                      <text 
                        x={x} 
                        y={y < centerY ? y - r - 8 : y + r + 12} 
                        textAnchor="middle" 
                        className="text-[10px] fill-gray-600 font-sans pointer-events-none font-medium"
                      >
                         {node.name.split(' ').pop()} {/* Last Name Only */}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
            <div className="absolute bottom-2 right-2 text-[10px] text-gray-400 bg-white/80 px-2 py-1 rounded">
               *Node size = Article Count, Lines = Collaboration
            </div>
          </div>
        </div>

        {/* Publication Trend */}
        <div className="bg-white rounded-xl border border-nature-border p-6 shadow-sm">
          <h3 className="text-lg font-serif font-bold text-nature-dark mb-4">Publication Volume (Monthly)</h3>
          <div className="h-[350px] w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Line type="monotone" dataKey="count" stroke="#E30613" strokeWidth={3} dot={{ r: 4, fill: '#E30613' }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Keyword Correlation Heatmap */}
      <div className="bg-white rounded-xl border border-nature-border p-6 shadow-sm overflow-x-auto">
        <h3 className="text-lg font-serif font-bold text-nature-dark mb-6 flex items-center gap-2">
          <Activity className="w-4 h-4 text-nature-red" />
          Keyword Correlation Heatmap
        </h3>
        
        {topKeywordsList.length < 3 ? (
             <p className="text-gray-400 text-sm p-4 text-center">Not enough data for correlation analysis</p>
        ) : (
          <div className="min-w-[600px] flex flex-col items-center">
            {/* Heatmap Grid */}
            <div 
               className="grid gap-1"
               style={{ 
                 gridTemplateColumns: `auto repeat(${topKeywordsList.length}, minmax(40px, 1fr))` 
               }}
            >
              {/* Header Row */}
              <div className="h-20 w-24"></div> {/* Corner Spacer */}
              {topKeywordsList.map((k, i) => (
                <div key={`head-${i}`} className="h-20 flex items-end justify-center pb-2">
                   <span className="text-[10px] font-medium text-gray-500 rotate-[-45deg] whitespace-nowrap origin-bottom-left translate-x-4">
                     {k.length > 12 ? k.substring(0,10)+'...' : k}
                   </span>
                </div>
              ))}

              {/* Data Rows */}
              {topKeywordsList.map((yKey, yIndex) => (
                <React.Fragment key={`row-${yIndex}`}>
                  {/* Row Label */}
                  <div className="h-10 flex items-center justify-end pr-3">
                     <span className="text-[11px] font-medium text-gray-600 truncate max-w-[100px]" title={yKey}>
                       {yKey}
                     </span>
                  </div>
                  
                  {/* Cells */}
                  {topKeywordsList.map((xKey, xIndex) => {
                     // Find correlation value
                     // Optimization: In a real app, use a lookup map, but find is okay for 10x10.
                     const cell = correlationMatrix.find(c => c.x === xKey && c.y === yKey);
                     const val = cell ? cell.value : 0;
                     const isDiagonal = xIndex === yIndex;
                     
                     // Max value for normalization (simple approach: find global max, or row max)
                     // For visual simplicity, let's assume max reasonable co-occurrence is ~20% of articles for scaling color
                     const maxRef = Math.max(1, articles.length * 0.2); 
                     const intensity = Math.min(1, val / maxRef); 
                     
                     return (
                       <div 
                         key={`${yIndex}-${xIndex}`}
                         className={`h-10 w-full rounded-sm flex items-center justify-center text-[10px] transition-all hover:ring-2 hover:ring-blue-400 relative group cursor-default
                           ${isDiagonal ? 'bg-gray-100' : ''}`}
                         style={{
                           backgroundColor: isDiagonal ? '#f3f4f6' : `rgba(227, 6, 19, ${intensity * 0.9 + 0.05})`, // Nature Red base
                           color: intensity > 0.5 ? 'white' : 'black'
                         }}
                       >
                         {!isDiagonal && val > 0 && val}
                         
                         {/* Tooltip */}
                         {!isDiagonal && val > 0 && (
                            <div className="absolute bottom-full mb-1 hidden group-hover:block bg-black text-white text-xs px-2 py-1 rounded whitespace-nowrap z-10">
                              "{yKey}" & "{xKey}": {val}
                            </div>
                         )}
                       </div>
                     );
                  })}
                </React.Fragment>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs text-gray-500">
               <span className="w-4 h-4 bg-[#E30613]/10 rounded"></span> Low
               <span className="w-16 h-1 bg-gradient-to-r from-[#E30613]/10 to-[#E30613] mx-1 rounded"></span>
               <span className="w-4 h-4 bg-[#E30613] rounded"></span> High Correlation
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
