import React, { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Newspaper, RefreshCw, ExternalLink, ArrowLeft, Tag, Clock } from 'lucide-react'
import { clsx } from 'clsx'

interface NewsItem {
    id: string
    title: string
    summary: string
    url: string
    source: string
    publishedAt: string
    tags: string[]
    sentiment: 'positive' | 'neutral' | 'negative'
}

interface MarketNewsFeedProps {
    onNavigate: (view: string) => void
}

// Static seed articles that represent a realistic Stellar ecosystem news feed.
// In a production setup these would be fetched from the backend which could
// aggregate from CoinDesk, StellarBeat, or similar RSS/API sources.
const SEED_ARTICLES: Omit<NewsItem, 'id'>[] = [
    {
        title: 'Stellar Development Foundation Announces $100M Ecosystem Fund',
        summary:
            'The SDF is expanding its grants programme with a dedicated $100M fund aimed at accelerating DeFi, payments, and infrastructure projects building on Stellar in 2025 and beyond.',
        url: 'https://stellar.org',
        source: 'Stellar.org',
        publishedAt: new Date(Date.now() - 1 * 3_600_000).toISOString(),
        tags: ['Stellar', 'Grants', 'DeFi'],
        sentiment: 'positive',
    },
    {
        title: 'XLM Surges 12% Following Major CEX Listing Announcement',
        summary:
            'Stellar Lumens gained 12% in 24 hours after a top-five centralised exchange announced native XLM support, boosting daily trading volumes to a six-month high.',
        url: 'https://coindesk.com',
        source: 'CoinDesk',
        publishedAt: new Date(Date.now() - 3 * 3_600_000).toISOString(),
        tags: ['XLM', 'Markets', 'CEX'],
        sentiment: 'positive',
    },
    {
        title: 'Soroban Smart Contracts Hit 500k Deployed Contracts Milestone',
        summary:
            'The Stellar network\'s EVM-compatible smart contract platform Soroban crossed 500,000 deployed contracts, signalling rapid developer adoption since its mainnet launch.',
        url: 'https://stellar.org',
        source: 'Stellar.org',
        publishedAt: new Date(Date.now() - 6 * 3_600_000).toISOString(),
        tags: ['Soroban', 'Developer', 'Milestone'],
        sentiment: 'positive',
    },
    {
        title: 'Reflector Oracle Network Adds 15 New Price Feeds',
        summary:
            'Reflector, the decentralised price-oracle network for Stellar, expanded its supported assets to over 60 tokens, improving data availability for DeFi protocols and rebalancers.',
        url: 'https://reflector.network',
        source: 'Reflector',
        publishedAt: new Date(Date.now() - 10 * 3_600_000).toISOString(),
        tags: ['Reflector', 'Oracle', 'DeFi'],
        sentiment: 'positive',
    },
    {
        title: 'Stellar USDC Liquidity Grows 40% Month-over-Month',
        summary:
            'Circle\'s USDC on Stellar continues to gain traction, with total on-chain liquidity growing 40% in the past 30 days, driven by increased DEX activity and institutional on-ramps.',
        url: 'https://circle.com',
        source: 'Circle',
        publishedAt: new Date(Date.now() - 14 * 3_600_000).toISOString(),
        tags: ['USDC', 'Liquidity', 'Stablecoin'],
        sentiment: 'positive',
    },
    {
        title: 'DeFi Protocol on Stellar Reports $2M Exploit; Funds Recovered',
        summary:
            'A Soroban-based lending protocol experienced a re-entrancy bug that temporarily drained $2M in assets. The team patched the vulnerability within hours and recovered all funds via governance.',
        url: 'https://coindesk.com',
        source: 'CoinDesk',
        publishedAt: new Date(Date.now() - 22 * 3_600_000).toISOString(),
        tags: ['Security', 'DeFi', 'Soroban'],
        sentiment: 'negative',
    },
    {
        title: 'Stellar Network Processes Record 3M Transactions in Single Day',
        summary:
            'The Stellar network set a new daily transaction record of 3.1 million operations, surpassing previous highs as cross-border payment corridors in Africa and Southeast Asia ramp up usage.',
        url: 'https://stellar.org',
        source: 'Stellar.org',
        publishedAt: new Date(Date.now() - 30 * 3_600_000).toISOString(),
        tags: ['Stellar', 'Payments', 'Adoption'],
        sentiment: 'positive',
    },
    {
        title: 'Analysis: Portfolio Rebalancing Strategies in a Volatile Crypto Market',
        summary:
            'A deep dive into threshold-based vs. calendar-based rebalancing shows that drift-triggered strategies consistently outperform fixed-schedule approaches in high-volatility periods.',
        url: 'https://coindesk.com',
        source: 'CoinDesk',
        publishedAt: new Date(Date.now() - 48 * 3_600_000).toISOString(),
        tags: ['Rebalancing', 'Strategy', 'Research'],
        sentiment: 'neutral',
    },
]

function relativeTime(iso: string): string {
    const diff = Date.now() - new Date(iso).getTime()
    const h = Math.floor(diff / 3_600_000)
    if (h < 1) return 'Just now'
    if (h < 24) return `${h}h ago`
    return `${Math.floor(h / 24)}d ago`
}

const sentimentBadge = (s: NewsItem['sentiment']) =>
    clsx('text-xs px-2 py-0.5 rounded-full font-medium', {
        'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300': s === 'positive',
        'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300': s === 'neutral',
        'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300': s === 'negative',
    })

