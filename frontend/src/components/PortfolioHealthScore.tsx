import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { BarChart3, AlertTriangle, CheckCircle, Clock, Info } from 'lucide-react'
import { clsx } from 'clsx'

interface Allocation {
    symbol: string
    current: number  // 0-100 percentage
    target: number   // 0-100 percentage
}

interface PortfolioHealthScoreProps {
    /** Current allocations vs targets. Pass empty array while loading. */
    allocations: Allocation[]
    /** ISO timestamp of the last completed rebalance, or null if never. */
    lastRebalancedAt: string | null
    /** Whether the underlying data is still loading. */
    loading?: boolean
}

/** Weight breakdown for the composite score */
const WEIGHTS = {
    diversification: 0.35,
    drift: 0.40,
    freshness: 0.25,
}

function calcDiversificationScore(allocations: Allocation[]): number {
    if (allocations.length === 0) return 0
    // Herfindahl index: sum of squared shares → lower = more diversified
    const sumSquared = allocations.reduce((acc, a) => acc + (a.current / 100) ** 2, 0)
    // Perfect diversification (all equal) → sumSquared = 1/n
    // Single asset → sumSquared = 1
    // Normalise to 0-100 (100 = perfectly diversified)
    const minHHI = 1 / allocations.length
    const score = ((1 - sumSquared) / (1 - minHHI)) * 100
    return Math.min(100, Math.max(0, score))
}

function calcDriftScore(allocations: Allocation[]): number {
    if (allocations.length === 0) return 0
    // Average absolute drift across assets, capped at 20 pp
    const avgDrift =
        allocations.reduce((acc, a) => acc + Math.abs(a.current - a.target), 0) /
        allocations.length
    // 0 drift → 100, 20+ drift → 0
    return Math.min(100, Math.max(0, 100 - avgDrift * 5))
}

function calcFreshnessScore(lastRebalancedAt: string | null): number {
    if (!lastRebalancedAt) return 30 // Never rebalanced — penalise but not zero
    const daysSince = (Date.now() - new Date(lastRebalancedAt).getTime()) / 86_400_000
    // Full score for < 7 days, linearly degrades, 0 at 90 days
    return Math.min(100, Math.max(0, 100 - (daysSince / 90) * 100))
}

function scoreColor(score: number): string {
    if (score >= 80) return 'text-green-600 dark:text-green-400'
    if (score >= 55) return 'text-blue-600 dark:text-blue-400'
    if (score >= 35) return 'text-amber-500 dark:text-amber-400'
    return 'text-red-500 dark:text-red-400'
}

function scoreLabel(score: number): string {
    if (score >= 80) return 'Excellent'
    if (score >= 55) return 'Good'
    if (score >= 35) return 'Fair'
    return 'Needs attention'
}

function scoreRingColor(score: number): string {
    if (score >= 80) return '#16a34a'   // green-600
    if (score >= 55) return '#2563eb'   // blue-600
    if (score >= 35) return '#f59e0b'   // amber-500
    return '#dc2626'                    // red-600
}

const RADIUS = 52
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

interface SubScoreRowProps {
    label: string
    score: number
    weight: number
    tooltip: string
}

