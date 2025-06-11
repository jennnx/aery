<script setup lang="ts">
import PageContainer from '@/components/core/PageContainer.vue'
import PageHeading from '@/components/core/PageHeading.vue'
import LeadTrendChart from '@/components/dashboard/LeadTrendChart.vue'
import MetricsOverview from '@/components/dashboard/MetricsOverview.vue'
import PlanUsageIndicators from '@/components/dashboard/PlanUsageIndicators.vue'
import QuizPerformanceHub from '@/components/dashboard/QuizPerformanceHub.vue'
import RecentLeadsTable from '@/components/dashboard/RecentLeadsTable.vue'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import AppLayout from '@/layouts/AppLayout.vue'
import { type BreadcrumbItem } from '@/types'
import type {
  AggregateMetrics,
  DailyLeadCount,
  KPIMetric,
  Lead,
  Quiz,
  UsageData,
} from '@/types/dashboard'
import { ChevronDown } from 'lucide-vue-next'
import { ref, onMounted } from 'vue'

// Dummy greeting data instead of props
const greeting = 'Good morning, John!'

const showLastMonth = ref(true)

const breadcrumbs: BreadcrumbItem[] = [
  {
    title: 'Dashboard',
    href: '/',
  },
]

// Mock data for demonstration
const metrics: KPIMetric[] = [
  {
    id: '1',
    title: 'Total Quiz Starts',
    value: 1250,
    format: 'number',
    tooltip: 'Total number of quizzes started by your audience.',
  },
  {
    id: '2',
    title: 'Quiz Completion Rate',
    value: 68.5,
    format: 'percentage',
    tooltip: 'Percentage of quizzes completed by your audience.',
  },
  {
    id: '3',
    title: 'New Leads Acquired',
    value: 245,
    format: 'number',
    tooltip: 'Number of new leads acquired from your audience.',
  },
  {
    id: '4',
    title: 'Average Lead Score',
    value: 85,
    format: 'score',
    tooltip: 'Average score of your leads.',
  },
]

// Generate mock data for the current month (from 1st to today)
const today = new Date()
const currentYear = today.getFullYear()
const currentMonthNum = today.getMonth()
const currentDay = today.getDate()

const currentMonth: DailyLeadCount[] = Array.from({ length: currentDay }, (_, i) => {
  const day = i + 1
  const date = new Date(currentYear, currentMonthNum, day)
  // Generate random leads between 5-25 with some variance
  const baseCount = 15
  const variance = Math.sin((day / currentDay) * Math.PI * 2) * 8
  const randomNoise = (Math.random() - 0.5) * 6
  const count = Math.max(5, Math.round(baseCount + variance + randomNoise))

  return {
    date: date.toISOString().split('T')[0],
    count,
  }
})

// Generate mock data for the previous month (full month)
const previousMonthNum = currentMonthNum === 0 ? 11 : currentMonthNum - 1
const previousYear = currentMonthNum === 0 ? currentYear - 1 : currentYear
const daysInPreviousMonth = new Date(currentYear, currentMonthNum, 0).getDate()

const previousMonth: DailyLeadCount[] = Array.from({ length: daysInPreviousMonth }, (_, i) => {
  const day = i + 1
  const date = new Date(previousYear, previousMonthNum, day)
  // Generate slightly lower numbers for previous month
  const baseCount = 12
  const variance = Math.sin((day / daysInPreviousMonth) * Math.PI * 2) * 6
  const randomNoise = (Math.random() - 0.5) * 4
  const count = Math.max(3, Math.round(baseCount + variance + randomNoise))

  return {
    date: date.toISOString().split('T')[0],
    count,
  }
})

const quizzes: Quiz[] = [
  {
    id: '1',
    title: 'Product Knowledge Quiz',
    slug: 'product-knowledge',
    starts: 450,
    leads: 320,
    completionRate: 71.1,
    lastActivity: new Date(),
  },
  {
    id: '2',
    title: 'Customer Satisfaction Survey',
    slug: 'customer-satisfaction',
    starts: 380,
    leads: 290,
    completionRate: 76.3,
    lastActivity: new Date(Date.now() - 86400000), // Yesterday
  },
  {
    id: '3',
    title: 'Marketing Preferences Quiz',
    slug: 'marketing-preferences',
    starts: 210,
    leads: 165,
    completionRate: 78.6,
    lastActivity: new Date(Date.now() - 172800000), // 2 days ago
  },
]

const aggregateMetrics: AggregateMetrics = {
  liveQuizzes: 5,
  totalStarts: 1250,
  totalLeads: 890,
  completionRate: 71.2,
}

const aiCredits: UsageData = { used: 450, limit: 1000 }
const leadsUsage: UsageData = { used: 890, limit: 2000 }

