import { cn } from '@rahat-ui/shadcn/src';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@rahat-ui/shadcn/src/components/ui/tooltip';
import { useRef, useState } from 'react';

interface TruncatedCellProps {
  text: string;
  maxLength?: number;
  truncateByWidth?: boolean;
  className?: string;
}

export function TruncatedCell({
  text,
  maxLength = 20,
  truncateByWidth = false,
  className = '',
}: TruncatedCellProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [isClipped, setIsClipped] = useState(false);

  if (!text) return null;

  const isShortened = !truncateByWidth && text.length > maxLength;
  const measure = () => {
    const el = ref.current;
    const clipped = !!el && el.scrollWidth > el.clientWidth;
    setIsClipped(clipped);
    return isShortened || clipped;
  };

  return (
    <TooltipProvider>
      <Tooltip open={open} onOpenChange={(next) => setOpen(next && measure())}>
        <TooltipTrigger asChild>
          <span
            ref={ref}
            onPointerEnter={measure}
            className={cn(
              'block truncate',
              (isShortened || isClipped) && 'cursor-pointer',
              className,
            )}
          >
            {isShortened ? `${text.slice(0, maxLength)}...` : text}
          </span>
        </TooltipTrigger>
        <TooltipContent
          className={cn(
            'rounded-sm',
            truncateByWidth ? 'max-w-[400px]' : 'max-w-[200px]',
          )}
        >
          <p className="whitespace-pre-line [overflow-wrap:anywhere] text-[clamp(10px,0.9vw,14px)] font-normal leading-snug">
            {text}
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
