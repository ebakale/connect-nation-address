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
  const { t } = useTranslation(['docs', 'common']);
  return (
    <SiteLayout>
      <PageHeader eyebrow={t('common:site.docs.eyebrow')} title={t('common:site.docs.title')} lead={t('common:site.docs.lead')} />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14 space-y-6">
        <Tabs defaultValue="flows" className="w-full">
          <TabsList className="h-auto w-full justify-start overflow-x-auto rounded-none border-b border-site-line bg-transparent p-0">
            <TabsTrigger value="flows" className={TAB}>
              <Workflow className="h-4 w-4" />
              {t('page.processFlows')}
            </TabsTrigger>
            <TabsTrigger value="technical" className={TAB}>
              <FileText className="h-4 w-4" />
              {t('page.technicalDocs')}
            </TabsTrigger>
            <TabsTrigger value="guides" className={TAB}>
              <BookOpen className="h-4 w-4" />
              {t('page.userGuides')}
            </TabsTrigger>
            <TabsTrigger value="downloads" className={TAB}>
              <Download className="h-4 w-4" />
              {t('common:site.docs.downloads')}
            </TabsTrigger>
          </TabsList>

          {/* Process Flow Diagrams */}
          <TabsContent value="flows" className="mt-6">
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Workflow className="h-5 w-5" />
                    {t('page.processFlowDiagramsEnglish')}
                  </CardTitle>
                  <CardDescription>
                    {t('page.completeWorkflowDocumentationForNar')}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <h4 className="font-semibold">{t('page.includes')}</h4>
                    <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                      <li><strong>{t('page.important')}</strong>{' '}{t('page.addressRequestsRequireCitizenPortal')}</li>
                      <li>{t('page.unifiedAddressRequestMultiPurpose')}</li>
                      <li>{t('page.narProcessAutoPublishingNon')}</li>
                      <li>{t('page.businessAddressRegistrationFullBusiness')}</li>
                      <li>{t('page.carProcessAutoApprovalVia')}</li>
                      <li>{t('page.emergencyManagementAutoStatusTo')}</li>
                      <li><strong>{t('page.postalDelivery')}</strong>{' '}{t('page.orderCreationAssignmentDeliveryAnd')}</li>
                      <li>{t('page.rejectedItemsRetention6moArchive')}</li>
                      <li>{t('page.mapFallbackOpenstreetmapWhenGoogle')}</li>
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
                    {t('page.diagramasDeFlujoDeProcesos')}
                  </CardTitle>
                  <CardDescription>
                    {t('page.documentacionCompletaDeFlujosDe')}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <h4 className="font-semibold">{t('page.incluye')}</h4>
                    <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                      <li><strong>{t('page.importante')}</strong>{' '}{t('page.lasSolicitudesDeDireccionRequieren')}</li>
                      <li>{t('page.solicitudUnificadaDeDireccionesAsistente')}</li>
                      <li>{t('page.procesoNarAutoPublicacionSegun')}</li>
                      <li>{t('page.registroDeDireccionesDeNegocio')}</li>
                      <li>{t('page.procesoCarRepositorioDeDirecciones')}</li>
                      <li>{t('page.procesoDeGestionDeEmergencias')}</li>
                      <li><strong>{t('page.entregaPostal')}</strong>{' '}{t('page.creacionDeOrdenesAsignacionEntrega')}</li>
                      <li>{t('page.politicaDeRetencionDeElementos')}</li>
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
                  <CardTitle className="text-primary">{t('page.unifiedAddressRequestFlow')}</CardTitle>
                  <CardDescription>{t('page.multiPurposeWizardForCar')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-2">
                    {[
                      { title: t('page.start'), desc: t('page.citizenAccessesUnifiedAddressRequest'), icon: '🚀' },
                      { title: t('page.addressLookup'), desc: t('page.searchExistingAddressByUac'), icon: '🔍' },
                      { title: t('page.existingFound'), desc: t('page.ifUacFoundProceedTo'), icon: '❓' },
                      { title: t('page.requestType'), desc: t('page.selectDeclareAsResidenceCar'), icon: '📋' },
                      { title: t('page.carDeclaration'), desc: t('page.setAsPrimarySecondaryAddress'), icon: '🏠' },
                      { title: t('page.businessRegistration'), desc: t('page.enterOrganizationNameCategoryContacts'), icon: '🏢' },
                      { title: t('page.autoApprovalCheck'), desc: t('page.carAutoApprovedIfUac'), icon: '🤖' },
                      { title: t('page.manualReview'), desc: t('page.ifNotAutoApprovedGoes'), icon: '👁️' },
                      { title: t('page.end'), desc: t('page.addressDeclarationBusinessActiveIn'), icon: '🎯' }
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
                  <CardTitle className="text-primary">{t('page.narProcessNationalAddressRegistry')}</CardTitle>
                  <CardDescription>{t('page.completeWorkflowFromFieldCapture')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-2">
                    {[
                      { title: t('page.start'), desc: t('page.citizenFieldAgentInitiatesAddress'), icon: '🚀' },
                      { title: t('page.addressRequest'), desc: t('page.submitsViaUnifiedAddressRequest'), icon: '📋' },
                      { title: t('page.dataCapture'), desc: t('page.gpsCoordinatesPhotosJustificationDocuments'), icon: '📸' },
                      { title: t('page.autoVerification'), desc: t('page.coordinateValidationPhotoQualityDuplicates'), icon: '🤖' },
                      { title: t('page.flagging'), desc: t('page.systemFlagsForStandardOr'), icon: '🚩' },
                      { title: t('page.verifierReview'), desc: t('page.verifierNarDomainReviewsSets'), icon: '👁️' },
                      { title: t('page.uacGeneration'), desc: t('page.uacAutoGeneratedViaGenerate'), icon: '🔢' },
                      { title: t('page.registrarApproval'), desc: t('page.finalApprovalTriggersAutoPublishing'), icon: '✅' },
                      { title: t('page.autoPublishing'), desc: t('page.nonResidentialPublicTrueResidential'), icon: '🌐' },
                      { title: t('page.end'), desc: t('page.availableForEmergenciesAndCar'), icon: '🎯' }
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
                    <p className="text-sm"><strong>{t('page.autoPublishingPolicy')}</strong>{' '}{t('page.nonResidentialTypesBusinessCommercial')}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Business Address Registration - NEW */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-primary">{t('page.businessAddressRegistration')}</CardTitle>
                  <CardDescription>{t('page.completeFlowForRegisteringBusiness')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-2">
                    {[
                      { title: t('page.start'), desc: t('page.userSelectsRegisterBusinessIn'), icon: '🚀' },
                      { title: t('page.addressSelection'), desc: t('page.searchExistingNarAddressBy'), icon: '🔍' },
                      { title: t('page.businessDetails'), desc: t('page.enterOrganizationNameBusinessCategory'), icon: '📝' },
                      { title: t('page.contactInfo'), desc: t('page.addBusinessPhoneEmailWebsite'), icon: '📞' },
                      { title: t('page.services'), desc: t('page.listServicesOfferedBusinessDescription'), icon: '🛠️' },
                      { title: t('page.operatingHours'), desc: t('page.setDailyOpeningClosingTimes'), icon: '🕐' },
                      { title: t('page.visibility'), desc: t('page.chooseDirectoryListingPreferences'), icon: '👁️' },
                      { title: t('page.validation'), desc: t('page.systemValidatesCompleteMetadataBefore'), icon: '✔️' },
                      { title: t('page.autoPublish'), desc: t('page.businessAddressesAutoSetTo'), icon: '🌐' },
                      { title: t('page.end'), desc: t('page.businessAppearsInPublicBusiness'), icon: '🎯' }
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
                    <p className="text-sm"><strong>{t('page.validation2')}</strong>{' '}{t('page.businessRequestsWithIncompleteMetadata')}</p>
                  </div>
                </CardContent>
              </Card>

              {/* CAR Process Diagram */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-primary">{t('page.carProcessCitizenAddressRepository')}</CardTitle>
                  <CardDescription>{t('page.citizenAddressDeclarationAndVerification')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-2">
                    {[
                      { title: t('page.start'), desc: t('page.citizenAccessesUnifiedAddressRequest2'), icon: '🚀' },
                      { title: t('page.personRecord'), desc: t('page.systemCreatesLoadsPersonRecord'), icon: '👤' },
                      { title: t('page.actionSelection'), desc: t('page.setPrimaryAddSecondaryRequest'), icon: '📝' },
                      { title: t('page.uacInput'), desc: t('page.citizenEntersUacFromVerified'), icon: '🔍' },
                      { title: t('page.scopeSelection'), desc: t('page.buildingWholePropertyOrUnit'), icon: '🏠' },
                      { title: t('page.privacyLevel'), desc: t('page.selectPrivateRegionOnlyOr'), icon: '🔒' },
                      { title: t('page.rpcExecution'), desc: t('page.setPrimaryAddressOrAdd'), icon: '⚙️' },
                      { title: t('page.autoApprovalCheck'), desc: t('page.triggerAutoApproveCitizenAddress'), icon: '🤖' },
                      { title: t('page.statusSelfDeclared'), desc: t('page.ifNotAutoApprovedPending'), icon: '⏳' },
                      { title: t('page.carVerifierReview'), desc: t('page.verifiersCarDomainReviewPending'), icon: '👁️' },
                      { title: t('page.statusUpdate'), desc: t('page.setCitizenAddressStatusTo'), icon: '✔️' },
                      { title: t('page.end'), desc: t('page.activeInCitizenProfileWith'), icon: '🎯' }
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
                  <CardTitle className="text-primary">{t('page.emergencyManagementProcess')}</CardTitle>
                  <CardDescription>{t('page.incidentReportingAndResponseWorkflow')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-2">
                    {[
                      { title: t('page.start'), desc: t('page.reporterSubmitsViaEmergencydispatchdialog'), icon: '🚨' },
                      { title: t('page.incidentCreation'), desc: t('page.generatesIncYearSequenceNumber'), icon: '📋' },
                      { title: t('page.dataEncryption'), desc: t('page.decryptIncidentDataEdgeFunction'), icon: '🔒' },
                      { title: t('page.statusReported'), desc: t('page.initialIncidentStatusInEmergency'), icon: '📝' },
                      { title: t('page.operatorNotification'), desc: t('page.notifyEmergencyOperatorsEdgeFunction'), icon: '🔔' },
                      { title: t('page.dispatcherAssignment'), desc: t('page.dispatcherReviewsAndAssignsUnits'), icon: '👤' },
                      { title: t('page.unitAssignment'), desc: t('page.unitsAssignedToIncidentAssigned'), icon: '🚔' },
                      { title: t('page.autoStatusUpdate'), desc: t('page.triggerSetsStatusDispatchedWhen'), icon: '⚡' },
                      { title: t('page.unitNotification'), desc: t('page.notifyUnitAssignmentEdgeFunction'), icon: '📲' },
                      { title: t('page.navigateToScene'), desc: t('page.unitUsesNavigateButtonFor'), icon: '🗺️' },
                      { title: t('page.statusResponded'), desc: t('page.unitEnRouteRespondedAt'), icon: '🚗' },
                      { title: t('page.evidenceCapture'), desc: t('page.officerCapturesPhotosViaEvidencecapturedialog'), icon: '📸' },
                      { title: t('page.statusResolved'), desc: t('page.incidentHandledResolvedAtTimestamp'), icon: '✅' },
                      { title: t('page.backupIfNeeded'), desc: t('page.enhancedBackupWorkflowWithApproval'), icon: '🆘' },
                      { title: t('page.statusClosed'), desc: t('page.finalDocumentationClosedAtTimestamp'), icon: '📊' },
                      { title: t('page.auditLogged'), desc: t('page.allActionsRecordedInEmergency'), icon: '📋' },
                      { title: t('page.end'), desc: t('page.notifyIncidentReporterNotifiesReporter'), icon: '🎯' }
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
                  <CardTitle className="text-primary">{t('page.backupRequestWorkflowTieredApproval')}</CardTitle>
                  <CardDescription>{t('page.roleBasedBackupRequestSystem')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-2">
                    {[
                      { title: t('page.requestInitiation'), desc: t('page.officerClicksRequestBackupOr'), icon: '🆘' },
                      { title: t('page.urgencyAssessment'), desc: t('page.systemAssignsUrgencyLevel1'), icon: '⚡' },
                      { title: t('page.officerDownDetection'), desc: t('page.ifOfficerDownTrueBypasses'), icon: '🚨' },
                      { title: t('page.massNotification'), desc: t('page.officerDownAlertsAllPolice'), icon: '📢' },
                      { title: t('page.dispatcherSupervisorNotification'), desc: t('page.standardRequestsNotifyStaffIn'), icon: '🔔' },
                      { title: t('page.dispatcherAcknowledge'), desc: t('page.dispatcherAcknowledgesReceiptReceiptEn'), icon: '✓' },
                      { title: t('page.dispatcherEscalateIfNeeded'), desc: t('page.dispatcherEscalatesToSupervisorWith'), icon: '⬆️' },
                      { title: t('page.supervisorReview'), desc: t('page.supervisorReviewsRequestDetailsAnd'), icon: '👁️' },
                      { title: t('page.supervisorDecision'), desc: t('page.supervisorCanApproveModifyPriority'), icon: '📋' },
                      { title: t('page.unitDispatch'), desc: t('page.ifApprovedNearestAvailableUnit'), icon: '🚔' },
                      { title: t('page.acknowledgmentEnRoute'), desc: t('page.backupUnitAcknowledgesAndProvides'), icon: '🚗' },
                      { title: t('page.acknowledgmentOnScene'), desc: t('page.backupUnitArrivesNotifiesRequesting'), icon: '📍' },
                      { title: t('page.acknowledgmentAllClear'), desc: t('page.supervisorConfirmsSituationResolved'), icon: '✅' },
                      { title: t('page.auditLogged'), desc: t('page.fullTrailInBackupAcknowledgments'), icon: '📊' }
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
                    <p className="text-sm"><strong>{t('page.tieredApproval')}</strong>{' '}{t('page.dispatchersCanAcknowledgeAndEscalate')}</p>
                  </div>
                  <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-lg mt-4">
                    <p className="text-sm"><strong>{t('page.officerDown')}</strong>{' '}{t('page.thisCriticalFeatureBypassesNormal')}</p>
                  </div>
                  <div className="bg-warning/10 border border-warning/20 p-4 rounded-lg mt-4">
                    <p className="text-sm"><strong>{t('page.escalation')}</strong>{' '}{t('page.whenDispatchersEscalateARequest')}</p>
                  </div>
                  <div className="bg-muted p-4 rounded-lg mt-4">
                    <p className="text-sm"><strong>{t('page.statuses')}</strong>{' '}{t('page.pendingAcknowledgedEscalatedOptionalApproved')}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Rejected Items Retention - NEW */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-primary">{t('page.rejectedItemsRetentionPolicy')}</CardTitle>
                  <CardDescription>{t('page.dataLifecycleForRejectedAddresses')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-2">
                    {[
                      { title: t('page.rejection'), desc: t('page.itemRejectedNarRequestCar'), icon: '❌' },
                      { title: t('page.activeRetention'), desc: t('page.n06MonthsFullData'), icon: '📂' },
                      { title: t('page.archiving'), desc: t('page.n624MonthsMovedTo'), icon: '📦' },
                      { title: t('page.anonymization'), desc: t('page.n24MonthsPiiRemovedStatistical'), icon: '🔒' },
                      { title: t('page.monthlyCleanup'), desc: t('page.cronJobRuns1stOf'), icon: '🗓️' },
                      { title: t('page.manualDelete'), desc: t('page.citizensCanDeleteOwnRejected'), icon: '🗑️' }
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
                    {t('page.postalDeliveryProcess')}
                  </CardTitle>
                  <CardDescription>{t('page.completeGovernmentPostalDeliveryWorkflow')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-2">
                    {[
                      { title: t('page.orderCreation'), desc: t('page.postalClerkCreatesDeliveryOrder'), icon: '📦' },
                      { title: t('page.uacValidation'), desc: t('page.systemValidatesRecipientAddressIn'), icon: '✓' },
                      { title: t('page.packageIntake'), desc: t('page.packageReceivedWeighedDocumented'), icon: '📋' },
                      { title: t('page.readyForAssignment'), desc: t('page.clerkMarksOrderReadyFor'), icon: '✅' },
                      { title: t('page.dispatcherAssignment'), desc: t('page.dispatcherAssignsToDeliveryAgent'), icon: '🗺️' },
                      { title: t('page.agentNotification'), desc: t('page.deliveryAgentReceivesAssignmentOn'), icon: '📱' },
                      { title: t('page.outForDelivery'), desc: t('page.agentPicksUpPackageStarts'), icon: '🚚' },
                      { title: t('page.navigation'), desc: t('page.agentNavigatesUsingUacGps'), icon: '📍' },
                      { title: t('page.proofCapture'), desc: t('page.photoAndOrSignatureCaptured'), icon: '📸' },
                      { title: t('page.deliveryComplete'), desc: t('page.statusUpdatedRecipientNotified'), icon: '🎯' }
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
                    <p className="text-sm"><strong>{t('page.uacIntegration')}</strong>{' '}{t('page.allDeliveriesUseVerifiedUac')}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Map Fallback Note */}
              <Card className="bg-muted/50">
                <CardHeader>
                  <CardTitle className="text-primary">{t('page.mapProviderFallback')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <p className="text-sm">{t('page.theSystemImplementsAutomaticOpenstreetmap')}</p>
                    <ul className="list-disc list-inside text-sm space-y-1">
                      <li><strong>{t('page.primary')}</strong>{' '}{t('page.googleMapsRequiresBillingEnabled')}</li>
                      <li><strong>{t('page.fallback')}</strong>{' '}{t('page.openstreetmapLeafletFreeAutomatic')}</li>
                      <li><strong>{t('page.detection')}</strong>{' '}{t('page.systemAutomaticallyDetectsGoogleMaps')}</li>
                      <li><strong>{t('page.components')}</strong>{' '}{t('page.universalfieldmapUniversallocationmapUniversallocationpicker')}</li>
                    </ul>
                    <p className="text-sm text-muted-foreground">{t('page.usersSeeAWarningBanner')}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Technical Documentation */}
          <TabsContent value="technical" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>{t('page.technicalDocumentation')}</CardTitle>
                <CardDescription>
                  {t('page.comprehensiveArchitectureApiDocumentationAnd')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <Button variant="outline" className="justify-start" asChild>
                    <a href="/docs/system-manual.md" target="_blank">
                      <FileText className="h-4 w-4 mr-2" />
                      {t('page.systemManual')}
                    </a>
                  </Button>
                  <Button variant="outline" className="justify-start" asChild>
                    <a href="/docs/portal-functionalities-comparison.md" target="_blank">
                      <FileText className="h-4 w-4 mr-2" />
                      {t('page.portalFunctionalitiesComparison')}
                    </a>
                  </Button>
                  <Button variant="outline" className="justify-start" asChild>
                    <a href="/docs/security-overview.md" target="_blank">
                      <FileText className="h-4 w-4 mr-2" />
                      {t('page.securityOverview')}
                    </a>
                  </Button>
                  <Button variant="outline" className="justify-start" asChild>
                    <a href="/docs/current-hosting-blueprint.md" target="_blank">
                      <FileText className="h-4 w-4 mr-2" />
                      {t('page.hostingBlueprint')}
                    </a>
                  </Button>
                  <Button variant="outline" className="justify-start" asChild>
                    <a href="/docs/business-address-guide.md" target="_blank">
                      <FileText className="h-4 w-4 mr-2" />
                      {t('page.businessAddressGuide')}
                    </a>
                  </Button>
                  <Button variant="outline" className="justify-start" asChild>
                    <a href="/docs/retention-policy.md" target="_blank">
                      <FileText className="h-4 w-4 mr-2" />
                      {t('page.dataRetentionPolicy')}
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
                <TabsTrigger value="ndaa-admin">{t('page.ndaaAdmin')}</TabsTrigger>
                <TabsTrigger value="system-admin">{t('page.systemAdmin')}</TabsTrigger>
                <TabsTrigger value="registrar">{t('page.registrar')}</TabsTrigger>
                <TabsTrigger value="field-agent">{t('page.fieldAgent')}</TabsTrigger>
                <TabsTrigger value="verifier">{t('page.verifier')}</TabsTrigger>
                <TabsTrigger value="car-admin">{t('page.carAdmin')}</TabsTrigger>
                <TabsTrigger value="police-admin">{t('page.policeAdmin')}</TabsTrigger>
                <TabsTrigger value="police-supervisor">{t('page.policeSupervisor')}</TabsTrigger>
              </TabsList>
              <TabsList className="grid w-full grid-cols-4 lg:grid-cols-7 max-w-full mx-auto gap-1">
                <TabsTrigger value="dispatcher">{t('page.dispatcher')}</TabsTrigger>
                <TabsTrigger value="police-operator">{t('page.policeOfficer')}</TabsTrigger>
                <TabsTrigger value="citizen">{t('page.citizen')}</TabsTrigger>
                <TabsTrigger value="postal-clerk">{t('page.postalClerk')}</TabsTrigger>
                <TabsTrigger value="postal-dispatcher">{t('page.postalDispatcher')}</TabsTrigger>
                <TabsTrigger value="postal-agent">{t('page.postalAgent')}</TabsTrigger>
                <TabsTrigger value="postal-supervisor">{t('page.postalSupervisor')}</TabsTrigger>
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
            <p className="text-slate-600">{t('common:site.docs.downloadsLead')}</p>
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