const SubScoreRow: React.FC<SubScoreRowProps> = ({ label, score, weight, tooltip }) => (
    <div className="flex items-center gap-3">
        <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1">
                    {label}
                    <span
                        title={tooltip}
                        aria-label={tooltip}
                        className="cursor-help opacity-50 hover:opacity-100"
                    >
                        <Info className="w-3 h-3" />
                    </span>
                </span>
                <span className={clsx('text-sm font-semibold', scoreColor(score))}>
                    {Math.round(score)}
                    <span className="text-xs font-normal text-gray-400 ml-0.5">/ 100</span>
                </span>
            </div>
            <div className="h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: scoreRingColor(score) }}
                    initial={{ width: 0 }}
                    animate={{ width: `${score}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                />
            </div>
        </div>
        <span className="text-xs text-gray-400 w-12 text-right">×{Math.round(weight * 100)}%</span>
    </div>
)

const PortfolioHealthScore: React.FC<PortfolioHealthScoreProps> = ({
    allocations,
    lastRebalancedAt,
    loading = false,
}) => {
    const divScore = useMemo(() => calcDiversificationScore(allocations), [allocations])
    const driftScore = useMemo(() => calcDriftScore(allocations), [allocations])
    const freshnessScore = useMemo(() => calcFreshnessScore(lastRebalancedAt), [lastRebalancedAt])

    const composite = Math.round(
        divScore * WEIGHTS.diversification +
        driftScore * WEIGHTS.drift +
        freshnessScore * WEIGHTS.freshness
    )

    const strokeDashoffset = CIRCUMFERENCE - (composite / 100) * CIRCUMFERENCE

    const daysSince = lastRebalancedAt
        ? Math.floor((Date.now() - new Date(lastRebalancedAt).getTime()) / 86_400_000)
        : null

    if (loading) {
        return (
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg animate-pulse">
                <div className="h-5 w-40 bg-gray-200 dark:bg-gray-700 rounded mb-4" />
                <div className="flex gap-6">
                    <div className="w-32 h-32 rounded-full bg-gray-200 dark:bg-gray-700" />
                    <div className="flex-1 space-y-4 pt-2">
                        <div className="h-3 w-full bg-gray-200 dark:bg-gray-700 rounded" />
                        <div className="h-3 w-5/6 bg-gray-200 dark:bg-gray-700 rounded" />
                        <div className="h-3 w-4/6 bg-gray-200 dark:bg-gray-700 rounded" />
                    </div>
                </div>
            </div>
        )
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg"
        >
            {/* Header */}
            <div className="flex items-center gap-2 mb-5">
                <BarChart3 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <h3 className="font-semibold text-gray-900 dark:text-white text-base">
                    Portfolio Health Score
                </h3>
            </div>

            <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start">
                {/* Radial gauge */}
                <div className="relative flex-shrink-0 flex items-center justify-center" style={{ width: 128, height: 128 }}>
                    <svg width="128" height="128" className="-rotate-90">
                        {/* Track */}
                        <circle
                            cx="64" cy="64" r={RADIUS}
                            fill="none"
                            strokeWidth="10"
                            className="stroke-gray-200 dark:stroke-gray-700"
                        />
                        {/* Progress */}
                        <motion.circle
                            cx="64" cy="64" r={RADIUS}
                            fill="none"
                            strokeWidth="10"
                            stroke={scoreRingColor(composite)}
                            strokeLinecap="round"
                            strokeDasharray={CIRCUMFERENCE}
                            initial={{ strokeDashoffset: CIRCUMFERENCE }}
                            animate={{ strokeDashoffset }}
                            transition={{ duration: 1, ease: 'easeOut' }}
                        />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className={clsx('text-3xl font-bold', scoreColor(composite))}>
                            {composite}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">/ 100</span>
                    </div>
                </div>

                {/* Sub-scores & metadata */}
                <div className="flex-1 w-full space-y-3">
                    <div className="flex items-center gap-2 mb-1">
                        {composite >= 80 ? (
                            <CheckCircle className="w-4 h-4 text-green-500" />
                        ) : (
                            <AlertTriangle className="w-4 h-4 text-amber-500" />
                        )}
                        <span className={clsx('font-semibold', scoreColor(composite))}>
                            {scoreLabel(composite)}
                        </span>
                    </div>

                    <SubScoreRow
                        label="Diversification"
                        score={divScore}
                        weight={WEIGHTS.diversification}
                        tooltip="Based on the Herfindahl concentration index of your current holdings."
                    />
                    <SubScoreRow
                        label="Drift"
                        score={driftScore}
                        weight={WEIGHTS.drift}
                        tooltip="Average absolute deviation of current vs. target allocations."
                    />
                    <SubScoreRow
                        label="Freshness"
                        score={freshnessScore}
                        weight={WEIGHTS.freshness}
                        tooltip="How recently the portfolio was rebalanced (full score < 7 days, zero at 90 days)."
                    />

                    {daysSince !== null && (
                        <p className="text-xs text-gray-400 flex items-center gap-1 pt-1">
                            <Clock className="w-3 h-3" />
                            Last rebalanced {daysSince === 0 ? 'today' : `${daysSince}d ago`}
                        </p>
                    )}
                    {!lastRebalancedAt && (
                        <p className="text-xs text-amber-500 flex items-center gap-1 pt-1">
                            <Clock className="w-3 h-3" />
                            Never rebalanced
                        </p>
                    )}
                </div>
            </div>
        </motion.div>
    )
}

export default PortfolioHealthScore
