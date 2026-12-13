// Unit messages and quick replies.
// Part of UnitFieldDashboard (../UnitFieldDashboard.tsx).
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TabsContent } from '@/components/ui/tabs';
import { Radio, MessageSquare, Send } from 'lucide-react';
import type { UnitFieldDashboardContext } from './useUnitFieldDashboard';

export const CommunicationsTab = ({ field }: { field: UnitFieldDashboardContext }) => {
  const {
    acknowledgeMessage,
    quickMessage,
    recentMessages,
    sendQuickMessage,
    sendRadioCode,
    setQuickMessage,
    t,
    unreadCount,
  } = field;
  return (
    <TabsContent value="communication" className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            {t('fieldDashboard.unitCommunications')}
            {unreadCount > 0 && (
              <Badge variant="destructive" className="ml-2 whitespace-nowrap">
                {t('fieldDashboard.unread', { count: unreadCount })}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Recent Messages */}
          <div className="bg-muted/30 rounded-lg p-4 h-64 overflow-y-auto">
            {recentMessages.length === 0 ? (
              <div className="text-sm text-muted-foreground text-center py-8">
                {t('fieldDashboard.noRecentCommunications')}
              </div>
            ) : (
              <div className="space-y-2">
                {recentMessages.slice(0, 8).map((comm) => (
                  <div key={comm.id} className={`text-sm p-3 rounded border-l-4 ${
                    comm.type === 'outgoing' 
                      ? 'bg-primary/10 border-l-primary'
                      : !comm.acknowledged 
                        ? 'bg-accent border-l-accent-foreground font-medium'
                        : 'bg-muted border-l-muted-foreground opacity-75'
                  }`}>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          {comm.is_radio_code && (
                            <Badge variant="secondary" className="text-xs">
                              <Radio className="h-3 w-3 mr-1" />
                              {comm.radio_code}
                            </Badge>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {comm.type === 'outgoing' ? t('fieldDashboard.toDispatch') : t('fieldDashboard.fromDispatch')}
                          </span>
                        </div>
                        <p className="mb-1">{comm.message_content}</p>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">
                            {new Date(comm.timestamp || comm.created_at).toLocaleTimeString()}
                          </span>
                          {comm.type === 'outgoing' && (
                            <span className={`text-xs ${comm.acknowledged ? 'text-green-600' : 'text-yellow-600'}`}>
                              {comm.acknowledged ? t('fieldDashboard.acknowledged') : t('fieldDashboard.pending')}
                            </span>
                          )}
                        </div>
                      </div>
                      {comm.type === 'incoming' && !comm.acknowledged && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 px-2 text-xs ml-2"
                          onClick={() => acknowledgeMessage(comm.id)}
                        >
                          {t('fieldDashboard.ack')}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Send Message */}
            <div className="flex gap-2">
              <input
                type="text"
                placeholder={t('fieldDashboard.sendMessagePlaceholder')}
                value={quickMessage}
                onChange={(e) => setQuickMessage(e.target.value)}
                className="flex-1 px-3 py-2 text-sm border rounded-md"
                onKeyPress={(e) => e.key === 'Enter' && sendQuickMessage()}
              />
              <Button onClick={sendQuickMessage} disabled={!quickMessage.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </div>

          {/* Radio Codes */}
          <div className="space-y-3">
            <h4 className="text-sm font-medium">{t('fieldDashboard.quickRadioCodes')}</h4>
            <div className="grid grid-cols-3 gap-2">
              <Button variant="outline" size="sm" onClick={() => sendRadioCode('10-4', '10-4 Acknowledged')}>
                <Radio className="h-3 w-3 mr-1" />
                10-4
              </Button>
              <Button variant="outline" size="sm" onClick={() => sendRadioCode('10-8', '10-8 In Service')}>
                <Radio className="h-3 w-3 mr-1" />
                10-8
              </Button>
              <Button variant="outline" size="sm" onClick={() => sendRadioCode('10-23', '10-23 Arrived')}>
                <Radio className="h-3 w-3 mr-1" />
                10-23
              </Button>
              <Button variant="outline" size="sm" onClick={() => sendRadioCode('10-24', '10-24 Complete')}>
                <Radio className="h-3 w-3 mr-1" />
                10-24
              </Button>
              <Button variant="outline" size="sm" onClick={() => sendRadioCode('10-20', '10-20 Location Status')}>
                <Radio className="h-3 w-3 mr-1" />
                10-20
              </Button>
              <Button variant="outline" size="sm" onClick={() => sendRadioCode('10-99', '10-99 Emergency!')} className="bg-destructive/10 hover:bg-destructive/20">
                <Radio className="h-3 w-3 mr-1" />
                10-99
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </TabsContent>
  );
};
