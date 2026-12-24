import React from 'react';
import { Badge } from '@rahat-ui/shadcn/src/components/ui/badge';

type IProps = {
  icon: React.ReactNode;
  title: string;
  hint: string;
  count: string;
};

/** Card header: green icon box, title + hint, count badge */
export default function AccessSectionHeader({
  icon,
  title,
  hint,
  count,
}: IProps) {
  return (
    <div className="flex items-start gap-3 border-b bg-muted/40 p-4">
      <div className="rounded-md border border-green-100 bg-green-50 p-2 dark:border-green-900/40 dark:bg-green-900/20">
        {icon}
      </div>
      <div className="flex-1">
        <p className="font-medium text-sm">{title}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <Badge variant="secondary" className="whitespace-nowrap">
        {count}
      </Badge>
    </div>
  );
}
