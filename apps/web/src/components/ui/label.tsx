'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

function Label({
  className,
  ...props
}: React.ComponentProps<'label'>) {
  return (
    <label
      data-slot="label"
      className={cn(
        'select-none text-sm font-medium leading-snug peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
        className,
      )}
      {...props}
    />
  );
}

export { Label };
