import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Keyboard } from 'lucide-react';
import { useTranslation } from 'react-i18next';

// description and category are keys under common:shortcuts
interface Shortcut {
  keys: string[];
  description: string;
  category: string;
}

const shortcuts: Shortcut[] = [
  { keys: ['Ctrl', 'K'], description: 'search', category: 'navigation' },
  { keys: ['Ctrl', 'N'], description: 'newRequest', category: 'navigation' },
  { keys: ['Ctrl', '/'], description: 'help', category: 'general' },
  { keys: ['Esc'], description: 'close', category: 'general' },
];

interface KeyboardShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function KeyboardShortcutsDialog({ open, onOpenChange }: KeyboardShortcutsDialogProps) {
  const { t } = useTranslation('common');
  const categories = [...new Set(shortcuts.map((s) => s.category))];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="h-5 w-5" />
            {t('common:shortcuts.title')}
          </DialogTitle>
          <DialogDescription>
            {t('common:shortcuts.intro')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {categories.map((category) => (
            <div key={category}>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                {t(`common:shortcuts.${category}`)}
              </p>
              <div className="space-y-2">
                {shortcuts
                  .filter((s) => s.category === category)
                  .map((shortcut) => (
                    <div
                      key={shortcut.description}
                      className="flex items-center justify-between py-1.5"
                    >
                      <span className="text-sm">{t(`common:shortcuts.${shortcut.description}`)}</span>
                      <div className="flex items-center gap-1">
                        {shortcut.keys.map((key) => (
                          <Badge
                            key={key}
                            variant="outline"
                            className="font-mono text-xs px-2 py-0.5"
                          >
                            {key}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
