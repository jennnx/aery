// types.ts
export interface KPIMetric {
    id: string;
    title: string;
    value: number | null;
    format: 'number' | 'percentage' | 'score';
    tooltip: string;
}

export interface DailyLeadCount {
    date: string;
    count: number;
}

export interface Quiz {
    id: string;
    title: string;
    slug: string;
    starts: number;
    leads: number;
    completionRate: number;
    lastActivity: Date | null;
}

export interface AggregateMetrics {
    liveQuizzes: number;
    totalStarts: number;
    totalLeads: number;
    completionRate: number;
}

export interface UsageData {
    used: number;
    limit: number;
}

export interface Lead {
    id: string;
    name: string | null;
    email: string;
    score: number;
    quizTitle: string;
    quizSlug: string;
    quizId: string;
    createdAt: Date;
}

// Component Props Types
export interface MetricsOverviewProps {
    metrics: KPIMetric[];
}

export interface MetricCardProps {
    title: string;
    value: number | null;
    format: 'number' | 'percentage' | 'score';
    tooltip: string;
}

export interface LeadTrendChartProps {
    currentMonth: DailyLeadCount[];
    previousMonth: DailyLeadCount[];
}

export interface QuizPerformanceHubProps {
    quizzes: Quiz[];
    aggregateMetrics: AggregateMetrics;
}

export interface AggregateMetricsPanelProps {
    metrics: AggregateMetrics;
}

export interface QuizListSelectorProps {
    quizzes: Quiz[];
}

export interface QuizRowProps {
    quiz: Quiz;
    selected: boolean;
}

export interface PlanUsageIndicatorsProps {
    aiCredits: UsageData;
    leads: UsageData;
}

export interface UsageProgressBarProps {
    label: string;
    current: number;
    limit: number;
    unit: string;
}

export interface RecentLeadsTableProps {
    leads: Lead[];
}

export interface LeadRowProps {
    lead: Lead;
} 