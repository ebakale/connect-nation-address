import { Button } from './ui/button';
import { Download, FileText } from 'lucide-react';
import { buildCanvasPdf, type BusinessCanvas } from '@/lib/canvasPdf';

// The English version, BusinessModelCanvasPDFEnglish, says the same: change both.
const CANVAS: BusinessCanvas = {
  title: 'LIENZO DEL MODELO DE NEGOCIO - BIAKAM',
  subtitle: 'ConEG, Sistema Nacional de Direcciones Digitales de Guinea Ecuatorial',
  footer: 'Biakam. Documento de trabajo, diciembre de 2026. Los ingresos dependen de la adjudicación de un contrato público.',
  partners: {
    title: 'SOCIOS CLAVE',
    items: [
      'Ministerio encargado de los Servicios Postales: socio principal y supervisor gubernamental',
      'Ministerio encargado de la Sanidad: emergencias médicas (116)',
      'Ministerio encargado de la Seguridad Nacional: emergencias policiales (114)',
      'Ministerio del Interior: emergencias por incendio (115)',
      'Correos: oficinas, ventanilla y reparto',
      'Autoridades locales: calles y puntos de referencia',
      'Autoridad de protección de datos (Ley 1/2016)',
      'Operadores de telecomunicaciones y proveedor de SMS',
      'Proveedores de alojamiento y de mapas',
      'Unión Postal Universal: normas de direcciones y envíos',
    ],
  },
  activities: {
    title: 'ACTIVIDADES CLAVE',
    items: [
      'Mantener y mejorar la plataforma y las dos aplicaciones',
      'Formar al personal de registro, correos y emergencias',
      'Apoyar el despliegue por localidades',
      'Soporte, seguridad y copias',
      'Conectar con otros sistemas públicos',
    ],
  },
  resources: {
    title: 'RECURSOS CLAVE',
    items: [
      'Software de Biakam, con licencia para el Estado',
      'Equipo técnico y formadores locales',
      'Alojamiento, mapas y SMS',
      'Conocimiento de los procesos públicos',
      'Los datos y los códigos son del Estado, no de Biakam',
    ],
  },
  value: {
    title: 'PROPUESTA DE VALOR',
    items: [
      'Un código único para cada lugar, con versión corta para teléfono y SMS',
      'Sirve con calle o con punto de referencia',
      'Cada dirección la aprueba una persona responsable de su área',
      'Los domicilios son privados y cada persona elige qué se ve',
      'Emergencias: lugar exacto, unidad adecuada y seguimiento del caso',
      'Correos: todo el recorrido, desde la ventanilla hasta la prueba de entrega',
      'Tarifas, recibos, apartados, recogidas y correo internacional',
      'Captura de direcciones sin conexión y consulta por SMS sin internet',
      'Español, francés e inglés',
      'Un solo sistema para varios ministerios, con acceso según la función',
    ],
  },
  relationships: {
    title: 'RELACIÓN CON CLIENTES',
    items: [
      'Comité mensual con el ministerio responsable',
      'Formación presencial y manuales',
      'Soporte con plazos acordados',
      'Transparencia: informes y auditorías',
      'Traspaso de capacidad al equipo nacional',
    ],
  },
  channels: {
    title: 'CANALES',
    items: [
      'Contratación pública (Ley 11/2025)',
      'Sitio web y aplicación ConEG',
      'Aplicación ConEG Staff para el personal',
      'Oficinas de Correos y agentes de campo',
      'SMS y teléfonos de emergencia',
      'Interfaces para otros sistemas',
    ],
  },
  segments: {
    title: 'SEGMENTOS DE CLIENTES',
    items: [
      'Cliente que paga: el Estado, por medio del Ministerio encargado de los Servicios Postales',
      'Organismos usuarios: Correos, Policía, Bomberos, servicios médicos y registro de direcciones',
      'Usuarios sin coste: ciudadanos, residentes y visitantes',
      'Personas sin internet o sin teléfono inteligente, mediante SMS y agentes',
      'Empresas que registran su dirección',
      'Más adelante, y con autorización del Estado: reparto, banca, telecomunicaciones y servicios básicos que necesiten comprobar direcciones',
    ],
  },
  costs: {
    title: 'ESTRUCTURA DE COSTES',
    items: [
      'Equipo de desarrollo, soporte y seguridad',
      'Alojamiento, mapas y mensajes SMS, que crecen con el uso',
      'Formación y apoyo sobre el terreno',
      'Auditorías, seguros, garantía y depósito del código',
      'Cumplimiento de la protección de datos y posible traslado del alojamiento',
      'Riesgo de caja: los pagos públicos pueden retrasarse',
    ],
  },
  revenue: {
    title: 'FUENTES DE INGRESOS',
    items: [
      'Implantación, pagada por fases aceptadas',
      'Mantenimiento y soporte, con cuota mensual',
      'Formación y desarrollos encargados por escrito',
      'Alojamiento y SMS al coste justificado, con límite anual',
      'Posible participación en servicios a empresas, si el Estado la autoriza',
      'No son ingresos de Biakam: el franqueo, los apartados, los aranceles ni la venta de datos',
    ],
  },
};

const BusinessModelCanvasPDF = () => {
  const generatePDF = () => buildCanvasPdf(CANVAS).save('Business-Model-Canvas-Biakam-Guinea-Ecuatorial.pdf');

  return (
    <Button
      onClick={generatePDF}
      variant="outline"
      size="sm"
      className="gap-2"
    >
      <FileText className="h-4 w-4" />
      <Download className="h-4 w-4" />
      Lienzo de Modelo de Negocio
    </Button>
  );
};

export default BusinessModelCanvasPDF;
