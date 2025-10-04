'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { siteConfig } from '@/lib/config';
import { cn } from '@/lib/utils';
import { Marquee } from '@/components/ui/marquee';
import { motion, useInView } from '@/lib/motion';
import {
  BarChart,
  ChevronRight,
  File,
  Globe,
  HeartHandshake,
  Rss,
  Shield,
} from 'lucide-react';

type Tile = {
  icon: ReactNode;
  bg: ReactNode;
};

const tiles: ReadonlyArray<Tile> = [
  {
    icon: <HeartHandshake className="size-full" />,
    bg: (
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-1/2 w-1/2 -translate-x-1/2 -translate-y-1/2 overflow-visible rounded-full bg-gradient-to-r from-orange-600 via-rose-600 to-violet-600 opacity-70 blur-[20px] filter" />
    ),
  },
  {
    icon: <Globe className="size-full" />,
    bg: (
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-1/2 w-1/2 -translate-x-1/2 -translate-y-1/2 overflow-visible rounded-full bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-500 opacity-70 blur-[20px] filter" />
    ),
  },
  {
    icon: <File className="size-full" />,
    bg: (
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-1/2 w-1/2 -translate-x-1/2 -translate-y-1/2 overflow-visible rounded-full bg-gradient-to-r from-green-500 via-teal-500 to-emerald-600 opacity-70 blur-[20px] filter" />
    ),
  },
  {
    icon: <Shield className="size-full" />,
    bg: (
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-1/2 w-1/2 -translate-x-1/2 -translate-y-1/2 overflow-visible rounded-full bg-gradient-to-r from-yellow-400 via-orange-500 to-yellow-600 opacity-70 blur-[20px] filter" />
    ),
  },
  {
    icon: <Rss className="size-full" />,
    bg: (
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-1/2 w-1/2 -translate-x-1/2 -translate-y-1/2 overflow-visible rounded-full bg-gradient-to-r from-orange-600 via-rose-600 to-violet-600 opacity-70 blur-[20px] filter" />
    ),
  },
  {
    icon: <BarChart className="size-full" />,
    bg: (
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-1/2 w-1/2 -translate-x-1/2 -translate-y-1/2 overflow-visible rounded-full bg-gradient-to-r from-gray-600 via-gray-500 to-gray-400 opacity-70 blur-[20px] filter" />
    ),
  },
];

function shuffleArray<T>(array: ReadonlyArray<T>): T[] {
  const arr = [...array];
  let currentIndex = arr.length - 1;
  while (currentIndex > 0) {
    const randomIndex = Math.floor(Math.random() * (currentIndex + 1));
    const current = arr[currentIndex] as T;
    const random = arr[randomIndex] as T;
    arr[currentIndex] = random;
    arr[randomIndex] = current;
    currentIndex--;
  }
  return arr;
}

function Card(card: Tile) {
  const id = useId();
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true });
  const delayRef = useRef(Math.random() * 2);

  return (
    <motion.div
      key={id}
      ref={ref}
      initial={{ opacity: 0 }}
      animate={{ opacity: inView ? 1 : 0 }}
      transition={{ delay: delayRef.current, ease: 'easeOut', duration: 1 }}
      className={cn(
        'relative size-20 overflow-hidden rounded-2xl border p-4',
        'bg-white [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)]',
        'transform-gpu dark:bg-transparent dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] dark:[border:1px_solid_rgba(255,255,255,.1)]'
      )}
    >
      {card.icon}
      {card.bg}
    </motion.div>
  );
}

export function CTASection() {
  const { ctaSection } = siteConfig;
  const [randomTiles1, setRandomTiles1] = useState<Array<Tile>>([]);
  const [randomTiles2, setRandomTiles2] = useState<Array<Tile>>([]);
  const [randomTiles3, setRandomTiles3] = useState<Array<Tile>>([]);
  const [randomTiles4, setRandomTiles4] = useState<Array<Tile>>([]);

  useEffect(() => {
    setRandomTiles1(shuffleArray(tiles));
    setRandomTiles2(shuffleArray(tiles));
    setRandomTiles3(shuffleArray(tiles));
    setRandomTiles4(shuffleArray(tiles));
  }, []);

  return (
    <section
      id="cta"
      className="flex w-full flex-col items-center justify-center"
    >
      <div className="w-full py-14">
        <div className="container flex w-full flex-col items-center justify-center p-4">
          <div className="relative flex w-full max-w-[1000px] flex-col items-center justify-center overflow-hidden rounded-[2rem] border">
            <Marquee
              reverse
              className="-delay-[200ms] [--duration:20s]"
              repeat={4}
            >
              {randomTiles1.map((t, idx) => (
                <Card key={`m1-${idx}`} {...t} />
              ))}
            </Marquee>
            <Marquee reverse className="[--duration:30s]" repeat={4}>
              {randomTiles2.map((t, idx) => (
                <Card key={`m2-${idx}`} {...t} />
              ))}
            </Marquee>
            <Marquee
              reverse
              className="-delay-[200ms] [--duration:20s]"
              repeat={4}
            >
              {randomTiles3.map((t, idx) => (
                <Card key={`m3-${idx}`} {...t} />
              ))}
            </Marquee>
            <Marquee reverse className="[--duration:30s]" repeat={4}>
              {randomTiles4.map((t, idx) => (
                <Card key={`m4-${idx}`} {...t} />
              ))}
            </Marquee>

            <div className="absolute z-10">
              <div className="mx-auto size-24 rounded-[2rem] border bg-white/10 p-3 shadow-2xl backdrop-blur-md lg:size-32 dark:bg-black/10">
                <HeartHandshake className="mx-auto size-16 text-black lg:size-24 dark:text-white" />
              </div>
              <div className="text-primary z-10 mt-4 flex flex-col items-center text-center">
                <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
                  {ctaSection.title}
                </h2>
                <Link
                  href={ctaSection.button.href}
                  prefetch={false}
                  className={cn(
                    'group mt-4 inline-flex items-center justify-center rounded-[2rem] border px-6 py-2 text-sm font-semibold',
                    'bg-primary text-primary-foreground hover:opacity-90'
                  )}
                >
                  {ctaSection.button.text}
                  <ChevronRight className="ml-1 size-4 transition-all duration-300 ease-out group-hover:translate-x-1" />
                </Link>
                {ctaSection.subtext ? (
                  <span className="text-muted-foreground mt-2 text-xs md:text-sm">
                    {ctaSection.subtext}
                  </span>
                ) : null}
              </div>
              <div className="absolute inset-0 -z-10 rounded-full bg-white opacity-40 blur-xl dark:bg-black" />
            </div>
            <div className="absolute inset-x-0 bottom-0 h-full bg-gradient-to-b from-transparent to-white to-70% dark:to-black" />
          </div>
        </div>
      </div>
    </section>
  );
}
