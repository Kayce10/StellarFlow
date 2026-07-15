import React, { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Sprout, ArrowLeft, TrendingUp, Shield, AlertTriangle, Info, ChevronDown, ChevronUp, Star } from 'lucide-react'
import { clsx } from 'clsx'

interface YieldOptimizerProps {
    onNavigate: (view: string) => void
}

type RiskLevel = 'low' | 'medium' | 'high'
type SortField = 'apy' | 'risk' | 'tvl' | 'name'

interface YieldAsset {
    id: string
    name: string
    symbol: string
    protocol: string
    type: 'staking' | 'liquidity' | 'lending' | 'vault'
    apy: number          // annual percentage yield (%)
    apyMin: number       // conservative APY estimate
    apyMax: number       // optimistic APY estimate
    risk: RiskLevel
    tvl: number          // total value locked in USD
    minDeposit: number   // minimum deposit in USD
    description: string
    tags: string[]
    isNew?: boolean
    isFeatured?: boolean
}

const YIELD_ASSETS: YieldAsset[] = [
    {
        id: 'xlm-staking',
        name: 'XLM Native Staking',
        symbol: 'XLM',
        protocol: 'Stellar Network',
        type: 'staking',
        apy: 4.2,
        apyMin: 3.8,
        apyMax: 4.8,
        risk: 'low',
        tvl: 82_000_000,
        minDeposit: 10,
        description: 'Earn rewards by maintaining XLM in an inflation-destination pool on the Stellar network. Low risk, protocol-native yield.',
        tags: ['Native', 'Stable', 'XLM'],
        isFeatured: true,
    },
    {
        id: 'usdc-lending',
        name: 'USDC Lending Pool',
        symbol: 'USDC',
        protocol: 'StellarFi',
        type: 'lending',
        apy: 6.8,
        apyMin: 5.5,
        apyMax: 8.0,
        risk: 'low',
        tvl: 47_000_000,
        minDeposit: 50,
        description: 'Supply USDC to the StellarFi money market and earn variable interest from borrowers. Backed by over-collateralised loans.',
        tags: ['Stablecoin', 'Lending', 'USDC'],
        isFeatured: true,
    },
    {
        id: 'xlm-usdc-lp',
        name: 'XLM/USDC Liquidity Pool',
        symbol: 'XLM-USDC',
        protocol: 'Stellar DEX',
        type: 'liquidity',
        apy: 14.5,
        apyMin: 9.0,
        apyMax: 22.0,
        risk: 'medium',
        tvl: 18_500_000,
        minDeposit: 100,
        description: 'Provide liquidity to the XLM/USDC pair on Stellar\'s built-in DEX and earn trading fees. Subject to impermanent loss during high volatility.',
        tags: ['DEX', 'LP', 'XLM', 'USDC'],
    },
    {
        id: 'ybtc-vault',
        name: 'yBTC Yield Vault',
        symbol: 'yBTC',
        protocol: 'Soroban Vaults',
        type: 'vault',
        apy: 9.1,
        apyMin: 7.0,
        apyMax: 12.5,
        risk: 'medium',
        tvl: 9_200_000,
        minDeposit: 25,
        description: 'Deposit Bitcoin-pegged assets into this auto-compounding Soroban vault. The strategy cycles rewards back into the position weekly.',
        tags: ['BTC', 'Auto-compound', 'Soroban'],
        isNew: true,
    },
    {
        id: 'aqua-governance',
        name: 'AQUA Governance Rewards',
        symbol: 'AQUA',
        protocol: 'Aquarius',
        type: 'staking',
        apy: 18.3,
        apyMin: 12.0,
        apyMax: 28.0,
        risk: 'high',
        tvl: 5_400_000,
        minDeposit: 20,
        description: 'Lock AQUA governance tokens for voting power and earn boosted protocol rewards. High APY comes with token price volatility.',
        tags: ['Governance', 'AQUA', 'High Yield'],
        isNew: true,
    },
    {
        id: 'euro-stable-lend',
        name: 'EURC Stable Lending',
        symbol: 'EURC',
        protocol: 'StellarFi',
        type: 'lending',
        apy: 5.2,
        apyMin: 4.5,
        apyMax: 6.0,
        risk: 'low',
        tvl: 11_000_000,
        minDeposit: 50,
        description: 'Earn yield on Euro-denominated stablecoin (EURC) with minimal volatility risk. Ideal for European holders seeking non-USD exposure.',
        tags: ['Stablecoin', 'EUR', 'Lending'],
    },
    {
        id: 'xlm-eth-lp',
        name: 'XLM/wETH Liquidity',
        symbol: 'XLM-wETH',
        protocol: 'Stellar DEX',
        type: 'liquidity',
        apy: 22.7,
        apyMin: 14.0,
        apyMax: 38.0,
        risk: 'high',
        tvl: 3_800_000,
        minDeposit: 200,
        description: 'High-volume trading pair on the Stellar DEX. Significant fee income but high impermanent-loss exposure due to two volatile assets.',
        tags: ['DEX', 'LP', 'wETH', 'XLM'],
    },
    {
        id: 'stellar-anchor-usdc',
        name: 'Anchor USDC Savings',
        symbol: 'aUSDC',
        protocol: 'MoneyGram Ramps',
        type: 'vault',
        apy: 3.9,
        apyMin: 3.5,
        apyMax: 4.5,
        risk: 'low',
        tvl: 26_000_000,
        minDeposit: 10,
        description: 'Regulated anchor yield product for USDC holders looking for a low-risk, bank-grade return on Stellar\'s payments rails.',
        tags: ['Anchor', 'USDC', 'Regulated'],
        isFeatured: true,
    },
]

