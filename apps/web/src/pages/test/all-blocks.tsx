import { Columns } from '@aery/ui/components/blocks/columns';
import { Cta } from '@aery/ui/components/blocks/cta';
import { Details } from '@aery/ui/components/blocks/details';
import { Figure } from '@aery/ui/components/blocks/figure';
import { Highlight } from '@aery/ui/components/blocks/highlight';
import { Kpi } from '@aery/ui/components/blocks/kpi-card';
import { Metrics } from '@aery/ui/components/blocks/metrics';
import { Preamble } from '@aery/ui/components/blocks/preamble';
import { ProductPick } from '@aery/ui/components/blocks/product-pick';
import { ProsCons } from '@aery/ui/components/blocks/proscons';
import { Resource } from '@aery/ui/components/blocks/resources';
import { Score } from '@aery/ui/components/blocks/score';
import { ScoreGroup } from '@aery/ui/components/blocks/score-group';
import { Snapshot } from '@aery/ui/components/blocks/snapshot';

export default function AllBlocksPage() {
  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-4xl px-8 py-12 prose prose-sm">
        <h1 className="text-4xl font-bold mb-8">All Blocks Showcase</h1>
        <p className="text-muted-foreground mb-20">
          A comprehensive display of every block component and variant available in the system.
        </p>

        {/* Preamble */}
        <section className="mb-24 pb-16 border-b-2">
          <h2 className="text-3xl font-bold mb-10 pb-4 border-b-4 border-black">Preamble</h2>

          <div className="mb-16 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">Minimal (title only)</h3>
            <Preamble title="Your Marketing Assessment Results" />
          </div>

          <div className="mb-16 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">With subtitle</h3>
            <Preamble
              title="Your Marketing Assessment Results"
              subtitle="Based on your responses about team size, current tools, and growth goals"
            />
          </div>

          <div className="mb-16 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">Full (with eyebrow)</h3>
            <Preamble
              eyebrow="Q4 2024 Report"
              title="Your Marketing Assessment Results"
              subtitle="Based on your responses about team size, current tools, and growth goals"
            />
          </div>

          <div className="mb-0 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">With image</h3>
            <Preamble
              title="Your Marketing Assessment Results"
              subtitle="Complete visual analysis"
              image="https://images.unsplash.com/photo-1551434678-e076c223a692?w=800&h=400&fit=crop"
              imageAlt="Marketing dashboard"
            />
          </div>
        </section>

        {/* Snapshot */}
        <section className="mb-24 pb-16 border-b-2">
          <h2 className="text-3xl font-bold mb-10 pb-4 border-b-4 border-black">Snapshot</h2>

          <div className="mb-16 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">Default (with TL;DR title)</h3>
            <Snapshot>
              You have a solid foundation for marketing automation, but you're doing a lot of manual
              work that could be automated. Your biggest opportunity is lead qualification.
            </Snapshot>
          </div>

          <div className="mb-16 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">With custom badge</h3>
            <Snapshot badge="Executive Summary">
              You have a solid foundation for marketing automation, but you're doing a lot of manual
              work that could be automated. Your biggest opportunity is lead qualification.
            </Snapshot>
          </div>

          <div className="mb-0 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">With custom title</h3>
            <Snapshot title="Key Findings" badge="Summary">
              Your team has strong lead capture fundamentals with a 42% form completion rate, but
              you're leaving qualified leads on the table.
            </Snapshot>
          </div>
        </section>

        {/* Highlight */}
        <section className="mb-24 pb-16 border-b-2">
          <h2 className="text-3xl font-bold mb-10 pb-4 border-b-4 border-black">Highlight</h2>

          <div className="mb-16 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">Variant: neutral (default)</h3>
            <Highlight variant="neutral" title="Important Information" badge="Note">
              This is standard information that needs emphasis but isn't categorized as success,
              warning, or error.
            </Highlight>
          </div>

          <div className="mb-16 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">Variant: success</h3>
            <Highlight variant="success" title="Quick Win Identified" badge="High Impact">
              Your CRM integration is already in place. You can deploy AI-powered lead scoring this
              week with minimal technical lift.
            </Highlight>
          </div>

          <div className="mb-16 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">Variant: warning</h3>
            <Highlight variant="warning" title="Risk to Address" badge="Moderate Priority">
              Without personalized follow-up, 60% of quiz completers disengage within 48 hours.
              Competitors using dynamic results see 3x higher engagement.
            </Highlight>
          </div>

          <div className="mb-0 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">Variant: destructive</h3>
            <Highlight variant="destructive" title="Critical Issue Found" badge="Urgent">
              Your current process has a significant security vulnerability that needs immediate
              attention.
            </Highlight>
          </div>
        </section>

        {/* Score */}
        <section className="mb-24 pb-16 border-b-2">
          <h2 className="text-3xl font-bold mb-10 pb-4 border-b-4 border-black">Score</h2>

          <div className="mb-8 pb-4">
            <h3 className="text-2xl font-semibold mb-8 text-gray-900">Variant: Ring</h3>

            <div className="mb-12 p-8 bg-blue-50 rounded-xl border-2 border-blue-200">
              <h4 className="text-lg font-medium mb-4 text-gray-700">Ring - High band</h4>
              <Score
                value={85}
                label="Lead Capture"
                band="High"
                hint="Excellent foundation"
                variant="ring"
              />
            </div>

            <div className="mb-12 p-8 bg-blue-50 rounded-xl border-2 border-blue-200">
              <h4 className="text-lg font-medium mb-4 text-gray-700">Ring - Intermediate band</h4>
              <Score
                value={72}
                label="Infrastructure"
                band="Intermediate"
                hint="Ready to scale"
                variant="ring"
              />
            </div>

            <div className="mb-0 p-8 bg-blue-50 rounded-xl border-2 border-blue-200">
              <h4 className="text-lg font-medium mb-4 text-gray-700">Ring - Low band</h4>
              <Score
                value={45}
                label="Personalization"
                band="Low"
                hint="Needs improvement"
                variant="ring"
              />
            </div>
          </div>

          <div className="mb-8 pb-4">
            <h3 className="text-2xl font-semibold mb-8 text-gray-900">Variant: Bar</h3>

            <div className="mb-12 p-8 bg-green-50 rounded-xl border-2 border-green-200">
              <h4 className="text-lg font-medium mb-4 text-gray-700">Bar - High band</h4>
              <Score
                value={91}
                label="Analytics"
                band="High"
                hint="Data-driven culture"
                variant="bar"
              />
            </div>

            <div className="mb-12 p-8 bg-green-50 rounded-xl border-2 border-green-200">
              <h4 className="text-lg font-medium mb-4 text-gray-700">Bar - Intermediate band</h4>
              <Score
                value={68}
                label="Team Capability"
                band="Intermediate"
                hint="Growing expertise"
                variant="bar"
              />
            </div>

            <div className="mb-0 p-8 bg-green-50 rounded-xl border-2 border-green-200">
              <h4 className="text-lg font-medium mb-4 text-gray-700">Bar - Low band</h4>
              <Score
                value={38}
                label="Automation"
                band="Low"
                hint="Manual processes"
                variant="bar"
              />
            </div>
          </div>

          <div className="mb-0 pb-0">
            <h3 className="text-2xl font-semibold mb-8 text-gray-900">
              Variant: Tile (Letter Grade)
            </h3>

            <div className="mb-12 p-8 bg-purple-50 rounded-xl border-2 border-purple-200">
              <h4 className="text-lg font-medium mb-4 text-gray-700">Tile - High band (A+)</h4>
              <Score
                value={95}
                label="Customer Satisfaction"
                band="High"
                hint="Top performer"
                variant="tile"
              />
            </div>

            <div className="mb-12 p-8 bg-purple-50 rounded-xl border-2 border-purple-200">
              <h4 className="text-lg font-medium mb-4 text-gray-700">
                Tile - Intermediate band (B)
              </h4>
              <Score
                value={75}
                label="Process Quality"
                band="Intermediate"
                hint="Good performance"
                variant="tile"
              />
            </div>

            <div className="mb-0 p-8 bg-purple-50 rounded-xl border-2 border-purple-200">
              <h4 className="text-lg font-medium mb-4 text-gray-700">Tile - Low band (D)</h4>
              <Score
                value={55}
                label="Response Time"
                band="Low"
                hint="Needs attention"
                variant="tile"
              />
            </div>
          </div>
        </section>

        {/* ScoreGroup */}
        <section className="mb-24 pb-16 border-b-2">
          <h2 className="text-3xl font-bold mb-10 pb-4 border-b-4 border-black">ScoreGroup</h2>

          <div className="mb-0 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">
              With multiple scores (mixed variants)
            </h3>
            <ScoreGroup title="Readiness Assessment">
              <Score
                value={85}
                label="Lead Capture"
                band="High"
                hint="Excellent foundation"
                variant="ring"
              />
              <Score
                value={72}
                label="Infrastructure"
                band="Intermediate"
                hint="Ready to scale"
                variant="ring"
              />
              <Score
                value={58}
                label="Personalization"
                band="Low"
                hint="Biggest opportunity"
                variant="bar"
              />
              <Score value={91} label="Analytics" band="High" hint="Data-driven" variant="bar" />
            </ScoreGroup>
          </div>
        </section>

        {/* ProductPick */}
        <section className="mb-24 pb-16 border-b-2">
          <h2 className="text-3xl font-bold mb-10 pb-4 border-b-4 border-black">ProductPick</h2>

          <div className="mb-16 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">
              Variant: compact (default) with image
            </h3>
            <ProductPick
              variant="compact"
              title="Professional Plan"
              subtitle="Best for growing teams"
              description="Everything you need to scale your marketing automation with advanced features and priority support."
              badge="Recommended"
              image="https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=200&h=200&fit=crop"
              href="https://example.com"
            />
          </div>

          <div className="mb-16 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">Variant: hero with image</h3>
            <ProductPick
              variant="hero"
              title="Enterprise Plan"
              subtitle="For large organizations"
              description="Custom solutions with dedicated support, advanced integrations, and unlimited team members."
              badge="Your Match"
              image="https://images.unsplash.com/photo-1551434678-e076c223a692?w=800&h=320&fit=crop"
              imageMaxHeight={320}
              href="https://example.com"
            />
          </div>

          <div className="mb-16 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">
              Variant: hero with smaller image height
            </h3>
            <ProductPick
              variant="hero"
              title="Starter Plan"
              subtitle="Perfect for small teams"
              description="All the essentials to get started with marketing automation and lead generation."
              badge="Best Value"
              image="https://images.unsplash.com/photo-1551434678-e076c223a692?w=800&h=320&fit=crop"
              imageMaxHeight={280}
              href="https://example.com"
            />
          </div>

          <div className="mb-0 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">Variant: simple (no image)</h3>
            <ProductPick
              variant="simple"
              title="Basic Plan"
              subtitle="Great for individuals"
              description="Core features at an affordable price point."
              badge="Popular"
              href="https://example.com"
            />
          </div>
        </section>

        {/* Cta */}
        <section className="mb-24 pb-16 border-b-2">
          <h2 className="text-3xl font-bold mb-10 pb-4 border-b-4 border-black">Cta</h2>

          <div className="mb-16 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">Primary button only</h3>
            <Cta label="Start Free Trial" href="https://example.com/trial">
              Get full access to all features. No credit card required.
            </Cta>
          </div>

          <div className="mb-16 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">
              Primary + Secondary buttons
            </h3>
            <Cta
              label="Start Free Trial"
              href="https://example.com/trial"
              secondaryLabel="Schedule Demo"
              secondaryHref="https://example.com/demo"
            >
              Try all features in a sandboxed environment. Deploy your first quiz in under 30
              minutes.
            </Cta>
          </div>

          <div className="mb-0 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">Without description</h3>
            <Cta label="Get Started" href="https://example.com" />
          </div>
        </section>

        {/* Resources */}
        <section className="mb-24 pb-16 border-b-2">
          <h2 className="text-3xl font-bold mb-10 pb-4 border-b-4 border-black">Resources</h2>

          <div className="mb-0 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <Resource
              title="Recommended Resources"
              description="Here is some reading for you"
              url="https://google.com"
            />
          </div>
        </section>

        {/* ProsCons */}
        <section className="mb-24 pb-16 border-b-2">
          <h2 className="text-3xl font-bold mb-10 pb-4 border-b-4 border-black">ProsCons</h2>

          <div className="mb-16 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">With title</h3>
            <ProsCons title="Marketing Automation Platform">
              <div>
                <ul>
                  <li>Easy to set up and use</li>
                  <li>Excellent CRM integrations</li>
                  <li>Responsive customer support</li>
                  <li>Regular feature updates</li>
                </ul>
              </div>
              <div>
                <ul>
                  <li>Limited customization options</li>
                  <li>Higher price point than competitors</li>
                  <li>Learning curve for advanced features</li>
                </ul>
              </div>
            </ProsCons>
          </div>

          <div className="mb-0 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">Without title</h3>
            <ProsCons>
              <div>
                <ul>
                  <li>Fast implementation</li>
                  <li>Great analytics</li>
                  <li>Mobile-friendly</li>
                </ul>
              </div>
              <div>
                <ul>
                  <li>Requires technical knowledge</li>
                  <li>No offline mode</li>
                </ul>
              </div>
            </ProsCons>
          </div>
        </section>

        {/* Figure */}
        <section className="mb-24 pb-16 border-b-2">
          <h2 className="text-3xl font-bold mb-10 pb-4 border-b-4 border-black">Figure</h2>

          <div className="mb-16 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">With caption</h3>
            <Figure
              src="https://images.unsplash.com/photo-1551434678-e076c223a692?w=800&h=400&fit=crop"
              caption="Marketing dashboard showing key performance metrics"
              alt="Dashboard screenshot"
            />
          </div>

          <div className="mb-0 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">Without caption</h3>
            <Figure
              src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&h=400&fit=crop"
              alt="Analytics overview"
            />
          </div>
        </section>

        {/* Details */}
        <section className="mb-24 pb-16 border-b-2">
          <h2 className="text-3xl font-bold mb-10 pb-4 border-b-4 border-black">Details</h2>

          <div className="mb-16 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">Closed by default</h3>
            <Details title="How is this score calculated?" open={false}>
              <p>
                The score is calculated based on multiple factors including response time,
                completion rate, data quality, and team engagement metrics. Each factor is weighted
                according to industry best practices.
              </p>
            </Details>
          </div>

          <div className="mb-0 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">
              Open by default with description
            </h3>
            <Details
              title="Technical Requirements"
              description="System prerequisites and dependencies"
              open={true}
            >
              <ul>
                <li>Modern web browser (Chrome, Firefox, Safari, or Edge)</li>
                <li>JavaScript enabled</li>
                <li>Minimum screen resolution: 1024x768</li>
                <li>Stable internet connection recommended</li>
              </ul>
            </Details>
          </div>
        </section>

        {/* Columns */}
        <section className="mb-24 pb-16 border-b-2">
          <h2 className="text-3xl font-bold mb-10 pb-4 border-b-4 border-black">Columns</h2>

          <div className="mb-16 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">Layout: two columns</h3>
            <Columns layout="two" title="Feature Comparison">
              <div className="rounded-lg border p-4">
                <h4 className="font-semibold mb-2">Column 1</h4>
                <p>Content for the first column</p>
              </div>
              <div className="rounded-lg border p-4">
                <h4 className="font-semibold mb-2">Column 2</h4>
                <p>Content for the second column</p>
              </div>
            </Columns>
          </div>

          <div className="mb-0 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">Layout: three columns</h3>
            <Columns layout="three">
              <div className="rounded-lg border p-4">
                <h4 className="font-semibold mb-2">Column 1</h4>
                <p>First column content</p>
              </div>
              <div className="rounded-lg border p-4">
                <h4 className="font-semibold mb-2">Column 2</h4>
                <p>Second column content</p>
              </div>
              <div className="rounded-lg border p-4">
                <h4 className="font-semibold mb-2">Column 3</h4>
                <p>Third column content</p>
              </div>
            </Columns>
          </div>
        </section>

        {/* Metrics */}
        <section className="mb-24 pb-16 border-b-2">
          <h2 className="text-3xl font-bold mb-10 pb-4 border-b-4 border-black">Metrics</h2>

          <div className="mb-0 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">With KPI cards</h3>
            <Metrics title="Key Performance Indicators">
              <Kpi label="Conversion Rate" value="42%" hint="Up from 35% last month" />
              <Kpi label="Total Leads" value="1,247" delta="+18%" />
              <Kpi label="Avg Response Time" value="2.3h" hint="Within SLA" />
            </Metrics>
          </div>
        </section>

        {/* Kpi */}
        <section className="mb-24 pb-16 border-b-2">
          <h2 className="text-3xl font-bold mb-10 pb-4 border-b-4 border-black">Kpi</h2>

          <div className="mb-16 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">With delta</h3>
            <Kpi
              label="Monthly Revenue"
              value="$52,400"
              delta="+12%"
              hint="Compared to last month"
            />
          </div>

          <div className="mb-16 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">With hint only</h3>
            <Kpi label="Active Users" value="3,482" hint="Last 30 days" />
          </div>

          <div className="mb-0 p-8 bg-gray-50 rounded-xl border-2 border-gray-200">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">Minimal</h3>
            <Kpi label="Completion Rate" value="87%" />
          </div>
        </section>

        <div className="mt-20 pt-12 border-t-2 text-center text-muted-foreground">
          <p className="text-lg">End of blocks showcase</p>
        </div>
      </div>
    </div>
  );
}
