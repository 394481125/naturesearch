import { Article, SearchConfig, CrawlStatus } from '../types';

/**
 * List of CORS Proxy Providers
 * Rotates through these to bypass CORS and rate limits.
 * Priority: CodeTabs (Robust) -> AllOrigins (Standard) -> CorsProxy (Backup)
 */
const PROXY_PROVIDERS = [
  (targetUrl: string) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(targetUrl)}`,
  (targetUrl: string) => `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`,
  (targetUrl: string) => `https://corsproxy.io/?${encodeURIComponent(targetUrl)}`
];

/**
 * Enhanced Fetch with Retry, Proxy Rotation, and Backoff
 */
const fetchPageHtml = async (targetUrl: string): Promise<string> => {
  let lastError: any;

  // Max retries per URL
  const MAX_RETRIES = 3;

  // Append a random timestamp to the Target URL to prevent Proxy Caching (Vital for Pagination)
  // We use a specific param name that likely won't conflict with Nature's backend
  const cacheBuster = `&_cb=${Date.now()}-${Math.random().toString(36).substring(7)}`;
  const urlWithCacheBuster = targetUrl + cacheBuster;

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    // Try each proxy provider in order
    for (const getProxyUrl of PROXY_PROVIDERS) {
      try {
        // Use the cache-busted URL
        const proxyUrl = getProxyUrl(urlWithCacheBuster);
        
        // Add a small jitter delay to avoid synchronized requests
        if (attempt > 0) {
            await new Promise(r => setTimeout(r, Math.random() * 500));
        }

        const response = await fetch(proxyUrl);
        
        if (!response.ok) {
          throw new Error(`HTTP Error ${response.status}`);
        }
        
        const text = await response.text();
        
        // Basic validation: ensure we got actual HTML content
        if (!text || text.length < 500) {
           throw new Error('Response too short or invalid');
        }
        return text;

      } catch (error) {
        lastError = error;
        // Continue to next proxy in the list
      }
    }

    // If all proxies failed this attempt, wait before next attempt
    if (attempt < MAX_RETRIES - 1) {
      // Exponential backoff: 2s, 4s...
      const delay = 2000 * Math.pow(2, attempt);
      console.warn(`Attempt ${attempt + 1} failed for ${targetUrl}. Retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  console.error('All fetch attempts failed for URL:', targetUrl);
  throw lastError || new Error('Network request failed after multiple retries.');
};

/**
 * URL Construction Logic
 */
export const constructSearchUrl = (config: SearchConfig, page: number = 1): string => {
  try {
    const url = new URL(config.baseUrl);
    
    url.searchParams.set('year', config.year);
    url.searchParams.set('type', 'article');
    url.searchParams.set('page', page.toString());
    
    // Ensure we are sorting by Date to get consistent pagination
    if (!url.searchParams.has('sort')) {
      url.searchParams.set('sort', 'PubDate');
    }

    return url.toString();
  } catch (e) {
    console.error("Invalid URL construction", e);
    return '';
  }
};

/**
 * Core Parsing Logic
 */
export const parseArticlesFromHtml = (htmlContent: string, baseUrl: string): { articles: Article[], totalPages: number } => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlContent, 'text/html');
  const articles: Article[] = [];
  const seenUrlsInPage = new Set<string>(); // Prevent duplicates within the same page (e.g. sidebar vs main)

  // 1. Parse Pagination
  let totalPages = 1;
  
  // Strategy A: data-page attributes
  const paginationItems = doc.querySelectorAll('.c-pagination__item[data-page]');
  if (paginationItems.length > 0) {
    let maxPage = 1;
    paginationItems.forEach(item => {
      const val = item.getAttribute('data-page');
      const numVal = parseInt(val || '0', 10);
      if (!isNaN(numVal) && numVal > maxPage) {
        maxPage = numVal;
      }
    });
    totalPages = maxPage;
  } else {
    // Strategy B: Link analysis
    const lastPageLink = doc.querySelector('.c-pagination__link--last, a[href*="page="]:last-of-type');
    if (lastPageLink) {
        const match = lastPageLink.getAttribute('href')?.match(/page=(\d+)/);
        if (match && match[1]) totalPages = parseInt(match[1], 10);
    }
  }

  // 2. Parse Articles
  // Fixed Selector: Avoid overlap. Use 'article' tag primarily. 
  // Nature uses <article class="c-card ..."> for main items.
  // We exclude elements that might be inside headers or footers to avoid junk.
  const articleNodes = doc.querySelectorAll('main article.c-card, li.app-article-list-row');

  articleNodes.forEach((node) => {
    // Title
    const titleEl = node.querySelector('.c-card__title a, h3[itemprop="name headline"] a, a.c-card__link');
    const title = titleEl?.textContent?.trim() || '';
    
    // Link normalization
    let rawLink = titleEl?.getAttribute('href') || '';
    let link = rawLink;
    if (rawLink) {
       // Remove query params from the article link to ensure ID uniqueness
       // (e.g. avoid duplicate IDs due to tracking params)
       rawLink = rawLink.split('?')[0];
       
       if (!rawLink.startsWith('http')) {
        try {
            const urlObj = new URL(baseUrl);
            link = `${urlObj.origin}${rawLink.startsWith('/') ? '' : '/'}${rawLink}`;
        } catch {
            link = `https://www.nature.com${rawLink.startsWith('/') ? '' : '/'}${rawLink}`;
        }
       }
    }

    // STRICT DEDUPLICATION:
    // If we have seen this URL before on this page, skip it.
    // This handles cases where "Featured" articles appear at the top AND in the list,
    // or if the selector accidentally grabs nested elements.
    if (!link || seenUrlsInPage.has(link)) {
        return;
    }
    seenUrlsInPage.add(link);

    // Authors
    const authors: string[] = [];
    const authorEls = node.querySelectorAll('[data-test="author-list"] [itemprop="name"], .c-author-list__item, .c-listing__author-list li');
    authorEls.forEach(el => {
      const name = el.textContent?.trim();
      if (name) authors.push(name);
    });

    // Abstract
    // Improvement: Select the most specific summary container and clean text carefully
    const abstractEl = node.querySelector('[data-test="article-description"] p, [data-test="article-description"], .c-card__summary');
    let abstract = 'No summary available.';
    
    if (abstractEl) {
        // use innerText to respect breaks if possible, fall back to textContent
        let rawText = (abstractEl as HTMLElement).innerText || abstractEl.textContent || '';
        // Clean up excessive newlines and spaces which might make it look truncated in CSS
        rawText = rawText.replace(/\s+/g, ' ').trim();
        if (rawText.length > 5) {
            abstract = rawText;
        }
    }

    // Date
    const dateEl = node.querySelector('time');
    const pubDate = dateEl?.getAttribute('datetime') || dateEl?.textContent?.trim() || 'Unknown Date';

    // Type & OA
    const typeEl = node.querySelector('.c-meta__type, span[data-test="article-type"]');
    const type = typeEl?.textContent?.trim() || 'Article';
    
    const oaEl = node.querySelector('.c-meta__badge, .c-article-item__open-access');
    const isOpenAccess = !!oaEl || (node.textContent?.toLowerCase().includes('open access') ?? false);

    // Journal Name Guesser - Enhanced
    let journal = 'Nature Journal';
    if (baseUrl.includes('/natmachintell/')) journal = 'Nat. Mach. Intell.';
    else if (baseUrl.includes('/natcomputsci/')) journal = 'Nat. Comput. Sci.';
    else if (baseUrl.includes('/natneuro/')) journal = 'Nature Neuroscience';
    else if (baseUrl.includes('/nmeth/')) journal = 'Nature Methods';
    else if (baseUrl.includes('/nm/')) journal = 'Nature Medicine';
    else if (baseUrl.includes('/nature/')) journal = 'Nature';
    else if (baseUrl.includes('/nbt/')) journal = 'Nature Biotechnology';
    else if (baseUrl.includes('/natbiomedeng/')) journal = 'Nat. Biomed. Eng.';

    if (title && link) {
      articles.push({
        id: link,
        title,
        authors: authors.length > 0 ? authors : ['Unknown Authors'],
        pubDate,
        type,
        isOpenAccess,
        abstract,
        url: link,
        journal
      });
    }
  });

  return { articles, totalPages };
};