const ALL_TAGS = Array.from(new Set(SEED_ARTICLES.flatMap((a) => a.tags))).sort()

const MarketNewsFeed: React.FC<MarketNewsFeedProps> = ({ onNavigate }) => {
    const [articles, setArticles] = useState<NewsItem[]>([])
    const [loading, setLoading] = useState(true)
    const [activeTag, setActiveTag] = useState<string | null>(null)
    const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date())

    const loadArticles = useCallback(() => {
        setLoading(true)
        // Simulate a short network delay for realism
        setTimeout(() => {
            const seeded: NewsItem[] = SEED_ARTICLES.map((a, i) => ({
                ...a,
                id: `article-${i}`,
            }))
            setArticles(seeded)
            setLastRefreshed(new Date())
            setLoading(false)
        }, 600)
    }, [])

    useEffect(() => {
        loadArticles()
    }, [loadArticles])

    const displayed = activeTag
        ? articles.filter((a) => a.tags.includes(activeTag))
        : articles

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
            {/* Nav */}
            <nav className="flex items-center justify-between p-6 max-w-5xl mx-auto">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => onNavigate('dashboard')}
                        className="flex items-center gap-1.5 text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors text-sm"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Dashboard
                    </button>
                    <span className="text-gray-300 dark:text-gray-600">/</span>
                    <div className="flex items-center gap-2">
                        <Newspaper className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                        <span className="font-semibold text-gray-900 dark:text-white">Market News</span>
                    </div>
                </div>

                <button
                    onClick={loadArticles}
                    disabled={loading}
                    className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors disabled:opacity-50"
                    title="Refresh news"
                >
                    <RefreshCw className={clsx('w-4 h-4', loading && 'animate-spin')} />
                    <span className="hidden sm:inline">
                        Refreshed {relativeTime(lastRefreshed.toISOString())}
                    </span>
                </button>
            </nav>

            <main className="max-w-5xl mx-auto px-6 pb-16">
                {/* Tag filter */}
                <div className="flex flex-wrap gap-2 mb-8">
                    <button
                        onClick={() => setActiveTag(null)}
                        className={clsx(
                            'px-3 py-1 rounded-full text-sm font-medium transition-colors',
                            activeTag === null
                                ? 'bg-purple-600 text-white'
                                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-purple-50 dark:hover:bg-purple-900/20'
                        )}
                    >
                        All
                    </button>
                    {ALL_TAGS.map((tag) => (
                        <button
                            key={tag}
                            onClick={() => setActiveTag(tag === activeTag ? null : tag)}
                            className={clsx(
                                'px-3 py-1 rounded-full text-sm font-medium transition-colors',
                                tag === activeTag
                                    ? 'bg-purple-600 text-white'
                                    : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-purple-50 dark:hover:bg-purple-900/20'
                            )}
                        >
                            {tag}
                        </button>
                    ))}
                </div>

                {/* Articles */}
                {loading ? (
                    <div className="space-y-4">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow animate-pulse">
                                <div className="h-5 w-3/4 bg-gray-200 dark:bg-gray-700 rounded mb-3" />
                                <div className="h-3 w-full bg-gray-200 dark:bg-gray-700 rounded mb-2" />
                                <div className="h-3 w-5/6 bg-gray-200 dark:bg-gray-700 rounded" />
                            </div>
                        ))}
                    </div>
                ) : displayed.length === 0 ? (
                    <p className="text-center text-gray-500 dark:text-gray-400 py-20">
                        No articles for this filter.
                    </p>
                ) : (
                    <div className="space-y-4">
                        {displayed.map((article, i) => (
                            <motion.article
                                key={article.id}
                                initial={{ opacity: 0, y: 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.35, delay: i * 0.05 }}
                                className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow hover:shadow-md transition-shadow"
                            >
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2 mb-2">
                                            <span className={sentimentBadge(article.sentiment)}>
                                                {article.sentiment}
                                            </span>
                                            <span className="text-xs text-gray-400 flex items-center gap-1">
                                                <Clock className="w-3 h-3" />
                                                {relativeTime(article.publishedAt)}
                                            </span>
                                            <span className="text-xs text-gray-400">·</span>
                                            <span className="text-xs text-gray-400">{article.source}</span>
                                        </div>
                                        <h2 className="font-semibold text-gray-900 dark:text-white mb-2 leading-snug">
                                            {article.title}
                                        </h2>
                                        <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed line-clamp-3">
                                            {article.summary}
                                        </p>
                                        <div className="flex flex-wrap gap-1.5 mt-3">
                                            {article.tags.map((tag) => (
                                                <button
                                                    key={tag}
                                                    onClick={() => setActiveTag(tag === activeTag ? null : tag)}
                                                    className="flex items-center gap-1 text-xs text-purple-600 dark:text-purple-400 hover:underline"
                                                >
                                                    <Tag className="w-3 h-3" />
                                                    {tag}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <a
                                        href={article.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex-shrink-0 text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 transition-colors mt-1"
                                        aria-label={`Read full article: ${article.title}`}
                                    >
                                        <ExternalLink className="w-4 h-4" />
                                    </a>
                                </div>
                            </motion.article>
                        ))}
                    </div>
                )}
            </main>
        </div>
    )
}

export default MarketNewsFeed
