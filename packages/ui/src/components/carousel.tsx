import * as React from 'react';
import useEmblaCarousel, {
  type UseEmblaCarouselType,
} from 'embla-carousel-react';
import { cn } from '@aery/ui/lib/utils';

export type CarouselApi = UseEmblaCarouselType[1];
type CarouselOptions = Parameters<typeof useEmblaCarousel>[0];

interface CarouselContextValue {
  api: CarouselApi | null;
  orientation: 'horizontal' | 'vertical';
}

const CarouselContext = React.createContext<CarouselContextValue | null>(null);

const useCarouselContext = () => {
  const context = React.useContext(CarouselContext);
  if (!context) {
    throw new Error('Carousel components must be used within <Carousel>');
  }
  return context;
};

export type CarouselProps = React.ComponentPropsWithoutRef<'div'> & {
  opts?: CarouselOptions;
  orientation?: 'horizontal' | 'vertical';
  setApi?: (api: CarouselApi) => void;
};

const Carousel = React.forwardRef<HTMLDivElement, CarouselProps>(
  (
    { className, opts, orientation = 'horizontal', setApi, children, ...props },
    ref
  ) => {
    const [emblaRef, api] = useEmblaCarousel({
      axis: orientation === 'horizontal' ? 'x' : 'y',
      ...(opts ?? {}),
    });

    React.useEffect(() => {
      if (!api || !setApi) {
        return;
      }
      setApi(api);
    }, [api, setApi]);

    return (
      <CarouselContext.Provider value={{ api, orientation }}>
        <div ref={ref} className={cn('relative', className)} {...props}>
          <div ref={emblaRef} className="-m-2 overflow-hidden">
            <div
              className={cn(
                'flex',
                orientation === 'horizontal' ? '-ml-2' : 'flex-col -mt-2'
              )}
            >
              {children}
            </div>
          </div>
        </div>
      </CarouselContext.Provider>
    );
  }
);
Carousel.displayName = 'Carousel';

export type CarouselContentProps = React.ComponentPropsWithoutRef<'div'>;

const CarouselContent = React.forwardRef<HTMLDivElement, CarouselContentProps>(
  ({ className, ...props }, ref) => {
    const { orientation } = useCarouselContext();

    return (
      <div
        ref={ref}
        className={cn(
          'flex',
          orientation === 'horizontal' ? 'w-full' : 'flex-col',
          className
        )}
        {...props}
      />
    );
  }
);
CarouselContent.displayName = 'CarouselContent';

export type CarouselItemProps = React.ComponentPropsWithoutRef<'div'>;

const CarouselItem = React.forwardRef<HTMLDivElement, CarouselItemProps>(
  ({ className, ...props }, ref) => {
    const { orientation } = useCarouselContext();

    return (
      <div
        ref={ref}
        className={cn(
          'min-w-0 shrink-0 grow-0 basis-full p-2',
          orientation === 'vertical' && 'basis-auto',
          className
        )}
        {...props}
      />
    );
  }
);
CarouselItem.displayName = 'CarouselItem';

export const CarouselPrevious = React.forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<'button'>
>(({ className, children, ...props }, ref) => {
  const { api, orientation } = useCarouselContext();

  const handleClick = React.useCallback(() => {
    api?.scrollPrev();
  }, [api]);

  return (
    <button
      ref={ref}
      type="button"
      className={cn(
        'bg-background text-foreground absolute inset-y-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-50',
        orientation === 'horizontal' ? 'left-2' : 'top-2 rotate-90',
        className
      )}
      onClick={handleClick}
      {...props}
    >
      {children ?? <span className="sr-only">Previous</span>}
    </button>
  );
});
CarouselPrevious.displayName = 'CarouselPrevious';

export const CarouselNext = React.forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<'button'>
>(({ className, children, ...props }, ref) => {
  const { api, orientation } = useCarouselContext();

  const handleClick = React.useCallback(() => {
    api?.scrollNext();
  }, [api]);

  return (
    <button
      ref={ref}
      type="button"
      className={cn(
        'bg-background text-foreground absolute inset-y-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-50',
        orientation === 'horizontal' ? 'right-2' : 'bottom-2 -rotate-90',
        className
      )}
      onClick={handleClick}
      {...props}
    >
      {children ?? <span className="sr-only">Next</span>}
    </button>
  );
});
CarouselNext.displayName = 'CarouselNext';

export { Carousel, CarouselContent, CarouselItem };