const leads: Lead[] = [
  {
    id: '1',
    name: 'John Doe',
    email: 'john@example.com',
    score: 95,
    quizTitle: 'Product Knowledge Quiz',
    quizSlug: 'product-knowledge',
    quizId: '1',
    createdAt: new Date(),
  },
  {
    id: '2',
    name: 'Jane Smith',
    email: 'jane@example.com',
    score: 87,
    quizTitle: 'Customer Satisfaction Survey',
    quizSlug: 'customer-satisfaction',
    quizId: '2',
    createdAt: new Date(Date.now() - 3600000), // 1 hour ago
  },
  {
    id: '3',
    name: 'Bob Johnson',
    email: 'bob@example.com',
    score: 92,
    quizTitle: 'Marketing Preferences Quiz',
    quizSlug: 'marketing-preferences',
    quizId: '3',
    createdAt: new Date(Date.now() - 7200000), // 2 hours ago
  },
]

const handleQuizSelected = (quizId: string) => {
  console.log('Quiz selected:', quizId)
  // Dummy function - no external calls
}

const handleLeadClicked = (leadId: string) => {
  console.log('Lead clicked:', leadId)
  // Dummy function - no external calls
}

// Set page title
onMounted(() => {
  document.title = 'Dashboard - Zen'
})
</script>

<template>
  <AppLayout :breadcrumbs="breadcrumbs">
    <PageContainer>
      <PageHeading>
        <template #title>
          <span class="text-4xl font-semibold tracking-tight">{{ greeting }}</span>
        </template>
        <template #description>See your recent activity at a glance</template>
        <template #action>
          <Button variant="outline" class="flex items-center gap-1">
            This Month
            <ChevronDown />
          </Button>
        </template>
      </PageHeading>
      <div class="flex h-full flex-1 flex-col gap-6 pt-4">
        <!-- Metrics Overview -->
        <MetricsOverview :metrics="metrics" />

        <!-- Lead Trend Chart - Full Width -->
        <div class="bg-card rounded-lg border">
          <div class="flex items-center justify-between p-6 pb-2">
            <div>
              <h3 class="text-lg font-semibold">Lead Trends</h3>
              <p class="text-muted-foreground text-sm">Daily lead capture for this billing cycle</p>
            </div>
            <div class="flex items-center gap-6">
              <div class="flex items-center gap-4 text-sm">
                <div class="flex items-center gap-2">
                  <div class="bg-primary h-3 w-3 rounded-full"></div>
                  <span class="font-medium">{{
                    new Date().toLocaleDateString('en-US', { month: 'long' })
                  }}</span>
                  <span class="text-muted-foreground"
                    >({{
                      new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                    }}
                    -
                    {{
                      new Date(
                        new Date().getFullYear(),
                        new Date().getMonth() + 1,
                        0,
                      ).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })
                    }})</span
                  >
                </div>
              </div>
              <div class="flex items-center gap-2">
                <Checkbox :id="'show-last-month'" v-model:checked="showLastMonth" />
                <Label
                  :for="'show-last-month'"
                  class="flex cursor-pointer items-center gap-2 text-sm font-normal"
                >
                  <div class="border-muted-foreground h-3 w-3 rounded-full border-2"></div>
                  <span class="font-medium">{{
                    new Date(
                      new Date().getFullYear(),
                      new Date().getMonth() - 1,
                    ).toLocaleDateString('en-US', { month: 'long' })
                  }}</span>
                  <span class="text-muted-foreground"
                    >({{
                      new Date(
                        new Date().getFullYear(),
                        new Date().getMonth() - 1,
                        1,
                      ).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })
                    }}
                    -
                    {{
                      new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                    }})</span
                  >
                </Label>
              </div>
            </div>
          </div>
          <div class="h-80 px-6 pb-6">
            <LeadTrendChart :current-month="currentMonth" :previous-month="previousMonth" />
          </div>
        </div>

        <!-- Quiz Performance Hub - Full Width -->
        <div class="bg-card rounded-lg border p-6">
          <h3 class="mb-4 text-lg font-semibold">Quiz Performance</h3>
          <QuizPerformanceHub
            :quizzes="quizzes"
            :aggregate-metrics="aggregateMetrics"
            @quiz-selected="handleQuizSelected"
          />
        </div>

        <!-- Plan Usage - Full Width -->
        <div class="bg-card rounded-lg border p-6">
          <h3 class="mb-4 text-lg font-semibold">Plan Usage</h3>
          <PlanUsageIndicators :ai-credits="aiCredits" :leads="leadsUsage" />
        </div>

        <!-- Recent Leads - Full Width -->
        <RecentLeadsTable :leads="leads" @lead-clicked="handleLeadClicked" />
      </div>
    </PageContainer>
  </AppLayout>
</template>
