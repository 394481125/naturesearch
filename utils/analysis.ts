import { Article } from '../types';

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 
  'from', 'up', 'about', 'into', 'over', 'after', 'is', 'are', 'was', 'were', 'be', 'been', 
  'being', 'have', 'has', 'had', 'do', 'does', 'did', 'can', 'could', 'will', 'would', 
  'should', 'may', 'might', 'must', 'that', 'this', 'these', 'those', 'it', 'its', 'they', 
  'their', 'them', 'we', 'our', 'us', 'which', 'who', 'whom', 'whose', 'what', 'where', 
  'when', 'why', 'how', 'study', 'results', 'data', 'using', 'used', 'based', 'analysis', 
  'approach', 'method', 'methods', 'model', 'models', 'new', 'novel', 'via', 'through', 
  'during', 'between', 'among', 'also', 'however', 'although', 'within', 'fig', 'figure',
  'shown', 'show', 'shows', 'article', 'research', 'nature', 'journal', 'doi', 'https',
  'www', 'com', 'org', 'significance', 'significant', 'different', 'observed', 'found'
]);

export interface KeywordData {
  text: string;
  value: number;
}

export interface MonthlyTrend {
  name: string;
  count: number;
}

export const extractKeywords = (articles: Article[]): KeywordData[] => {
  const wordCounts: Record<string, number> = {};

  articles.forEach(article => {
    // Combine title and abstract for analysis
    const text = `${article.title} ${article.abstract}`.toLowerCase();
    
    // Remove punctuation and split
    const words = text.replace(/[^\w\s-]/g, '').split(/\s+/);

    words.forEach(word => {
      // Clean word
      const cleanWord = word.trim();
      
      // Filter constraints: length > 3, not a number, not in stop words
      if (
        cleanWord.length > 3 && 
        !/^\d+$/.test(cleanWord) && 
        !STOP_WORDS.has(cleanWord)
      ) {
        wordCounts[cleanWord] = (wordCounts[cleanWord] || 0) + 1;
      }
    });
  });

  // Convert to array and sort
  return Object.entries(wordCounts)
    .map(([text, value]) => ({ text, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 50); // Top 50 keywords
};

export const getMonthlyTrends = (articles: Article[]): MonthlyTrend[] => {
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];
  
  const counts = new Array(12).fill(0);

  articles.forEach(article => {
    const dateStr = article.pubDate;
    if (!dateStr) return;

    const date = new Date(dateStr);
    if (!isNaN(date.getTime())) {
      counts[date.getMonth()]++;
    }
  });

  return months.map((name, index) => ({
    name,
    count: counts[index]
  }));
};

// --- Advanced Analytics: Author Network ---

export interface AuthorNode {
  id: string;
  name: string;
  count: number;
}

export interface AuthorLink {
  source: string;
  target: string;
  value: number;
}

export const getAuthorNetworkData = (articles: Article[]): { nodes: AuthorNode[], links: AuthorLink[] } => {
  const authorCounts: Record<string, number> = {};
  const pairCounts: Record<string, number> = {};

  articles.forEach(article => {
    // Filter generic names and clean up
    const validAuthors = article.authors.filter(a => {
      const name = a.toLowerCase();
      return name.length > 1 && !name.includes('unknown') && !name.includes('consortium') && !name.includes('group');
    });
    
    // Count individual appearances
    validAuthors.forEach(a => {
      authorCounts[a] = (authorCounts[a] || 0) + 1;
    });

    // Count collaboration pairs (undirected)
    // We sort names to ensure "A & B" is same key as "B & A"
    for (let i = 0; i < validAuthors.length; i++) {
      for (let j = i + 1; j < validAuthors.length; j++) {
        const p = [validAuthors[i], validAuthors[j]].sort();
        const key = p.join('|||');
        pairCounts[key] = (pairCounts[key] || 0) + 1;
      }
    }
  });

  // Get Top 15 Authors to keep graph readable
  const sortedAuthors = Object.entries(authorCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15);
  
  const topAuthorSet = new Set(sortedAuthors.map(x => x[0]));
  
  const nodes: AuthorNode[] = sortedAuthors.map(([name, count]) => ({
    id: name,
    name,
    count
  }));

  // Create links only between top authors
  const links: AuthorLink[] = [];
  Object.entries(pairCounts).forEach(([key, value]) => {
    const [source, target] = key.split('|||');
    if (topAuthorSet.has(source) && topAuthorSet.has(target)) {
      links.push({ source, target, value });
    }
  });

  return { nodes, links };
};

// --- Advanced Analytics: Keyword Correlation ---

export interface CorrelationCell {
  x: string;
  y: string;
  value: number;
}

export const getKeywordCorrelations = (articles: Article[], topKeywords: string[]): CorrelationCell[] => {
   // Helper to extract clean words from a specific text
   const getArticleWords = (text: string) => {
     const words = new Set<string>();
     const raw = text.toLowerCase().replace(/[^\w\s-]/g, '').split(/\s+/);
     raw.forEach(w => {
       const clean = w.trim();
       if (clean.length > 3 && !/^\d+$/.test(clean) && !STOP_WORDS.has(clean)) {
         words.add(clean);
       }
     });
     return words;
   };

   // Initialize matrix
   const matrix: Record<string, Record<string, number>> = {};
   topKeywords.forEach(k => {
     matrix[k] = {};
     topKeywords.forEach(k2 => matrix[k][k2] = 0);
   });

   // Populate matrix
   articles.forEach(a => {
     const words = getArticleWords(`${a.title} ${a.abstract}`);
     const present = topKeywords.filter(k => words.has(k));
     
     for(let i=0; i<present.length; i++) {
       for(let j=i+1; j<present.length; j++) {
         const k1 = present[i];
         const k2 = present[j];
         matrix[k1][k2]++;
         matrix[k2][k1]++;
       }
     }
   });

   // Flatten for rendering
   const cells: CorrelationCell[] = [];
   topKeywords.forEach(x => {
     topKeywords.forEach(y => {
       cells.push({ x, y, value: matrix[x][y] });
     });
   });

   return cells;
};