import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@aery/ui/components/table';

type TopQuizRow = {
  quiz: string;
  leads: number;
  impressions: number;
  averageLeadScore: number;
};

const MOCK_TOP_QUIZZES: TopQuizRow[] = [
  {
    quiz: 'AI Readiness Assessment',
    leads: 187,
    impressions: 1_240,
    averageLeadScore: 86,
  },
  {
    quiz: 'Revenue Acceleration Planner',
    leads: 132,
    impressions: 980,
    averageLeadScore: 79,
  },
  {
    quiz: 'Lifecycle Marketing Gaps',
    leads: 98,
    impressions: 722,
    averageLeadScore: 83,
  },
  {
    quiz: 'Personalization Health Check',
    leads: 64,
    impressions: 610,
    averageLeadScore: 74,
  },
];

export function DashboardTopQuizzesCard() {
  return (
    <Card className="border-border/50 bg-card/80 ring-border/40 flex h-full flex-col rounded-3xl border shadow-sm ring-1">
      <CardHeader className="gap-2 px-8 pt-10 pb-4">
        <CardTitle className="">Top performing quizzes</CardTitle>
        <CardDescription className="sr-only">
          Performance summary of leading quizzes
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1 px-6 pt-2 pb-10 sm:px-8">
        <Table>
          <TableHeader>
            <TableRow className="border-b-0">
              <TableHead className="">Quiz</TableHead>
              <TableHead className="">Leads</TableHead>
              <TableHead className="">Impressions</TableHead>
              <TableHead className="">Avg. lead score</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {MOCK_TOP_QUIZZES.map(row => (
              <TableRow key={row.quiz} className="last:border-0">
                <TableCell className="text-foreground py-4 text-left">
                  {row.quiz}
                </TableCell>
                <TableCell className="py-4 text-left">
                  {row.leads.toLocaleString()}
                </TableCell>
                <TableCell className="py-4 text-left">
                  {row.impressions.toLocaleString()}
                </TableCell>
                <TableCell className="py-4 text-left">
                  {row.averageLeadScore}%
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
