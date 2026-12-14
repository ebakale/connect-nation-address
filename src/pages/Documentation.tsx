import React, { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react';
import { SiteLayout, PageHeader } from '@/components/site/SiteLayout';
import { PDFErrorBoundary } from '@/components/ErrorBoundary';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ProcessFlowDiagramPDF from '@/components/ProcessFlowDiagramPDF';
import ProcessFlowDiagramPDFEnglish from '@/components/ProcessFlowDiagramPDFEnglish';
import { FileText, BookOpen, Workflow, Package, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FieldAgentGuide } from '@/components/guides/FieldAgentGuide';
import { VerifierGuide } from '@/components/guides/VerifierGuide';
import { RegistrarGuide } from '@/components/guides/RegistrarGuide';
import { CitizenGuide } from '@/components/guides/CitizenGuide';
import { EmergencyDispatcherGuide } from '@/components/guides/EmergencyDispatcherGuide';
import { PoliceOperatorGuide } from '@/components/guides/PoliceOperatorGuide';
import { PoliceSupervisorGuide } from '@/components/guides/PoliceSupervisorGuide';
import { PoliceAdminGuide } from '@/components/guides/PoliceAdminGuide';
import { CARAdminGuide } from '@/components/guides/CARAdminGuide';
import { NDAAdminGuide } from '@/components/guides/NDAAdminGuide';
import { SystemAdminGuide } from '@/components/guides/SystemAdminGuide';
import { PostalClerkGuide } from '@/components/guides/PostalClerkGuide';
import { PostalDispatcherGuide } from '@/components/guides/PostalDispatcherGuide';
import { PostalAgentGuide } from '@/components/guides/PostalAgentGuide';
import { PostalSupervisorGuide } from '@/components/guides/PostalSupervisorGuide';

// The project PDFs are generated in the browser with jspdf and html2canvas
// (about 1 MB), so they load only when the Downloads tab opens.
const ValuePropositionPDF = lazy(() => import('@/components/ValuePropositionPDF').then(m => ({ default: m.ValuePropositionPDF })));
const StoryboardsPDF = lazy(() => import('@/components/StoryboardsPDF'));
const BusinessModelCanvasPDF = lazy(() => import('@/components/BusinessModelCanvasPDF'));
const BusinessModelCanvasPDFEnglish = lazy(() => import('@/components/BusinessModelCanvasPDFEnglish'));
const FinancialAnalysisPDF = lazy(() => import('@/components/FinancialAnalysisPDF'));
const FinancialAnalysisPDFEnglish = lazy(() => import('@/components/FinancialAnalysisPDFEnglish'));
const FunctionalitiesObjectivesPDF = lazy(() => import('@/components/FunctionalitiesObjectivesPDF'));

const TAB = 'flex items-center gap-2 rounded-none border-b-2 border-transparent px-4 py-3 text-xs font-semibold tracking-[0.1em] uppercase text-slate-600 data-[state=active]:border-site-navy data-[state=active]:text-site-navy data-[state=active]:bg-transparent data-[state=active]:shadow-none';

const Documentation: React.FC = () => {
  const { t } = useTranslation('common');
  return (
    <SiteLayout>
      <PageHeader eyebrow={t('site.docs.eyebrow')} title={t('site.docs.title')} lead={t('site.docs.lead')} />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14 space-y-6">
        <Tabs defaultValue="flows" className="w-full">
          <TabsList className="h-auto w-full justify-start overflow-x-auto rounded-none border-b border-site-line bg-transparent p-0">
            <TabsTrigger value="flows" className={TAB}>
              <Workflow className="h-4 w-4" />
              Process Flows
            </TabsTrigger>
            <TabsTrigger value="technical" className={TAB}>
              <FileText className="h-4 w-4" />
              Technical Docs
            </TabsTrigger>
            <TabsTrigger value="guides" className={TAB}>
              <BookOpen className="h-4 w-4" />
              User Guides
            </TabsTrigger>
            <TabsTrigger value="downloads" className={TAB}>
              <Download className="h-4 w-4" />
              {t('site.docs.downloads')}
            </TabsTrigger>
          </TabsList>

          {/* Process Flow Diagrams */}
          <TabsContent value="flows" className="mt-6">
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Workflow className="h-5 w-5" />
                    Process Flow Diagrams (English)
                  </CardTitle>
                  <CardDescription>
                    Complete workflow documentation for NAR, CAR, Business, Emergency Management, and Postal Delivery - verified against actual implementation (Dec 2025)
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <h4 className="font-semibold">Includes:</h4>
                    <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                      <li><strong>⚠️ Important:</strong> Address requests require Citizen Portal authentication</li>
                      <li>Unified Address Request - Multi-purpose wizard for CAR/NAR/Business</li>
                      <li>NAR Process - Auto-publishing: non-residential → public, residential → private</li>
                      <li>Business Address Registration - Full business workflow</li>
                      <li>CAR Process - Auto-approval via trigger for verified NAR links</li>
                      <li>Emergency Management - Auto-status to 'dispatched' on unit assignment</li>
                      <li><strong>Postal Delivery</strong> - Order creation, assignment, delivery, and proof capture</li>
                      <li>Rejected Items Retention - 6mo archive, 24mo anonymization</li>
                      <li>Map Fallback - OpenStreetMap when Google Maps unavailable</li>
                    </ul>
                  </div>
                  <div className="pt-4">
                    <ProcessFlowDiagramPDFEnglish />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Workflow className="h-5 w-5" />
                    Diagramas de Flujo de Procesos (Español)
                  </CardTitle>
                  <CardDescription>
                    Documentación completa de flujos de trabajo para procesos NAR, CAR, Negocio, Gestión de Emergencias y Entrega Postal en español
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <h4 className="font-semibold">Incluye:</h4>
                    <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                      <li><strong>⚠️ Importante:</strong> Las solicitudes de dirección requieren autenticación en Portal Ciudadano</li>
                      <li>Solicitud Unificada de Direcciones - Asistente multipropósito</li>
                      <li>Proceso NAR - Auto-publicación según tipo de dirección</li>
                      <li>Registro de Direcciones de Negocio</li>
                      <li>Proceso CAR - Repositorio de Direcciones Ciudadanas</li>
                      <li>Proceso de Gestión de Emergencias</li>
                      <li><strong>Entrega Postal</strong> - Creación de órdenes, asignación, entrega y comprobante</li>
                      <li>Política de Retención de Elementos Rechazados</li>
                    </ul>
                  </div>
                  <div className="pt-4">
                    <ProcessFlowDiagramPDF />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Visual Process Flow Diagrams */}
            <div className="grid gap-6 mt-6">
              {/* Unified Address Request Flow - NEW */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-primary">Unified Address Request Flow</CardTitle>
                  <CardDescription>Multi-purpose wizard for CAR declarations, Business registration, and NAR requests</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-2">
                    {[
                      { title: 'START', desc: 'Citizen accesses Unified Address Request from dashboard', icon: '🚀' },
                      { title: 'ADDRESS LOOKUP', desc: 'Search existing address by UAC or create new address request', icon: '🔍' },
                      { title: 'EXISTING FOUND?', desc: 'If UAC found → proceed to declaration; if not → create NAR request first', icon: '❓' },
                      { title: 'REQUEST TYPE', desc: 'Select: Declare as Residence (CAR) or Register Business', icon: '📋' },
                      { title: 'CAR DECLARATION', desc: 'Set as primary/secondary address, select scope (BUILDING/UNIT), occupant type', icon: '🏠' },
                      { title: 'BUSINESS REGISTRATION', desc: 'Enter organization name, category, contacts, services, operating hours', icon: '🏢' },
                      { title: 'AUTO-APPROVAL CHECK', desc: 'CAR: auto-approved if UAC verified; Business: auto-published if non-residential', icon: '🤖' },
                      { title: 'MANUAL REVIEW', desc: 'If not auto-approved, goes to verifier queue', icon: '👁️' },
                      { title: 'END', desc: 'Address declaration/business active in citizen profile', icon: '🎯' }
                    ].map((step, idx) => (
                      <div key={idx}>
                        <div className="flex items-start gap-4 p-3 bg-muted/50 rounded-lg">
                          <div className="text-2xl">{step.icon}</div>
                          <div className="flex-1">
                            <div className="font-semibold text-sm">{step.title}</div>
                            <div className="text-xs text-muted-foreground">{step.desc}</div>
                          </div>
                        </div>
                        {idx < 8 && (
                          <div className="flex justify-center py-1">
                            <div className="text-muted-foreground">↓</div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* NAR Process Diagram - UPDATED */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-primary">NAR Process - National Address Registry</CardTitle>
                  <CardDescription>Complete workflow from field capture to auto-publication</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-2">
                    {[
                      { title: 'START', desc: 'Citizen/Field Agent initiates address request', icon: '🚀' },
                      { title: 'ADDRESS REQUEST', desc: 'Submits via Unified Address Request or Field Agent capture form', icon: '📋' },
                      { title: 'DATA CAPTURE', desc: 'GPS coordinates, photos, justification, documents', icon: '📸' },
                      { title: 'AUTO-VERIFICATION', desc: 'Coordinate validation, photo quality, duplicates (score threshold: 70)', icon: '🤖' },
                      { title: 'FLAGGING', desc: 'System flags for standard or manual review based on score', icon: '🚩' },
                      { title: 'VERIFIER REVIEW', desc: 'Verifier (NAR domain) reviews, sets verified=true', icon: '👁️' },
                      { title: 'UAC GENERATION', desc: 'UAC auto-generated via generate_unified_uac_unique()', icon: '🔢' },
                      { title: 'REGISTRAR APPROVAL', desc: 'Final approval - triggers auto-publishing policy', icon: '✅' },
                      { title: 'AUTO-PUBLISHING', desc: 'Non-residential → public=true; Residential → public=false', icon: '🌐' },
                      { title: 'END', desc: 'Available for emergencies and CAR linking', icon: '🎯' }
                    ].map((step, idx) => (
                      <div key={idx}>
                        <div className="flex items-start gap-4 p-3 bg-muted/50 rounded-lg">
                          <div className="text-2xl">{step.icon}</div>
                          <div className="flex-1">
                            <div className="font-semibold text-sm">{step.title}</div>
                            <div className="text-xs text-muted-foreground">{step.desc}</div>
                          </div>
                        </div>
                        {idx < 9 && (
                          <div className="flex justify-center py-1">
                            <div className="text-muted-foreground">↓</div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="bg-muted p-4 rounded-lg mt-4">
                    <p className="text-sm"><strong>Auto-Publishing Policy:</strong> Non-residential types (business, commercial, government, landmark, institutional, industrial, public) are automatically public. Residential addresses require explicit publication.</p>
                  </div>
                </CardContent>
              </Card>

              {/* Business Address Registration - NEW */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-primary">Business Address Registration</CardTitle>
                  <CardDescription>Complete flow for registering business addresses</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-2">
                    {[
                      { title: 'START', desc: 'User selects "Register Business" in Unified Address Request', icon: '🚀' },
                      { title: 'ADDRESS SELECTION', desc: 'Search existing NAR address by UAC or request new address creation', icon: '🔍' },
                      { title: 'BUSINESS DETAILS', desc: 'Enter organization_name, business_category (required for approval)', icon: '📝' },
                      { title: 'CONTACT INFO', desc: 'Add business phone, email, website, social media links', icon: '📞' },
                      { title: 'SERVICES', desc: 'List services offered, business description, keywords', icon: '🛠️' },
                      { title: 'OPERATING HOURS', desc: 'Set daily opening/closing times, special hours', icon: '🕐' },
                      { title: 'VISIBILITY', desc: 'Choose directory listing preferences', icon: '👁️' },
                      { title: 'VALIDATION', desc: 'System validates complete metadata before approval', icon: '✔️' },
                      { title: 'AUTO-PUBLISH', desc: 'Business addresses auto-set to public=true on approval', icon: '🌐' },
                      { title: 'END', desc: 'Business appears in public Business Directory', icon: '🎯' }
                    ].map((step, idx) => (
                      <div key={idx}>
                        <div className="flex items-start gap-4 p-3 bg-muted/50 rounded-lg">
                          <div className="text-2xl">{step.icon}</div>
                          <div className="flex-1">
                            <div className="font-semibold text-sm">{step.title}</div>
                            <div className="text-xs text-muted-foreground">{step.desc}</div>
                          </div>
                        </div>
                        {idx < 9 && (
                          <div className="flex justify-center py-1">
                            <div className="text-muted-foreground">↓</div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="bg-yellow-500/10 border border-yellow-500/20 p-4 rounded-lg mt-4">
                    <p className="text-sm"><strong>⚠️ Validation:</strong> Business requests with incomplete metadata (missing organization_name or business_category) cannot be approved. The system prevents "Unknown Organization" records.</p>
                  </div>
                </CardContent>
              </Card>

              {/* CAR Process Diagram */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-primary">CAR Process - Citizen Address Repository</CardTitle>
                  <CardDescription>Citizen address declaration and verification workflow</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-2">
                    {[
                      { title: 'START', desc: 'Citizen accesses Unified Address Request or My CAR Addresses', icon: '🚀' },
                      { title: 'PERSON RECORD', desc: 'System creates/loads person record linked to auth.uid()', icon: '👤' },
                      { title: 'ACTION SELECTION', desc: 'Set Primary/Add Secondary/Request Verification', icon: '📝' },
                      { title: 'UAC INPUT', desc: 'Citizen enters UAC from verified NAR address', icon: '🔍' },
                      { title: 'SCOPE SELECTION', desc: 'BUILDING (whole property) or UNIT (specific unit)', icon: '🏠' },
                      { title: 'PRIVACY LEVEL', desc: 'Select: PRIVATE, REGION_ONLY, or PUBLIC', icon: '🔒' },
                      { title: 'RPC EXECUTION', desc: 'set_primary_address() or add_secondary_address()', icon: '⚙️' },
                      { title: 'AUTO-APPROVAL CHECK', desc: 'trigger_auto_approve_citizen_address() - if NAR verified → CONFIRMED', icon: '🤖' },
                      { title: 'STATUS: SELF_DECLARED', desc: 'If not auto-approved → pending manual review', icon: '⏳' },
                      { title: 'CAR VERIFIER REVIEW', desc: 'Verifiers (CAR domain) review pending declarations', icon: '👁️' },
                      { title: 'STATUS UPDATE', desc: 'set_citizen_address_status() to CONFIRMED/REJECTED', icon: '✔️' },
                      { title: 'END', desc: 'Active in citizen profile with effective dates', icon: '🎯' }
                    ].map((step, idx) => (
                      <div key={idx}>
                        <div className="flex items-start gap-4 p-3 bg-muted/50 rounded-lg">
                          <div className="text-2xl">{step.icon}</div>
                          <div className="flex-1">
                            <div className="font-semibold text-sm">{step.title}</div>
                            <div className="text-xs text-muted-foreground">{step.desc}</div>
                          </div>
                        </div>
                        {idx < 11 && (
                          <div className="flex justify-center py-1">
                            <div className="text-muted-foreground">↓</div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Emergency Management Diagram */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-primary">Emergency Management Process</CardTitle>
                  <CardDescription>Incident reporting and response workflow</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-2">
                    {[
                      { title: 'START', desc: 'Reporter submits via EmergencyDispatchDialog', icon: '🚨' },
                      { title: 'INCIDENT CREATION', desc: 'Generates INC-[year]-[sequence] number', icon: '📋' },
                      { title: 'DATA ENCRYPTION', desc: 'decrypt-incident-data edge function encrypts data', icon: '🔒' },
                      { title: 'STATUS: reported', desc: 'Initial incident status in emergency_incidents table', icon: '📝' },
                      { title: 'OPERATOR NOTIFICATION', desc: 'notify-emergency-operators edge function', icon: '🔔' },
                      { title: 'DISPATCHER ASSIGNMENT', desc: 'Dispatcher reviews and assigns units', icon: '👤' },
                      { title: 'UNIT ASSIGNMENT', desc: 'Units assigned to incident (assigned_units[] array)', icon: '🚔' },
                      { title: 'AUTO-STATUS UPDATE', desc: 'Trigger sets status=dispatched when units assigned', icon: '⚡' },
                      { title: 'UNIT NOTIFICATION', desc: 'notify-unit-assignment edge function', icon: '📲' },
                      { title: 'NAVIGATE TO SCENE', desc: 'Unit uses Navigate button for turn-by-turn directions', icon: '🗺️' },
                      { title: 'STATUS: responded', desc: 'Unit en route, responded_at timestamp set', icon: '🚗' },
                      { title: 'EVIDENCE CAPTURE', desc: 'Officer captures photos via EvidenceCaptureDialog with location', icon: '📸' },
                      { title: 'STATUS: resolved', desc: 'Incident handled, resolved_at timestamp', icon: '✅' },
                      { title: 'BACKUP (if needed)', desc: 'Enhanced backup workflow with approval/acknowledgment', icon: '🆘' },
                      { title: 'STATUS: closed', desc: 'Final documentation, closed_at timestamp', icon: '📊' },
                      { title: 'AUDIT LOGGED', desc: 'All actions recorded in emergency_incident_logs', icon: '📋' },
                      { title: 'END', desc: 'notify-incident-reporter notifies reporter', icon: '🎯' }
                    ].map((step, idx) => (
                      <div key={idx}>
                        <div className="flex items-start gap-4 p-3 bg-muted/50 rounded-lg">
                          <div className="text-2xl">{step.icon}</div>
                          <div className="flex-1">
                            <div className="font-semibold text-sm">{step.title}</div>
                            <div className="text-xs text-muted-foreground">{step.desc}</div>
                          </div>
                        </div>
                        {idx < 16 && (
                          <div className="flex justify-center py-1">
                            <div className="text-muted-foreground">↓</div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Backup Request Workflow - UPDATED for Tiered Approval */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-primary">Backup Request Workflow (Tiered Approval)</CardTitle>
                  <CardDescription>Role-based backup request system: Dispatchers acknowledge/escalate, Supervisors approve/deny</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-2">
                    {[
                      { title: 'REQUEST INITIATION', desc: 'Officer clicks "Request Backup" or "OFFICER DOWN" emergency button', icon: '🆘' },
                      { title: 'URGENCY ASSESSMENT', desc: 'System assigns urgency level (1-5) based on request type', icon: '⚡' },
                      { title: 'OFFICER DOWN DETECTION', desc: 'If officer_down=true, bypasses normal workflow, max priority (0)', icon: '🚨' },
                      { title: 'MASS NOTIFICATION', desc: 'Officer Down alerts ALL police staff regardless of scope', icon: '📢' },
                      { title: 'DISPATCHER/SUPERVISOR NOTIFICATION', desc: 'Standard requests notify staff in jurisdiction', icon: '🔔' },
                      { title: 'DISPATCHER: ACKNOWLEDGE', desc: 'Dispatcher acknowledges receipt (Receipt, En Route, On Scene)', icon: '✓' },
                      { title: 'DISPATCHER: ESCALATE (if needed)', desc: 'Dispatcher escalates to supervisor with notes for approval decision', icon: '⬆️' },
                      { title: 'SUPERVISOR: REVIEW', desc: 'Supervisor reviews request details and escalation notes', icon: '👁️' },
                      { title: 'SUPERVISOR: DECISION', desc: 'Supervisor can Approve, Modify Priority, or Deny (with reason)', icon: '📋' },
                      { title: 'UNIT DISPATCH', desc: 'If approved, nearest available unit dispatched', icon: '🚔' },
                      { title: 'ACKNOWLEDGMENT: EN-ROUTE', desc: 'Backup unit acknowledges and provides ETA', icon: '🚗' },
                      { title: 'ACKNOWLEDGMENT: ON-SCENE', desc: 'Backup unit arrives, notifies requesting officer', icon: '📍' },
                      { title: 'ACKNOWLEDGMENT: ALL-CLEAR', desc: 'Supervisor confirms situation resolved', icon: '✅' },
                      { title: 'AUDIT LOGGED', desc: 'Full trail in backup_acknowledgments and emergency_incident_logs', icon: '📊' }
                    ].map((step, idx) => (
                      <div key={idx}>
                        <div className="flex items-start gap-4 p-3 bg-muted/50 rounded-lg">
                          <div className="text-2xl">{step.icon}</div>
                          <div className="flex-1">
                            <div className="font-semibold text-sm">{step.title}</div>
                            <div className="text-xs text-muted-foreground">{step.desc}</div>
                          </div>
                        </div>
                        {idx < 13 && (
                          <div className="flex justify-center py-1">
                            <div className="text-muted-foreground">↓</div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="bg-success/10 border border-success/20 p-4 rounded-lg mt-4">
                    <p className="text-sm"><strong>✓ TIERED APPROVAL:</strong> Dispatchers can acknowledge and escalate requests. Only Supervisors and Admins have authority to approve, deny, or modify priority of backup requests.</p>
                  </div>
                  <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-lg mt-4">
                    <p className="text-sm"><strong>🚨 OFFICER DOWN:</strong> This critical feature bypasses normal workflow. When activated, it immediately broadcasts to ALL police personnel (operators, supervisors, dispatchers, admins) regardless of geographic scope, ensuring maximum response.</p>
                  </div>
                  <div className="bg-warning/10 border border-warning/20 p-4 rounded-lg mt-4">
                    <p className="text-sm"><strong>⬆️ ESCALATION:</strong> When dispatchers escalate a request, all supervisors receive notification with the dispatcher's notes. Status changes to "Escalated" until supervisor takes action.</p>
                  </div>
                  <div className="bg-muted p-4 rounded-lg mt-4">
                    <p className="text-sm"><strong>📋 Statuses:</strong> pending → acknowledged → escalated (optional) → approved/denied. Acknowledgment types: receipt, en_route, on_scene, all_clear</p>
                  </div>
                </CardContent>
              </Card>

              {/* Rejected Items Retention - NEW */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-primary">Rejected Items Retention Policy</CardTitle>
                  <CardDescription>Data lifecycle for rejected addresses and verifications</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-2">
                    {[
                      { title: 'REJECTION', desc: 'Item rejected (NAR request, CAR declaration, or verification)', icon: '❌' },
                      { title: 'ACTIVE RETENTION', desc: '0-6 months: Full data in main tables, citizen can delete', icon: '📂' },
                      { title: 'ARCHIVING', desc: '6-24 months: Moved to archive tables, PII preserved', icon: '📦' },
                      { title: 'ANONYMIZATION', desc: '24+ months: PII removed, statistical data retained', icon: '🔒' },
                      { title: 'MONTHLY CLEANUP', desc: 'Cron job runs 1st of month at 3 AM', icon: '🗓️' },
                      { title: 'MANUAL DELETE', desc: 'Citizens can delete own rejected items anytime', icon: '🗑️' }
                    ].map((step, idx) => (
                      <div key={idx}>
                        <div className="flex items-start gap-4 p-3 bg-muted/50 rounded-lg">
                          <div className="text-2xl">{step.icon}</div>
                          <div className="flex-1">
                            <div className="font-semibold text-sm">{step.title}</div>
                            <div className="text-xs text-muted-foreground">{step.desc}</div>
                          </div>
                        </div>
                        {idx < 5 && (
                          <div className="flex justify-center py-1">
                            <div className="text-muted-foreground">↓</div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Postal Delivery Process - NEW */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-primary flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    Postal Delivery Process
                  </CardTitle>
                  <CardDescription>Complete government postal delivery workflow using UAC addresses</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-2">
                    {[
                      { title: 'ORDER CREATION', desc: 'Postal Clerk creates delivery order with recipient UAC', icon: '📦' },
                      { title: 'UAC VALIDATION', desc: 'System validates recipient address in NAR database', icon: '✓' },
                      { title: 'PACKAGE INTAKE', desc: 'Package received, weighed, documented', icon: '📋' },
                      { title: 'READY FOR ASSIGNMENT', desc: 'Clerk marks order ready for dispatcher', icon: '✅' },
                      { title: 'DISPATCHER ASSIGNMENT', desc: 'Dispatcher assigns to delivery agent based on route', icon: '🗺️' },
                      { title: 'AGENT NOTIFICATION', desc: 'Delivery agent receives assignment on mobile device', icon: '📱' },
                      { title: 'OUT FOR DELIVERY', desc: 'Agent picks up package, starts delivery route', icon: '🚚' },
                      { title: 'NAVIGATION', desc: 'Agent navigates using UAC GPS coordinates', icon: '📍' },
                      { title: 'PROOF CAPTURE', desc: 'Photo and/or signature captured with geolocation', icon: '📸' },
                      { title: 'DELIVERY COMPLETE', desc: 'Status updated, recipient notified', icon: '🎯' }
                    ].map((step, idx) => (
                      <div key={idx}>
                        <div className="flex items-start gap-4 p-3 bg-muted/50 rounded-lg">
                          <div className="text-2xl">{step.icon}</div>
                          <div className="flex-1">
                            <div className="font-semibold text-sm">{step.title}</div>
                            <div className="text-xs text-muted-foreground">{step.desc}</div>
                          </div>
                        </div>
                        {idx < 9 && (
                          <div className="flex justify-center py-1">
                            <div className="text-muted-foreground">↓</div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="bg-purple-500/10 border border-purple-500/20 p-4 rounded-lg mt-4">
                    <p className="text-sm"><strong>UAC Integration:</strong> All deliveries use verified UAC addresses from the National Address Registry, ensuring accurate GPS navigation and eliminating failed deliveries due to incorrect address information.</p>
                  </div>
                </CardContent>
              </Card>

              {/* Map Fallback Note */}
              <Card className="bg-muted/50">
                <CardHeader>
                  <CardTitle className="text-primary">Map Provider Fallback</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <p className="text-sm">The system implements automatic OpenStreetMap/Leaflet fallback when Google Maps billing is not enabled or API errors occur.</p>
                    <ul className="list-disc list-inside text-sm space-y-1">
                      <li><strong>Primary:</strong> Google Maps (requires billing enabled)</li>
                      <li><strong>Fallback:</strong> OpenStreetMap + Leaflet (free, automatic)</li>
                      <li><strong>Detection:</strong> System automatically detects Google Maps failures</li>
                      <li><strong>Components:</strong> UniversalFieldMap, UniversalLocationMap, UniversalLocationPicker</li>
                    </ul>
                    <p className="text-sm text-muted-foreground">Users see a warning banner when using OSM fallback. All map features continue working seamlessly.</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Technical Documentation */}
          <TabsContent value="technical" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Technical Documentation</CardTitle>
                <CardDescription>
                  Comprehensive architecture, API documentation, and system specifications (updated Dec 2025)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <Button variant="outline" className="justify-start" asChild>
                    <a href="/docs/system-manual.md" target="_blank">
                      <FileText className="h-4 w-4 mr-2" />
                      System Manual
                    </a>
                  </Button>
                  <Button variant="outline" className="justify-start" asChild>
                    <a href="/docs/portal-functionalities-comparison.md" target="_blank">
                      <FileText className="h-4 w-4 mr-2" />
                      Portal Functionalities Comparison
                    </a>
                  </Button>
                  <Button variant="outline" className="justify-start" asChild>
                    <a href="/docs/security-overview.md" target="_blank">
                      <FileText className="h-4 w-4 mr-2" />
                      Security Overview
                    </a>
                  </Button>
                  <Button variant="outline" className="justify-start" asChild>
                    <a href="/docs/current-hosting-blueprint.md" target="_blank">
                      <FileText className="h-4 w-4 mr-2" />
                      Hosting Blueprint
                    </a>
                  </Button>
                  <Button variant="outline" className="justify-start" asChild>
                    <a href="/docs/business-address-guide.md" target="_blank">
                      <FileText className="h-4 w-4 mr-2" />
                      Business Address Guide
                    </a>
                  </Button>
                  <Button variant="outline" className="justify-start" asChild>
                    <a href="/docs/retention-policy.md" target="_blank">
                      <FileText className="h-4 w-4 mr-2" />
                      Data Retention Policy
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* User Guides */}
          <TabsContent value="guides" className="mt-6">
            <Tabs defaultValue="field-agent" className="w-full">
              <TabsList className="grid w-full grid-cols-4 lg:grid-cols-8 max-w-full mx-auto gap-1 mb-2">
                <TabsTrigger value="ndaa-admin">NDAA Admin</TabsTrigger>
                <TabsTrigger value="system-admin">System Admin</TabsTrigger>
                <TabsTrigger value="registrar">Registrar</TabsTrigger>
                <TabsTrigger value="field-agent">Field Agent</TabsTrigger>
                <TabsTrigger value="verifier">Verifier</TabsTrigger>
                <TabsTrigger value="car-admin">CAR Admin</TabsTrigger>
                <TabsTrigger value="police-admin">Police Admin</TabsTrigger>
                <TabsTrigger value="police-supervisor">Police Supervisor</TabsTrigger>
              </TabsList>
              <TabsList className="grid w-full grid-cols-4 lg:grid-cols-7 max-w-full mx-auto gap-1">
                <TabsTrigger value="dispatcher">Dispatcher</TabsTrigger>
                <TabsTrigger value="police-operator">Police Officer</TabsTrigger>
                <TabsTrigger value="citizen">Citizen</TabsTrigger>
                <TabsTrigger value="postal-clerk">Postal Clerk</TabsTrigger>
                <TabsTrigger value="postal-dispatcher">Postal Dispatcher</TabsTrigger>
                <TabsTrigger value="postal-agent">Postal Agent</TabsTrigger>
                <TabsTrigger value="postal-supervisor">Postal Supervisor</TabsTrigger>
              </TabsList>
              
              <TabsContent value="ndaa-admin" className="mt-6">
                <NDAAdminGuide />
              </TabsContent>
              
              <TabsContent value="system-admin" className="mt-6">
                <SystemAdminGuide />
              </TabsContent>
              
              <TabsContent value="registrar" className="mt-6">
                <RegistrarGuide />
              </TabsContent>
              
              <TabsContent value="field-agent" className="mt-6">
                <FieldAgentGuide />
              </TabsContent>
              
              <TabsContent value="verifier" className="mt-6">
                <VerifierGuide />
              </TabsContent>
              
              <TabsContent value="car-admin" className="mt-6">
                <CARAdminGuide />
              </TabsContent>
              
              <TabsContent value="police-admin" className="mt-6">
                <PoliceAdminGuide />
              </TabsContent>
              
              <TabsContent value="police-supervisor" className="mt-6">
                <PoliceSupervisorGuide />
              </TabsContent>
              
              <TabsContent value="dispatcher" className="mt-6">
                <EmergencyDispatcherGuide />
              </TabsContent>
              
              <TabsContent value="police-operator" className="mt-6">
                <PoliceOperatorGuide />
              </TabsContent>
              
              <TabsContent value="citizen" className="mt-6">
                <CitizenGuide />
              </TabsContent>

              <TabsContent value="postal-clerk" className="mt-6">
                <PostalClerkGuide />
              </TabsContent>

              <TabsContent value="postal-dispatcher" className="mt-6">
                <PostalDispatcherGuide />
              </TabsContent>

              <TabsContent value="postal-agent" className="mt-6">
                <PostalAgentGuide />
              </TabsContent>

              <TabsContent value="postal-supervisor" className="mt-6">
                <PostalSupervisorGuide />
              </TabsContent>
            </Tabs>
          </TabsContent>

          {/* Project documents */}
          <TabsContent value="downloads" className="mt-6 space-y-6">
            <p className="text-slate-600">{t('site.docs.downloadsLead')}</p>
            <PDFErrorBoundary>
              <Suspense fallback={<div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>}>
                <ValuePropositionPDF />
                <StoryboardsPDF />
                <BusinessModelCanvasPDF />
                <BusinessModelCanvasPDFEnglish />
                <FinancialAnalysisPDF />
                <FinancialAnalysisPDFEnglish />
                <FunctionalitiesObjectivesPDF />
              </Suspense>
            </PDFErrorBoundary>
          </TabsContent>
        </Tabs>
      </div>
    </SiteLayout>
  );
};

export default Documentation;