const RISK_COLORS: Record<RiskLevel, string> = {
    low: 'text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30',
    medium: 'text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30',
    high: 'text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/30',
}

const TYPE_COLORS: Record<YieldAsset['type'], string> = {
    staking: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    liquidity: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
    lending: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300',
    vault: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
}

function formatTVL(usd: number): string {
    if (usd >= 1_000_000) return `$${(usd / 1_000_000).toFixed(1)}M`
    if (usd >= 1_000) return `$${(usd / 1_000).toFixed(0)}K`
    return `$${usd}`
}

const RISK_ORDER: Record<RiskLevel, number> = { low: 0, medium: 1, high: 2 }

const YieldOptimizer: React.FC<YieldOptimizerProps> = ({ onNavigate }) => {
    const [riskFilter, setRiskFilter] = useState<RiskLevel | 'all'>('all')
    const [typeFilter, setTypeFilter] = useState<YieldAsset['type'] | 'all'>('all')
    const [sortBy, setSortBy] = useState<SortField>('apy')
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
    const [expandedId, setExpandedId] = useState<string | null>(null)
    const [showDisclaimer, setShowDisclaimer] = useState(true)

    const filtered = useMemo(() => {
        let result = [...YIELD_ASSETS]
        if (riskFilter !== 'all') result = result.filter((a) => a.risk === riskFilter)
        if (typeFilter !== 'all') result = result.filter((a) => a.type === typeFilter)
        result.sort((a, b) => {
            let diff = 0
            if (sortBy === 'apy') diff = a.apy - b.apy
            else if (sortBy === 'tvl') diff = a.tvl - b.tvl
            else if (sortBy === 'risk') diff = RISK_ORDER[a.risk] - RISK_ORDER[b.risk]
            else diff = a.name.localeCompare(b.name)
            return sortDir === 'desc' ? -diff : diff
        })
        return result
    }, [riskFilter, typeFilter, sortBy, sortDir])

    const toggleSort = (field: SortField) => {
        if (sortBy === field) {
            setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))
        } else {
            setSortBy(field)
            setSortDir('desc')
        }
    }

    const SortIcon = ({ field }: { field: SortField }) =>
        sortBy === field ? (
            sortDir === 'desc' ? <ChevronDown className="w-3.5 h-3.5 inline ml-0.5" /> : <ChevronUp className="w-3.5 h-3.5 inline ml-0.5" />
        ) : null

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
                        <Sprout className="w-5 h-5 text-green-600 dark:text-green-400" />
                        <span className="font-semibold text-gray-900 dark:text-white">Yield Optimizer</span>
                    </div>
                </div>
            </nav>

            <main className="max-w-5xl mx-auto px-6 pb-16">
                {/* Hero */}
                <div className="mb-8">
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                        Yield Opportunities on Stellar
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 text-sm max-w-2xl">
                        APY-ranked yield strategies for your Stellar assets. Filter by risk level and
                        product type to find opportunities that match your portfolio.
                    </p>
                </div>

                {/* Disclaimer */}
                {showDisclaimer && (
                    <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-start gap-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl p-4 mb-6"
                    >
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-amber-800 dark:text-amber-300 flex-1">
                            APY figures are estimates based on recent performance and may change. DeFi yield carries
                            smart-contract, liquidity, and price risks. This is not financial advice.
                        </p>
                        <button
                            onClick={() => setShowDisclaimer(false)}
                            className="text-amber-500 hover:text-amber-700 dark:hover:text-amber-300 text-xs ml-2 flex-shrink-0"
                        >
                            Dismiss
                        </button>
                    </motion.div>
                )}

                {/* Filters */}
                <div className="flex flex-wrap gap-3 mb-6">
                    {/* Risk filter */}
                    <div className="flex items-center gap-1.5">
                        <Shield className="w-4 h-4 text-gray-400" />
                        {(['all', 'low', 'medium', 'high'] as const).map((r) => (
                            <button
                                key={r}
                                onClick={() => setRiskFilter(r)}
                                className={clsx(
                                    'px-3 py-1 rounded-full text-xs font-medium capitalize transition-colors',
                                    riskFilter === r
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-blue-50 dark:hover:bg-blue-900/20'
                                )}
                            >
                                {r === 'all' ? 'All risk' : r}
                            </button>
                        ))}
                    </div>

                    {/* Type filter */}
                    <div className="flex items-center gap-1.5">
                        <TrendingUp className="w-4 h-4 text-gray-400" />
                        {(['all', 'staking', 'lending', 'liquidity', 'vault'] as const).map((t) => (
                            <button
                                key={t}
                                onClick={() => setTypeFilter(t)}
                                className={clsx(
                                    'px-3 py-1 rounded-full text-xs font-medium capitalize transition-colors',
                                    typeFilter === t
                                        ? 'bg-green-600 text-white'
                                        : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-green-50 dark:hover:bg-green-900/20'
                                )}
                            >
                                {t === 'all' ? 'All types' : t}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Sort bar */}
                <div className="flex items-center gap-4 mb-4 px-1 text-xs text-gray-500 dark:text-gray-400">
                    <span>Sort by:</span>
                    {(['apy', 'tvl', 'risk', 'name'] as SortField[]).map((f) => (
                        <button
                            key={f}
                            onClick={() => toggleSort(f)}
                            className={clsx(
                                'capitalize hover:text-gray-800 dark:hover:text-gray-200 transition-colors',
                                sortBy === f && 'text-blue-600 dark:text-blue-400 font-semibold'
                            )}
                        >
                            {f} <SortIcon field={f} />
                        </button>
                    ))}
                    <span className="ml-auto text-gray-400">{filtered.length} results</span>
                </div>

                {/* Card grid */}
                {filtered.length === 0 ? (
                    <p className="text-center text-gray-500 dark:text-gray-400 py-20">
                        No opportunities match your filters.
                    </p>
                ) : (
                    <div className="space-y-4">
                        {filtered.map((asset, i) => (
                            <motion.div
                                key={asset.id}
                                initial={{ opacity: 0, y: 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.3, delay: i * 0.04 }}
                                className="bg-white dark:bg-gray-800 rounded-2xl shadow hover:shadow-md transition-shadow overflow-hidden"
                            >
                                {/* Card header */}
                                <button
                                    className="w-full text-left px-6 py-5 flex flex-col sm:flex-row sm:items-center gap-4"
                                    onClick={() => setExpandedId(expandedId === asset.id ? null : asset.id)}
                                    aria-expanded={expandedId === asset.id}
                                >
                                    {/* Left: name & badges */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap mb-1">
                                            <span className="font-semibold text-gray-900 dark:text-white">
                                                {asset.name}
                                            </span>
                                            {asset.isFeatured && (
                                                <span className="flex items-center gap-0.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                                                    <Star className="w-3 h-3" /> Featured
                                                </span>
                                            )}
                                            {asset.isNew && (
                                                <span className="text-xs font-semibold bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 px-2 py-0.5 rounded-full">
                                                    New
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className={clsx('text-xs px-2 py-0.5 rounded-full font-medium capitalize', TYPE_COLORS[asset.type])}>
                                                {asset.type}
                                            </span>
                                            <span className={clsx('text-xs px-2 py-0.5 rounded-full font-medium capitalize', RISK_COLORS[asset.risk])}>
                                                {asset.risk} risk
                                            </span>
                                            <span className="text-xs text-gray-400">{asset.protocol}</span>
                                        </div>
                                    </div>

                                    {/* Right: APY & TVL */}
                                    <div className="flex sm:flex-col items-center sm:items-end gap-4 sm:gap-0 flex-shrink-0">
                                        <div className="text-right">
                                            <span className="text-2xl font-bold text-green-600 dark:text-green-400">
                                                {asset.apy.toFixed(1)}%
                                            </span>
                                            <span className="text-xs text-gray-400 ml-1">APY</span>
                                        </div>
                                        <div className="text-right text-xs text-gray-400">
                                            TVL {formatTVL(asset.tvl)}
                                        </div>
                                    </div>

                                    <ChevronDown
                                        className={clsx(
                                            'w-4 h-4 text-gray-400 flex-shrink-0 transition-transform',
                                            expandedId === asset.id && 'rotate-180'
                                        )}
                                    />
                                </button>

                                {/* Expanded details */}
                                {expandedId === asset.id && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.25 }}
                                        className="px-6 pb-5 border-t border-gray-100 dark:border-gray-700"
                                    >
                                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-4 leading-relaxed mb-4">
                                            {asset.description}
                                        </p>

                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                                            <div>
                                                <p className="text-xs text-gray-400 mb-0.5">APY Range</p>
                                                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                                                    {asset.apyMin}% – {asset.apyMax}%
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-400 mb-0.5">Total Value Locked</p>
                                                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                                                    {formatTVL(asset.tvl)}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-400 mb-0.5">Min. Deposit</p>
                                                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                                                    ${asset.minDeposit}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-400 mb-0.5">Asset</p>
                                                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                                                    {asset.symbol}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap gap-1.5">
                                            {asset.tags.map((tag) => (
                                                <span
                                                    key={tag}
                                                    className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full"
                                                >
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>

                                        <div className="mt-4 flex items-center gap-2 text-xs text-gray-400">
                                            <Info className="w-3.5 h-3.5" />
                                            APY estimates are based on 30-day trailing performance and may vary.
                                        </div>
                                    </motion.div>
                                )}
                            </motion.div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    )
}

export default YieldOptimizer
