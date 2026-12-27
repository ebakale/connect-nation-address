import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Users, Crown, Shield, Award, Star, User, 
  MessageSquare, Activity, 
  Phone, Mail} from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface UnitInfo {
  id: string;
  unit_code: string;
  unit_name: string;
  status: string;
  emergency_unit_members: Array<{
    id: string;
    officer_id: string;
    role: string;
    is_lead: boolean;
    profiles: {
      full_name: string;
      email: string;
      phone?: string;
    };
  }>;
}

interface UnitMemberManagerProps {
  unit: UnitInfo;
  /** Opens the unit's messages (the Communications tab of the unit lead's page) */
  onMessage?: () => void;
}

export const UnitMemberManager: React.FC<UnitMemberManagerProps> = ({ unit, onMessage }) => {
  const { t } = useTranslation('emergency');
  const getRoleIcon = (role: string, isLead: boolean) => {
    if (isLead) {
      return <Crown className="h-4 w-4 text-yellow-600" />;
    }
    
    switch (role) {
      case 'lieutenant': return <Star className="h-4 w-4 text-primary" />;
      case 'sergeant': return <Award className="h-4 w-4 text-green-600" />;
      case 'corporal': return <Shield className="h-4 w-4 text-gold" />;
      case 'senior_officer': return <Activity className="h-4 w-4 text-orange-600" />;
      default: return <User className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const formatRoleTitle = (role: string) => {
    switch (role) {
      case 'lieutenant': return t('unitMemberManager.roles.lieutenant');
      case 'sergeant': return t('unitMemberManager.roles.sergeant');
      case 'corporal': return t('unitMemberManager.roles.corporal');
      case 'senior_officer': return t('unitMemberManager.roles.seniorOfficer');
      default: return t('unitMemberManager.roles.policeOfficer');
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Users className="h-5 w-5" />
            {t('unitMemberManager.title')}
          </CardTitle>
          <CardDescription>
            {t('unitMemberManager.description')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {unit.emergency_unit_members && unit.emergency_unit_members.length > 0 ? (
              [...unit.emergency_unit_members]
                .sort((a, b) => {
                  // Sort: lead first, then by role priority
                  if (a.is_lead && !b.is_lead) return -1;
                  if (!a.is_lead && b.is_lead) return 1;
                  
                  const rolePriority = { lieutenant: 5, sergeant: 4, corporal: 3, senior_officer: 2, officer: 1 };
                  return (rolePriority[b.role as keyof typeof rolePriority] || 1) - 
                         (rolePriority[a.role as keyof typeof rolePriority] || 1);
                })
                .map((member) => (
              <Card key={member.id} className="border-l-4 border-l-primary/20">
                <CardContent className="p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {getRoleIcon(member.role, member.is_lead)}
                      <div>
                        <p className="font-medium">{member.profiles.full_name}</p>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <span>{formatRoleTitle(member.role)}</span>
                          {member.is_lead && (
                            <>
                              <span>•</span>
                              <span className="text-yellow-600 font-medium">{t('unitMemberManager.unitLead')}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Quick Actions */}
                      <div className="flex gap-1">
                        {onMessage && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={onMessage}
                            aria-label={t('communications.unitCommunications')}
                            title={t('communications.unitCommunications')}
                          >
                            <MessageSquare className="h-4 w-4" />
                          </Button>
                        )}
                        
                      </div>
                    </div>
                  </div>

                  {/* Contact Information */}
                  <div className="mt-3 pt-3 border-t">
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      {member.profiles.email && (
                        <div className="flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          {member.profiles.email}
                        </div>
                      )}
                      {member.profiles.phone && (
                        <div className="flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {member.profiles.phone}
                        </div>
                      )}
                    </div>
                  </div>

                </CardContent>
              </Card>
            ))
            ) : (
              <div className="text-center py-8">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">{t('unitMemberManager.noMembers')}</p>
                <p className="text-sm text-muted-foreground">{t('unitMemberManager.contactSupervisor')}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

    </div>
  );
};