/**
 * Main Crawler Function
 */
export const crawlArticles = async (
  config: SearchConfig, 
  onProgress: (status: CrawlStatus) => void
): Promise<Article[]> => {
  
  // Use a Map to store unique articles by ID (URL)
  const uniqueArticles = new Map<string, Article>();

  onProgress({
    state: 'validating',
    message: 'Initializing proxy connection...',
    progress: 5,
    totalArticles: 0,
    totalPages: 0,
    currentPage: 0
  });

  try {
    // 1. Fetch Page 1
    const page1Url = constructSearchUrl(config, 1);
    onProgress({
      state: 'crawling',
      message: 'Fetching page 1 & analyzing pagination...',
      progress: 10,
      totalArticles: 0,
      totalPages: 0,
      currentPage: 1
    });

    const page1Html = await fetchPageHtml(page1Url);
    const { articles: page1Articles, totalPages } = parseArticlesFromHtml(page1Html, config.baseUrl);
    
    // Add page 1 articles to map
    page1Articles.forEach(a => uniqueArticles.set(a.id, a));
    
    if (totalPages === 0 || page1Articles.length === 0) {
       onProgress({
        state: 'completed',
        message: 'No articles found matching criteria.',
        progress: 100,
        totalArticles: 0,
        totalPages: 0,
        currentPage: 0
      });
      return [];
    }

    // 2. Fetch Remaining Pages
    if (totalPages > 1) {
      const pagesToFetch = Array.from({ length: totalPages - 1 }, (_, i) => i + 2);
      
      // Batch Config
      const BATCH_SIZE = 2; // Low concurrency to satisfy rate limits
      const DELAY_BETWEEN_BATCHES = 2000; // 2s delay
      
      for (let i = 0; i < pagesToFetch.length; i += BATCH_SIZE) {
        const batch = pagesToFetch.slice(i, i + BATCH_SIZE);
        
        const currentProgress = 10 + Math.floor((i / pagesToFetch.length) * 85);
        onProgress({
          state: 'crawling',
          message: `Fetching pages ${batch[0]} - ${batch[batch.length - 1]} of ${totalPages}...`,
          progress: currentProgress,
          totalArticles: uniqueArticles.size,
          totalPages: totalPages,
          currentPage: batch[batch.length - 1]
        });

        const batchPromises = batch.map(async (pageNum) => {
          try {
            const url = constructSearchUrl(config, pageNum);
            const html = await fetchPageHtml(url);
            const res = parseArticlesFromHtml(html, config.baseUrl);
            return res.articles;
          } catch (err) {
            console.warn(`Failed to fetch page ${pageNum}. Skipping.`);
            return []; // Graceful degradation
          }
        });

        const batchResults = await Promise.all(batchPromises);
        
        batchResults.forEach(newArticles => {
          newArticles.forEach(a => {
            // Global Deduplication:
            // Only add if we haven't seen this URL yet.
            if (!uniqueArticles.has(a.id)) {
                uniqueArticles.set(a.id, a);
            }
          });
        });

        if (i + BATCH_SIZE < pagesToFetch.length) {
            await new Promise(r => setTimeout(r, DELAY_BETWEEN_BATCHES));
        }
      }
    }

    const finalArticles = Array.from(uniqueArticles.values());

    onProgress({
      state: 'completed',
      message: `Aggregation Complete: ${finalArticles.length} unique articles found across ${totalPages} pages.`,
      progress: 100,
      totalArticles: finalArticles.length,
      totalPages: totalPages,
      currentPage: totalPages
    });

    return finalArticles;

  } catch (error: any) {
    console.error("Critical Crawl Error", error);
    onProgress({
      state: 'error',
      message: `Error: ${error.message}. Please try again later.`,
      progress: 0,
      totalArticles: 0,
      totalPages: 0,
      currentPage: 0
    });
    throw error;
  }
};