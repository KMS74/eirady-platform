'use client';

import * as React from 'react';
import { FlaskConical, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { SandboxTestCardBox } from '@/components/billing/sandbox-billing-banner';

export interface SandboxCheckoutConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void | Promise<void>;
  loading?: boolean;
}

export function SandboxCheckoutConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  loading = false,
}: SandboxCheckoutConfirmDialogProps) {
  const tBill = useTranslations('billing');
  const tCommon = useTranslations('common');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader className="space-y-2">
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-200">
            <FlaskConical className="h-3.5 w-3.5" />
            <span>{tBill('sandbox.badge')}</span>
          </div>
          <DialogTitle className="font-display text-lg font-bold">
            {tBill('sandbox.confirmTitle')}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed sm:text-sm">
            {tBill('sandbox.confirmDesc')}
          </DialogDescription>
        </DialogHeader>

        <SandboxTestCardBox compact />

        <DialogFooter className="gap-2 pt-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => onOpenChange(false)}
          >
            {tCommon('cancel')}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={loading}
            onClick={() => void onConfirm()}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            ) : null}
            <span>{tBill('sandbox.confirmContinue')}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
