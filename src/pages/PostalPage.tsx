import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useSearchParams } from 'react-router-dom';
import { usePostalRole } from '@/hooks/usePostalRole';
import { PostalDashboard } from '@/components/postal';
import { KeyboardShortcutsDialog } from '@/components/KeyboardShortcutsDialog';
import { StaffLayout } from '@/components/staff/StaffLayout';
import { useStaffMenu } from '@/hooks/useStaffMenu';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';

// The postal module inside the ConEG Work layout: the staff menu picks the section (?tab=...).
const PostalPage = () => {
  const { t } = useTranslation('postal');
  const { hasPostalAccess, loading } = usePostalRole();
  const [searchParams] = useSearchParams();
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useKeyboardShortcuts([
    { key: '/', ctrl: true, handler: () => setShortcutsOpen(true), description: 'Show shortcuts', category: 'General' },
  ]);

  // Sections this person may open, from the staff menu; anything else falls back to the first
  const postalItems = useStaffMenu().find((area) => area.key === 'postal')?.items ?? [];
  const current = postalItems.find((item) => item.id === `postal:${searchParams.get('tab')}`) ?? postalItems[0];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground">{t('common:loading')}</p>
      </div>
    );
  }

  if (!hasPostalAccess) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <StaffLayout title={current ? t(current.label) : t('title')} activeItemId={current?.id}>
      <div className="mx-auto w-full max-w-7xl">
        <PostalDashboard tab={current?.id.replace('postal:', '') ?? 'overview'} />
      </div>
      <KeyboardShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </StaffLayout>
  );
};

export default PostalPage;
