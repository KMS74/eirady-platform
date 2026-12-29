'use client';

import * as React from 'react';
import type { SupportedLocale } from '@eirady/shared';
import {
  AlertTriangle,
  Download,
  Loader2,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import {
  useCancelAccountDeletion,
  useCurrentUser,
  useRequestAccountDeletion,
} from '@/features/auth/hooks';
import { API_BASE_URL } from '@/lib/api/client';
import { localizeApiError } from '@/lib/api/error-messages';

export function PrivacySettings() {
  const t = useTranslations('settings.privacy');
  const locale = useLocale() as SupportedLocale;
  const { data: user } = useCurrentUser();
  const requestDeletionMutation = useRequestAccountDeletion();
  const cancelDeletionMutation = useCancelAccountDeletion();

  const [exporting, setExporting] = React.useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [confirmation, setConfirmation] = React.useState('');

  const handleExportZip = async () => {
    setExporting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/account/export`, {
        method: 'GET',
        credentials: 'include',
      });
      if (!response.ok) {
        throw new Error(t('exportFailed'));
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const stamp = new Date().toISOString().slice(0, 10);
      a.download = `eirady-account-export-${stamp}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success(t('exportSuccess'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    } finally {
      setExporting(false);
    }
  };

  const handleConfirmDeletion = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await requestDeletionMutation.mutateAsync({
        currentPassword,
        confirmation,
      });
      setDeleteDialogOpen(false);
      setCurrentPassword('');
      setConfirmation('');
      toast.success(t('deletionScheduledToast'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleCancelDeletion = async () => {
    try {
      await cancelDeletionMutation.mutateAsync();
      toast.success(t('deletionCanceledToast'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const scheduledDate = user?.deletionScheduledAt
    ? new Date(user.deletionScheduledAt).toLocaleDateString(
        locale === 'ar' ? 'ar-EG' : 'en-US',
        { year: 'numeric', month: 'long', day: 'numeric' },
      )
    : null;

  return (
    <div className="space-y-6">
      {/* Full Data Export Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-lg">
            <Download className="h-5 w-5 text-brand" />
            <span>{t('exportTitle')}</span>
          </CardTitle>
          <CardDescription>{t('exportDescription')}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-muted-foreground">
            {t('exportIncludes')}
          </p>
          <Button
            type="button"
            variant="outline"
            className="w-full shrink-0 sm:w-auto"
            disabled={exporting}
            onClick={() => void handleExportZip()}
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>{exporting ? t('exporting') : t('exportButton')}</span>
          </Button>
        </CardContent>
      </Card>

      {/* Danger Zone: Account Deletion */}
      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-lg text-destructive">
            <AlertTriangle className="h-5 w-5" />
            <span>{t('dangerTitle')}</span>
          </CardTitle>
          <CardDescription>{t('dangerDescription')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {scheduledDate ? (
            <div className="space-y-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4">
              <p className="text-sm font-semibold text-destructive">
                {t('pendingTitle', { date: scheduledDate })}
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {t('pendingDescription')}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
                disabled={cancelDeletionMutation.isPending}
                onClick={() => void handleCancelDeletion()}
              >
                {cancelDeletionMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RotateCcw className="h-4 w-4" />
                )}
                <span>{t('cancelDeletionButton')}</span>
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-muted-foreground">
                {t('deletionNotice')}
              </p>
              <Button
                type="button"
                variant="destructive"
                className="w-full shrink-0 sm:w-auto"
                onClick={() => setDeleteDialogOpen(true)}
              >
                <Trash2 className="h-4 w-4" />
                <span>{t('scheduleDeletionButton')}</span>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive">
              {t('dialogTitle')}
            </DialogTitle>
            <DialogDescription>{t('dialogDescription')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmDeletion} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="delete-current-password">
                {t('passwordLabel')}
              </Label>
              <PasswordInput
                id="delete-current-password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="delete-confirmation">
                {t('confirmationLabel')}
              </Label>
              <Input
                id="delete-confirmation"
                dir="ltr"
                required
                placeholder="DELETE"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
              />
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => setDeleteDialogOpen(false)}
              >
                {t('cancelAction')}
              </Button>
              <Button
                type="submit"
                variant="destructive"
                className="w-full sm:w-auto"
                disabled={
                  requestDeletionMutation.isPending ||
                  !currentPassword ||
                  !confirmation
                }
              >
                {requestDeletionMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                <span>{t('confirmDeletionButton')}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
