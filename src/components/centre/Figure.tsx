// One number with its name, on the centre manager's page.
import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export const Figure = ({ label, value, icon: Icon, tone }: { label: string; value: number | string; icon: LucideIcon; tone: string }) => (
  <Card>
    <CardContent className="flex items-center justify-between p-4">
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className={`mt-1 text-2xl font-bold ${tone}`}>{value}</p>
      </div>
      <Icon className={`ml-2 h-5 w-5 shrink-0 ${tone}`} aria-hidden="true" />
    </CardContent>
  </Card>
);
