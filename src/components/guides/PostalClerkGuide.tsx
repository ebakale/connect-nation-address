import { Card } from "@/components/ui/card";
import { Package, FileText, MapPin, CheckCircle, AlertCircle, Search, Upload, DollarSign, Inbox, Landmark, Receipt, Globe, MessageSquare } from "lucide-react";
import { useTranslation } from 'react-i18next';

export function PostalClerkGuide() {
  const { t } = useTranslation('docs');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold mb-2">{t('guides.postalClerk.postalClerkUserGuide')}</h1>
        <p className="text-muted-foreground">{t('guides.postalClerk.completeGuideForCreatingDelivery')}</p>
      </div>

      {/* Getting Started */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Package className="h-5 w-5" />
          {t('guides.postalClerk.gettingStarted')}
        </h2>
        <div className="space-y-3">
          <p><strong>{t('guides.postalClerk.yourRole')}</strong>{' '}{t('guides.postalClerk.postalClerksAreResponsibleFor')}</p>
          <p><strong>{t('guides.postalClerk.access')}</strong>{' '}{t('guides.postalClerk.logInAndNavigateTo')}</p>
          <p><strong>{t('guides.postalClerk.keyPermissions')}</strong>{' '}{t('guides.postalClerk.createDeliveryOrdersValidateUac')}</p>
        </div>
      </Card>

      {/* Recipient Search */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Search className="h-5 w-5" />
          {t('guides.postalClerk.recipientSearchMethods')}
        </h2>
        <div className="space-y-4">
          <p>{t('guides.postalClerk.youCanFindRecipientAddresses')}</p>
          
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-semibold flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                {t('guides.postalClerk.searchByUac')}
              </h4>
              <p className="text-sm mt-2">{t('guides.postalClerk.enterTheRecipientSUnified')}</p>
              <ul className="list-disc list-inside text-sm mt-2 space-y-1">
                <li>{t('guides.postalClerk.fastAndPrecise')}</li>
                <li>{t('guides.postalClerk.directlyValidatesAddress')}</li>
                <li>{t('guides.postalClerk.autoPopulatesAllFields')}</li>
              </ul>
            </div>
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-semibold flex items-center gap-2">
                <Search className="h-4 w-4" />
                {t('guides.postalClerk.searchByName')}
              </h4>
              <p className="text-sm mt-2">{t('guides.postalClerk.searchForRecipientsByTheir')}</p>
              <ul className="list-disc list-inside text-sm mt-2 space-y-1">
                <li>{t('guides.postalClerk.worksWhenUacUnknown')}</li>
                <li>{t('guides.postalClerk.findsHouseholdMembers')}</li>
                <li>{t('guides.postalClerk.showsDependentRelationships')}</li>
              </ul>
            </div>
          </div>

          <h3 className="font-semibold mt-4">{t('guides.postalClerk.nameSearchResults')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>{t('guides.postalClerk.directMatches')}</strong>{' '}{t('guides.postalClerk.citizensWithTheirOwnRegistered')}</li>
            <li><strong>{t('guides.postalClerk.dependentMatches')}</strong>{' '}{t('guides.postalClerk.householdMembersChildrenElderlyShows')}</li>
            <li><strong>{t('guides.postalClerk.badges')}</strong>{' '}{t('guides.postalClerk.showsDependentTypeMinorAdult')}</li>
          </ul>

          <div className="bg-green-500/10 border border-green-500/20 p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.postalClerk.tip')}</strong>{' '}{t('guides.postalClerk.whenDeliveringToAMinor')}</p>
          </div>
        </div>
      </Card>

      {/* Creating Delivery Orders */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <FileText className="h-5 w-5" />
          {t('guides.postalClerk.creatingDeliveryOrders')}
        </h2>
        <div className="space-y-4">
          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.postalClerk.step1AccessOrderCreation')}</h3>
            <p>{t('guides.postalClerk.fromThePostalDashboardClick')}</p>
          </div>
          
          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.postalClerk.step2EnterSenderInformation')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.postalClerk.senderNameRequired')}</li>
              <li>{t('guides.postalClerk.senderPhoneNumber')}</li>
              <li>{t('guides.postalClerk.senderBranchOfficeLocation')}</li>
              <li>{t('guides.postalClerk.senderUacAddressOptional')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.postalClerk.step3EnterRecipientInformation')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><strong>{t('guides.postalClerk.optionAUac')}</strong>{' '}{t('guides.postalClerk.enterUacDirectlyIfKnown')}</li>
              <li><strong>{t('guides.postalClerk.optionBNameSearch')}</strong>{' '}{t('guides.postalClerk.searchByRecipientNameTo')}</li>
              <li>{t('guides.postalClerk.recipientNameRequired')}</li>
              <li>{t('guides.postalClerk.recipientPhoneNumber')}</li>
              <li>{t('guides.postalClerk.recipientEmailForNotifications')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.postalClerk.step4PackageDetails')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><strong>{t('guides.postalClerk.packageType')}</strong>{' '}{t('guides.postalClerk.letterParcelRegisteredFragileHazmat')}</li>
              <li>{t('guides.postalClerk.weightGrams')}</li>
              <li>{t('guides.postalClerk.dimensionsCm')}</li>
              <li>{t('guides.postalClerk.declaredValueForInsurance')}</li>
              <li>{t('guides.postalClerk.specialInstructions')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.postalClerk.step5DeliveryOptions')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.postalClerk.priorityLevel15With')}</li>
              <li>{t('guides.postalClerk.scheduledDeliveryDate')}</li>
              <li>{t('guides.postalClerk.deliveryDeadline')}</li>
              <li>{t('guides.postalClerk.requiresSignatureCheckbox')}</li>
              <li>{t('guides.postalClerk.requiresIdVerificationCheckbox')}</li>
              <li>{t('guides.postalClerk.cashOnDeliveryAmountIf')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.postalClerk.step6SubmitOrder')}</h3>
            <p>{t('guides.postalClerk.reviewAllInformationAndClick')}</p>
          </div>
        </div>
      </Card>

      {/* PO boxes */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Inbox className="h-5 w-5" />
          {t('guides.postalClerk.poBoxes')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalClerk.poBoxesIntro')}</p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalClerk.poBoxesAddress')}</li>
            <li>{t('guides.postalClerk.poBoxesCounter')}</li>
            <li>{t('guides.postalClerk.poBoxesHandOver')}</li>
            <li>{t('guides.postalClerk.poBoxesManage')}</li>
            <li>{t('guides.postalClerk.poBoxesOffices')}</li>
          </ul>
        </div>
      </Card>

      {/* Post offices */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Landmark className="h-5 w-5" />
          {t('guides.postalClerk.postOffices')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalClerk.postOfficesIntro')}</p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalClerk.postOfficesOrder')}</li>
            <li>{t('guides.postalClerk.postOfficesLists')}</li>
            <li>{t('guides.postalClerk.postOfficesHold')}</li>
          </ul>
        </div>
      </Card>

      {/* Postage, rent and receipts */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Receipt className="h-5 w-5" />
          {t('guides.postalClerk.payments')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalClerk.paymentsIntro')}</p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalClerk.paymentsPostage')}</li>
            <li>{t('guides.postalClerk.paymentsWaived')}</li>
            <li>{t('guides.postalClerk.paymentsRent')}</li>
            <li>{t('guides.postalClerk.paymentsTakings')}</li>
          </ul>
        </div>
      </Card>

      {/* Mail from abroad */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Globe className="h-5 w-5" />
          {t('guides.postalClerk.international')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalClerk.internationalIntro')}</p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalClerk.internationalReceive')}</li>
            <li>{t('guides.postalClerk.internationalHold')}</li>
            <li>{t('guides.postalClerk.internationalDecide')}</li>
            <li>{t('guides.postalClerk.internationalDuty')}</li>
            <li>{t('guides.postalClerk.internationalFind')}</li>
          </ul>
        </div>
      </Card>

      {/* Text messages to recipients */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          {t('guides.postalClerk.sms')}
        </h2>
        <ul className="list-disc list-inside space-y-1 ml-4">
          <li>{t('guides.postalClerk.smsWhen')}</li>
          <li>{t('guides.postalClerk.smsWho')}</li>
          <li>{t('guides.postalClerk.smsSee')}</li>
        </ul>
      </Card>

      {/* COD Orders */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <DollarSign className="h-5 w-5" />
          {t('guides.postalClerk.creatingCodCashOnDelivery')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalClerk.somePackagesRequirePaymentCollection')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.postalClerk.settingUpCod')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.postalClerk.inTheOrderFormCheck')}</li>
            <li>{t('guides.postalClerk.enterTheCodAmount')}</li>
            <li>{t('guides.postalClerk.selectCurrencyDefaultsToXaf')}</li>
            <li>{t('guides.postalClerk.completeTheRestOfThe')}</li>
          </ol>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <h4 className="font-semibold">{t('guides.postalClerk.codOrderFlow')}</h4>
            <ul className="text-sm mt-2 space-y-1">
              <li>{t('guides.postalClerk.n1OrderCreatedWithCod')}</li>
              <li>{t('guides.postalClerk.n2AgentSeesCodBadge')}</li>
              <li>{t('guides.postalClerk.n3AgentCollectsPaymentBefore')}</li>
              <li>{t('guides.postalClerk.n4PaymentRecordedInSystem')}</li>
              <li>{t('guides.postalClerk.n5AgentRemitsToSupervisor')}</li>
            </ul>
          </div>

          <div className="bg-yellow-50 dark:bg-yellow-500/10 border-l-4 border-yellow-500 p-4 mt-4">
            <p className="text-sm text-yellow-800 dark:text-yellow-200"><strong>{t('guides.postalClerk.important')}</strong>{' '}{t('guides.postalClerk.doubleCheckCodAmountsBefore')}</p>
          </div>
        </div>
      </Card>

      {/* Bulk Import */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Upload className="h-5 w-5" />
          {t('guides.postalClerk.bulkOrderImport')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalClerk.forHighVolumeDaysImport')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.postalClerk.importProcess')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.postalClerk.clickBulkImportInThe')}</li>
            <li>{t('guides.postalClerk.downloadTheCsvTemplate')}</li>
            <li>{t('guides.postalClerk.fillInOrderDataOne')}</li>
            <li>{t('guides.postalClerk.uploadCompletedCsvFile')}</li>
            <li>{t('guides.postalClerk.reviewValidationResults')}</li>
            <li>{t('guides.postalClerk.confirmImportToCreateOrders')}</li>
          </ol>

          <h3 className="font-semibold mt-4">{t('guides.postalClerk.requiredCsvColumns')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><code>sender_name</code>{' '}{t('guides.postalClerk.senderSName')}</li>
            <li><code>recipient_name</code>{' '}{t('guides.postalClerk.recipientSName')}</li>
            <li><code>recipient_uac</code>{' '}{t('guides.postalClerk.validUacCode')}</li>
            <li><code>package_type</code>{' '}{t('guides.postalClerk.letterParcelRegisteredEtc')}</li>
            <li><code>priority_level</code> - 1-5</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.postalClerk.optionalCsvColumns')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><code>sender_phone</code>, <code>recipient_phone</code></li>
            <li><code>weight_grams</code>, <code>dimensions_cm</code></li>
            <li><code>cod_amount</code>{' '}{t('guides.postalClerk.createsCodOrder')}</li>
            <li><code>special_instructions</code></li>
            <li><code>requires_signature</code> (true/false)</li>
          </ul>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.postalClerk.tip2')}</strong>{' '}{t('guides.postalClerk.invalidRowsAreHighlightedWith')}</p>
          </div>
        </div>
      </Card>

      {/* UAC Address Validation */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          {t('guides.postalClerk.uacAddressValidation')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalClerk.allDeliveryOrdersRequireA')}</p>
          
          <div className="grid md:grid-cols-2 gap-4 mt-4">
            <div className="bg-green-500/10 border border-green-500/20 p-4 rounded-lg">
              <h4 className="font-semibold text-green-700 dark:text-green-400 flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                {t('guides.postalClerk.validUac')}
              </h4>
              <ul className="list-disc list-inside text-sm mt-2 space-y-1">
                <li>{t('guides.postalClerk.addressExistsInNarSystem')}</li>
                <li>{t('guides.postalClerk.addressIsVerified')}</li>
                <li>{t('guides.postalClerk.gpsCoordinatesAvailable')}</li>
                <li>{t('guides.postalClerk.orderCanProceed')}</li>
              </ul>
            </div>
            <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-lg">
              <h4 className="font-semibold text-red-700 dark:text-red-400 flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                {t('guides.postalClerk.invalidUac')}
              </h4>
              <ul className="list-disc list-inside text-sm mt-2 space-y-1">
                <li>{t('guides.postalClerk.addressNotFound')}</li>
                <li>{t('guides.postalClerk.addressNotVerified')}</li>
                <li>{t('guides.postalClerk.mustUseValidUac')}</li>
                <li>{t('guides.postalClerk.orderCannotProceed')}</li>
              </ul>
            </div>
          </div>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.postalClerk.tip3')}</strong>{' '}{t('guides.postalClerk.useTheUacPickerTo')}</p>
          </div>
        </div>
      </Card>

      {/* Order Status Flow */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.postalClerk.orderStatusFlow')}</h2>
        <div className="space-y-3">
          <p>{t('guides.postalClerk.afterCreationOrdersProgressThrough')}</p>
          
          <div className="flex flex-col gap-2 mt-4">
            {[
              { status: t('guides.postalClerk.pendingIntake'), desc: t('guides.postalClerk.orderCreatedAwaitingProcessing'), color: 'bg-yellow-500' },
              { status: t('guides.postalClerk.readyForAssignment'), desc: t('guides.postalClerk.clerkMarksReadyDispatcherCan'), color: 'bg-primary' },
              { status: t('guides.postalClerk.assigned'), desc: t('guides.postalClerk.dispatcherAssignedToDeliveryAgent'), color: 'bg-gold' },
              { status: t('guides.postalClerk.outForDelivery'), desc: t('guides.postalClerk.agentHasPackageEnRoute'), color: 'bg-orange-500' },
              { status: t('guides.postalClerk.delivered'), desc: t('guides.postalClerk.successfullyDeliveredWithProof'), color: 'bg-green-500' },
            ].map((item, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${item.color}`} />
                <div>
                  <span className="font-semibold">{item.status}:</span>
                  <span className="text-muted-foreground ml-2">{item.desc}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.postalClerk.yourResponsibility')}</strong>{' '}{t('guides.postalClerk.markOrdersAsReadyFor')}</p>
          </div>
        </div>
      </Card>

      {/* Best Practices */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.postalClerk.bestPractices')}</h2>
        <div className="space-y-3">
          <ul className="list-disc list-inside space-y-2 ml-4">
            <li>{t('guides.postalClerk.useNameSearchWhenUac')}</li>
            <li>{t('guides.postalClerk.alwaysValidateUacBeforeCreating')}</li>
            <li>{t('guides.postalClerk.noteCareOfRelationshipsFor')}</li>
            <li>{t('guides.postalClerk.captureAccurateWeightAndDimensions')}</li>
            <li>{t('guides.postalClerk.includeRecipientPhoneForDelivery')}</li>
            <li>{t('guides.postalClerk.markFragileHazmatItemsClearly')}</li>
            <li>{t('guides.postalClerk.setRealisticDeliveryDeadlines')}</li>
            <li>{t('guides.postalClerk.doubleCheckCodAmountsBefore2')}</li>
            <li>{t('guides.postalClerk.useBulkImportForHigh')}</li>
            <li>{t('guides.postalClerk.addSpecialInstructionsForComplex')}</li>
            <li>{t('guides.postalClerk.processIntakeQueuePromptlyTo')}</li>
          </ul>
        </div>
      </Card>
    </div>
  );
}
