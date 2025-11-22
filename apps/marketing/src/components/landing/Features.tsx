import { motion } from 'framer-motion';
import { BarChart3, CheckCircle, RefreshCw, WandSparkles, Zap } from 'lucide-react';
import { cn } from '../../lib/utils';
import {
  FeatureAnalytics,
  FeatureLeadQual,
  FeatureQuizGen,
  FeatureReport,
  FeatureSync,
} from './BentoGraphics';

const features = [
  {
    title: 'AI Quiz That Builds Itself',
    description:
      'No more staring at blank pages. Just enter your URL, and have a working quiz in 90 seconds.',
    icon: WandSparkles,
    className: 'md:col-span-3',
    color: 'bg-blue-50 text-blue-600',
    gradient: 'from-blue-50 to-transparent',
    graphic: FeatureQuizGen,
  },
  {
    title: 'Personalized Report for Every Visitor',
    description:
      'Deliver instant value to your prospects. Every quiz taker gets a unique, personalized, AI-generated report full of insights.',
    icon: Zap,
    className: 'md:col-span-3',
    color: 'bg-purple-50 text-purple-600',
    gradient: 'from-purple-50 to-transparent',
    graphic: FeatureReport,
  },
  {
    title: 'Automatic Lead Qualification',
    description:
      'Identify your best leads instantly. Aery automatically scores every response to prioritize your hottest prospects.',
    icon: CheckCircle,
    className: 'md:col-span-2',
    color: 'bg-emerald-50 text-emerald-600',
    gradient: 'from-emerald-50 to-transparent',
    graphic: FeatureLeadQual,
  },
  {
    title: 'Advanced Analytics',
    description:
      'Use our analytics platform to assess your ROI, or empower your sales team with our step-by-step session replay feature.',
    icon: BarChart3,
    className: 'md:col-span-2',
    color: 'bg-amber-50 text-amber-600',
    gradient: 'from-amber-50 to-transparent',
    graphic: FeatureAnalytics,
  },
  {
    title: 'Realtime CRM Sync',
    description:
      'Sync qualified leads instantly to your CRM. Aery integrates seamlessly with HubSpot, Pipedrive, and more.',
    icon: RefreshCw,
    className: 'md:col-span-2',
    color: 'bg-pink-50 text-pink-600',
    gradient: 'from-pink-50 to-transparent',
    graphic: FeatureSync,
  },
];

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.3,
    },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export function Features() {
  return (
    <section id="features" className="py-32 md:py-40 bg-slate-50/50 overflow-hidden">
      <div className="container mx-auto px-6">
        <div className="text-center max-w-4xl mx-auto mb-24">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-8 md:mb-10 tracking-tight">
            Cutting-edge features to unlock your workflow
          </h2>
          <p className="text-lg text-slate-600 leading-relaxed">
            Aery is more than just a form builder.
            <br className="hidden md:block" />
            It's a complete CRO engine designed to qualify and convert your B2B traffic.
          </p>
        </div>

        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-100px' }}
          className="grid grid-cols-1 md:grid-cols-6 gap-6 md:gap-8"
        >
          {features.map(feature => (
            <motion.div
              key={feature.title}
              variants={item}
              className={cn(
                'group relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-8 transition-all duration-500 hover:shadow-xl hover:-translate-y-1',
                feature.className
              )}
            >
              {/* Abstract UI Placeholder */}
              <div className="w-full h-52 bg-slate-50/50 rounded-2xl mb-8 border border-slate-100 relative overflow-hidden group-hover:border-slate-200/80 transition-colors">
                <feature.graphic />
              </div>

              <div
                className={cn(
                  'w-12 h-12 rounded-xl flex items-center justify-center mb-6 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3',
                  feature.color
                )}
              >
                <feature.icon className="w-6 h-6" />
              </div>

              <h3 className="text-xl font-bold text-slate-900 mb-3 tracking-tight">
                {feature.title}
              </h3>
              <p className="text-slate-600 leading-relaxed">{feature.description}</p>

              {/* Decorative gradient blob on hover */}
              <div
                className={cn(
                  'absolute -right-10 -bottom-10 w-64 h-64 rounded-full blur-3xl opacity-0 group-hover:opacity-10 transition-opacity duration-500 -z-10',
                  feature.color.split(' ')[0] ?? '' // simple reuse of bg color
                )}
              />
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
