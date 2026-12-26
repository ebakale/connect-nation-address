import { Button } from './ui/button';
import { Download, FileText } from 'lucide-react';
import { buildCanvasPdf, type BusinessCanvas } from '@/lib/canvasPdf';

// The Spanish version, BusinessModelCanvasPDF, says the same: change both.
const CANVAS: BusinessCanvas = {
  title: 'BUSINESS MODEL CANVAS - BIAKAM',
  subtitle: 'ConEG, the National Digital Address System of Equatorial Guinea',
  footer: 'Biakam. Working document, December 2026. Revenue depends on the award of a public contract.',
  partners: {
    title: 'KEY PARTNERS',
    items: [
      'Ministry in charge of Postal Services: main partner and governmental supervisor',
      'Ministry in charge of Health: medical emergencies (116)',
      'Ministry in charge of National Security: police emergencies (114)',
      'Ministry of Interior: fire emergencies (115)',
      'Correos, the postal service: offices, counter and delivery',
      'Local authorities: streets and landmarks',
      'Data protection authority (Law 1/2016)',
      'Telecoms operators and SMS provider',
      'Hosting and map providers',
      'Universal Postal Union: address and mail standards',
    ],
  },
  activities: {
    title: 'KEY ACTIVITIES',
    items: [
      'Maintain and improve the platform and both apps',
      'Train registry, postal and emergency staff',
      'Support the rollout town by town',
      'Support, security and backups',
      'Connect with other public systems',
    ],
  },
  resources: {
    title: 'KEY RESOURCES',
    items: [
      "Biakam's software, licensed to the State",
      'Technical team and local trainers',
      'Hosting, maps and SMS',
      'Knowledge of how public services work',
      'The data and codes belong to the State, not to Biakam',
    ],
  },
  value: {
    title: 'VALUE PROPOSITIONS',
    items: [
      'One unique code for each place, with a short version for phone calls and SMS',
      'Works with a street or a landmark',
      'A person responsible for the area approves each address',
      'Homes are private and each person chooses what is shown',
      'Emergencies: exact place, right unit and case follow-up',
      'Post: the whole journey, from the counter to proof of delivery',
      'Tariffs, receipts, PO boxes, pickups and international mail',
      'Address capture without a connection, and lookup by SMS without internet',
      'Spanish, French and English',
      'One system for several ministries, with access according to role',
    ],
  },
  relationships: {
    title: 'CUSTOMER RELATIONSHIPS',
    items: [
      'Monthly committee with the ministry in charge',
      'On-site training and manuals',
      'Support with agreed response times',
      'Transparency: reports and audits',
      'Skills handed over to the national team',
    ],
  },
  channels: {
    title: 'CHANNELS',
    items: [
      'Public procurement (Law 11/2025)',
      'Website and ConEG app',
      'ConEG Staff app for employees',
      'Post offices and field agents',
      'SMS and emergency phone numbers',
      'Interfaces for other systems',
    ],
  },
  segments: {
    title: 'CUSTOMER SEGMENTS',
    items: [
      'Paying customer: the State, through the Ministry in charge of Postal Services',
      'User bodies: Correos, police, fire, medical services and the address registry',
      'Users at no cost: citizens, residents and visitors',
      'People without internet or a smartphone, through SMS and agents',
      'Businesses that register their address',
      'Later, with State authorisation: delivery, banking, telecoms and utility companies that need to check addresses',
    ],
  },
  costs: {
    title: 'COST STRUCTURE',
    items: [
      'Development, support and security team',
      'Hosting, maps and SMS messages, which grow with use',
      'Training and support on the ground',
      'Audits, insurance, performance bond and source code escrow',
      'Data protection compliance and a possible hosting move',
      'Cash risk: public payments may arrive late',
    ],
  },
  revenue: {
    title: 'REVENUE STREAMS',
    items: [
      'Implementation, paid by accepted phase',
      'Maintenance and support, as a monthly fee',
      'Training, and developments ordered in writing',
      'Hosting and SMS at documented cost, with a yearly limit',
      'Possible share in services to businesses, if the State authorises it',
      'Not Biakam revenue: postage, PO boxes, customs duties or the sale of data',
    ],
  },
};

const BusinessModelCanvasPDFEnglish = () => {
  const generatePDF = () => buildCanvasPdf(CANVAS).save('Business-Model-Canvas-Biakam-Equatorial-Guinea-EN.pdf');

  return (
    <Button
      onClick={generatePDF}
      variant="outline"
      size="sm"
      className="gap-2"
    >
      <FileText className="h-4 w-4" />
      <Download className="h-4 w-4" />
      Business Model Canvas (EN)
    </Button>
  );
};

export default BusinessModelCanvasPDFEnglish;
