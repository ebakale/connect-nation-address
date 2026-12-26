import React from 'react';
import { Button } from '@/components/ui/button';
import { Download, Scale } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { buildLegalPdf, type LegalDocument } from '@/lib/legalPdf';
import { EMERGENCY_NUMBERS } from '@/lib/emergencyNumbers';

// The decree creates the system and its public data files. It names no company,
// price or exclusivity: the operator is chosen under the public contracts law.
// The reasoning is in docs/marco-legislativo-coneg.md.
const DECREE: LegalDocument = {
  title: [
    'REPÚBLICA DE GUINEA ECUATORIAL',
    'DECRETO Núm. ____/______, de fecha ____ de ____________',
    'por el que se crea el Sistema Nacional de Direcciones Digitales (ConEG) y sus ficheros públicos de datos',
  ],
  draftNote:
    'BORRADOR para revisión jurídica. No tiene valor oficial. Los espacios en blanco y los textos entre corchetes deben completarse o confirmarse antes de su tramitación.',
  footer: 'Borrador - Decreto de creación de ConEG',
  blocks: [
    { kind: 'heading', text: 'EXPOSICIÓN DE MOTIVOS' },
    { kind: 'text', text: 'Muchas viviendas, comercios y servicios del país no tienen una dirección que permita encontrarlos con seguridad. Esto dificulta el reparto del correo, la llegada de los servicios de emergencia y la prestación de otros servicios públicos.' },
    { kind: 'text', text: 'El Sistema Nacional de Direcciones Digitales asigna a cada lugar un código único y permite a cada persona declarar su domicilio. El código complementa la calle o el punto de referencia, que siguen siendo válidos.' },
    { kind: 'text', text: 'El artículo 29 de la Ley Fundamental reserva al sector público los servicios de correos y telecomunicaciones. La Ley 1/2016, de 22 de julio, de Protección de Datos Personales, exige que los ficheros públicos se creen por decreto y fija su contenido mínimo. El presente Decreto cumple esa exigencia.' },
    { kind: 'text', text: 'En su virtud, a propuesta del Ministerio encargado de los Servicios Postales, con los informes de los ministerios interesados y previa deliberación del Consejo de Ministros en su reunión de fecha ____________,' },
    { kind: 'text', text: 'DISPONGO:', bold: true },

    { kind: 'heading', text: 'CAPÍTULO I. DISPOSICIONES GENERALES' },
    { kind: 'article', title: 'Artículo 1. Objeto', paragraphs: ['Se crea el Sistema Nacional de Direcciones Digitales, en adelante ConEG, como servicio público de ámbito nacional. El presente Decreto regula su organización, su puesta en marcha y sus ficheros públicos de datos.'] },
    { kind: 'article', title: 'Artículo 2. Definiciones', items: [
      'a) UAC: código único que identifica un lugar.',
      'b) Código corto: versión abreviada del UAC para uso oral o por SMS.',
      'c) NAR: Registro Nacional de Direcciones. Contiene los lugares y sus códigos.',
      'd) CAR: Registro de Direcciones Ciudadanas. Contiene el domicilio y las demás direcciones que declara cada persona.',
      'e) Operador: persona o entidad contratada para prestar servicios tecnológicos al sistema.',
    ] },
    { kind: 'article', title: 'Artículo 3. Principios', items: [
      'a) Gratuidad del registro para el uso personal.',
      'b) Un solo código por lugar. Los códigos no se reutilizan.',
      'c) Decisión humana: ninguna dirección entra en el NAR ni se rechaza de forma automática.',
      'd) Uso de los datos necesarios y durante el tiempo necesario.',
      'e) Separación entre quien realiza el trabajo y quien lo supervisa.',
      'f) Inclusión: existirá siempre una alternativa para quien no tenga teléfono, internet o UAC.',
    ] },
    { kind: 'article', title: 'Artículo 4. Titularidad pública', paragraphs: [
      'El Estado es titular de los códigos, los registros, los datos y la denominación ConEG. El Estado dispondrá, además, de derechos permanentes de uso del software necesarios para dar continuidad al servicio.',
      'Ningún contrato podrá transmitir la titularidad de los datos ni impedir el cambio de operador.',
    ] },

    { kind: 'heading', text: 'CAPÍTULO II. EL CÓDIGO UAC' },
    { kind: 'article', title: 'Artículo 5. Formato y efectos', paragraphs: [
      'El UAC se compone del código del país, la región, la localidad, una secuencia y caracteres de control. Ejemplo: GQ-BN-MAL-001A23-PB. Su código corto tiene la forma MAL-4821-7.',
      'El UAC es un código oficial de localización ante la Administración. No acredita por sí solo la propiedad, la residencia ni la legalidad de una construcción.',
    ] },
    { kind: 'article', title: 'Artículo 6. Relación con el código postal', paragraphs: ['El código postal identifica una zona de reparto y el UAC, un lugar dentro de ella. El Ministerio encargado de los Servicios Postales aprobará una norma técnica única para ambos, de acuerdo con el Sistema Nacional de Códigos Postales Digitales.'] },

    { kind: 'heading', text: 'CAPÍTULO III. REGISTRO DE DIRECCIONES' },
    { kind: 'article', title: 'Artículo 7. Solicitud', paragraphs: ['Cualquier persona puede solicitar el registro de una dirección por la web o la aplicación, o mediante un agente de campo. La solicitud indicará la calle o un punto de referencia, la localidad, la región y la posición.'] },
    { kind: 'article', title: 'Artículo 8. Revisión y resolución', items: [
      '1. Un verificador o registrador competente en el área decide sobre la solicitud. Su identidad queda registrada.',
      '2. La comprobación automática y la visita de campo sirven de apoyo. No sustituyen la decisión.',
      '3. La solicitud se resuelve en 15 días hábiles, o en 30 si se necesita una visita de campo.',
      '4. El rechazo se motiva. La persona puede corregir la solicitud y presentarla de nuevo.',
    ] },
    { kind: 'article', title: 'Artículo 9. Publicidad', paragraphs: ['Las direcciones residenciales son privadas. Las demás pueden consultarse en la búsqueda pública, salvo que existan razones de seguridad. La búsqueda pública nunca mostrará la identidad de los residentes.'] },
    { kind: 'article', title: 'Artículo 10. Domicilio declarado', paragraphs: ['La declaración en el CAR es voluntaria. Queda confirmada cuando la dirección declarada está verificada en el NAR. La persona elige el nivel de privacidad de cada dirección: privado, solo región o público. La residencia o la propiedad pueden verificarse con documentos y, si es necesario, con visita de campo y revisión legal.', 'El tutor declara la dirección de los menores y de las personas a su cargo.'] },
    { kind: 'article', title: 'Artículo 11. Reclamaciones', paragraphs: ['Las resoluciones pueden reclamarse ante el Ministerio encargado de los Servicios Postales en el plazo de [un mes], que resolverá en otro [mes]. Quedan a salvo los recursos previstos en las leyes.'] },

    { kind: 'heading', text: 'CAPÍTULO IV. ORGANIZACIÓN' },
    { kind: 'article', title: 'Artículo 12. Ministerio responsable', paragraphs: ['El Ministerio encargado de los Servicios Postales es el responsable y supervisor gubernamental de ConEG. Le corresponde dirigir el sistema, aprobar su norma técnica, gestionar el NAR y el CAR, supervisar al operador y publicar un informe anual.'] },
    { kind: 'article', title: 'Artículo 13. Otros ministerios', items: [
      `a) El Ministerio encargado de la Sanidad dirige las emergencias médicas, número ${EMERGENCY_NUMBERS.medical}.`,
      `b) El Ministerio encargado de la Seguridad Nacional dirige las emergencias policiales, número ${EMERGENCY_NUMBERS.police}.`,
      `c) El Ministerio del Interior dirige las emergencias por incendio, número ${EMERGENCY_NUMBERS.fire}.`,
      'd) El Ministerio encargado de las Obras Públicas y la ordenación del territorio coordina los nombres de vías, el urbanismo y el catastro.',
    ] },
    { kind: 'article', title: 'Artículo 14. Comisión Nacional de Direcciones', paragraphs: [
      'Se crea la Comisión Nacional de Direcciones, presidida por el Ministerio encargado de los Servicios Postales. La integran un representante de cada ministerio citado en el artículo 13, de los ministerios encargados de Justicia y de Hacienda, de Correos y de las autoridades locales.',
      'El Órgano Rector previsto en la Ley 1/2016 puede asistir como observador. El operador no es miembro.',
      'La Comisión coordina, propone normas y sigue los indicadores. No decide sobre direcciones concretas ni accede a datos personales. Se reúne al menos cada tres meses.',
    ] },

    { kind: 'heading', text: 'CAPÍTULO V. CORREOS Y EMERGENCIAS' },
    { kind: 'article', title: 'Artículo 15. Servicio postal', paragraphs: ['Correos usará el UAC para recibir, clasificar, repartir y seguir los envíos, y aceptará también las direcciones que no lo tengan. Las tarifas se aprobarán en francos CFA, serán públicas y todo cobro tendrá recibo.'] },
    { kind: 'article', title: 'Artículo 16. Emergencias', items: [
      '1. Los avisos se reciben por teléfono, por la web o por la aplicación.',
      '2. Un despachador decide la unidad que acude. El sistema solo propone.',
      '3. Los datos de quien avisa se guardan cifrados y cada lectura queda registrada.',
      '4. Los ministerios de las letras a), b) y c) del artículo 13 aprobarán un protocolo conjunto en 90 días. Incluirá un procedimiento manual para los casos en que el sistema no funcione.',
    ] },
    { kind: 'article', title: 'Artículo 17. Uso por la Administración', paragraphs: ['Los organismos públicos aceptarán el UAC en sus formularios en el plazo de 12 meses. No podrán denegar un trámite o un servicio por carecer de él.'] },

    { kind: 'heading', text: 'CAPÍTULO VI. PROTECCIÓN DE DATOS' },
    { kind: 'article', title: 'Artículo 18. Creación de ficheros', paragraphs: ['Se crean los ficheros públicos descritos en el Anexo, conforme a los artículos 17 y 19 de la Ley 1/2016. Se inscribirán en el Registro General antes de su puesta en marcha. Su modificación o supresión requiere una norma del mismo rango.'] },
    { kind: 'article', title: 'Artículo 19. Derechos de las personas', paragraphs: ['Toda persona puede acceder gratis a sus datos y pedir su rectificación o cancelación, que se atenderán en 15 días. Puede hacerlo por la aplicación, en la oficina designada o por escrito.'] },
    { kind: 'article', title: 'Artículo 20. Comunicación de datos', paragraphs: ['Los datos se usarán solo para los fines del Anexo. Su comunicación a otro organismo o a una autoridad requiere una base legal, se limita a lo necesario y queda registrada.'] },
    { kind: 'article', title: 'Artículo 21. Alojamiento y transferencias al extranjero', paragraphs: [
      'Los datos personales solo podrán alojarse fuera del país con la autorización o la excepción previstas en los artículos 27 y 28 de la Ley 1/2016. El país y el proveedor se harán públicos.',
      'En 12 meses, el Ministerio responsable presentará al Consejo de Ministros un estudio sobre el alojamiento definitivo, que incluirá la opción nacional.',
    ] },
    { kind: 'article', title: 'Artículo 22. Seguridad', items: [
      'a) Acceso según la función y el área de cada empleado.',
      'b) Segundo factor de acceso para el personal en un plazo de 6 meses.',
      'c) Copias de seguridad y prueba de recuperación dos veces al año.',
      'd) Auditoría externa anual, con resumen público.',
      'e) Aviso de las brechas de seguridad al Ministerio responsable y al Órgano Rector en 72 horas.',
    ] },

    { kind: 'heading', text: 'CAPÍTULO VII. PUESTA EN MARCHA Y FINANCIACIÓN' },
    { kind: 'article', title: 'Artículo 23. Primera fase', paragraphs: ['La primera fase se desarrollará durante 12 meses en Malabo, Bata y Ciudad de la Paz. Al terminar, la Comisión publicará una evaluación. La extensión a otras localidades se aprobará por orden ministerial.'] },
    { kind: 'article', title: 'Artículo 24. Contratación del operador', paragraphs: ['El operador se seleccionará conforme a la Ley 11/2025, de 12 de diciembre, de Contratos del Sector Público. El contrato tendrá una duración limitada y contendrá, al menos, las obligaciones del encargado del tratamiento del artículo 8 de la Ley 1/2016, un plan de salida, el depósito del código fuente y el pago por resultados aceptados.'] },
    { kind: 'article', title: 'Artículo 25. Financiación', paragraphs: ['Los gastos se atenderán con los créditos que se aprueben en los Presupuestos Generales del Estado. Podrán aceptarse fondos de cooperación que no condicionen la titularidad ni el uso de los datos.'] },

    { kind: 'heading', text: 'DISPOSICIONES FINALES' },
    { kind: 'article', title: 'Primera. Desarrollo', paragraphs: ['El Ministerio encargado de los Servicios Postales, con los demás ministerios competentes, aprobará la norma técnica y el procedimiento de registro en el plazo de 90 días.'] },
    { kind: 'article', title: 'Segunda. Órgano Rector', paragraphs: ['Si el Órgano Rector de la Ley 1/2016 no estuviera constituido, el Gobierno aprobará el decreto que lo cree antes de iniciar la primera fase.'] },
    { kind: 'article', title: 'Tercera. Proyecto de ley', paragraphs: ['En los 6 meses siguientes a la evaluación de la primera fase, el Gobierno preparará un proyecto de Ley del Sistema Nacional de Direcciones. Las sanciones, las tasas y las obligaciones de los particulares se regularán por ley.'] },
    { kind: 'article', title: 'Cuarta. Derogación y entrada en vigor', paragraphs: ['Quedan derogadas las disposiciones de igual o inferior rango que se opongan al presente Decreto, que entrará en vigor el día siguiente al de su publicación en el Boletín Oficial del Estado.'] },
    { kind: 'text', text: 'Así lo dispongo por el presente Decreto, dado en ______________________, a ____ de ____________ de ______.' },
    { kind: 'signatures', people: [
      { role: 'El Presidente de la República', body: 'Nombre y firma' },
      { role: 'Ministerio encargado de los Servicios Postales', body: 'Refrendo, si procede' },
    ] },

    { kind: 'pageBreak' },
    { kind: 'heading', text: 'ANEXO. FICHEROS PÚBLICOS DE DATOS (artículo 19 de la Ley 1/2016)' },
    { kind: 'text', text: 'Datos comunes a todos los ficheros. Ubicación: [proveedor, ciudad y país del alojamiento]. Dirección para ejercer los derechos: [oficina, dirección y correo]. Los niveles de seguridad y los plazos de conservación son propuestas que debe confirmar el Órgano Rector.' },
    { kind: 'table', columns: ['Contenido', '1. Registro Nacional de Direcciones (NAR)', '2. Direcciones Ciudadanas (CAR)'], widths: [22, 39, 39], rows: [
      ['a) Finalidad y usos', 'Identificar lugares y darles un código', 'Saber qué dirección declara cada persona y verificar residencia o propiedad'],
      ['b) Personas afectadas', 'Solicitantes y titulares de direcciones', 'Ciudadanos, residentes, menores y personas a cargo'],
      ['c) Ubicación', 'La indicada arriba', 'La indicada arriba'],
      ['d) Datos', 'Dirección, posición, foto del lugar, motivo, solicitante y persona que decide', 'Nombre, contacto, direcciones e historial, privacidad, tutor, documentos de residencia o propiedad'],
      ['e) Recogida', 'Web, aplicación y agentes de campo', 'Declaración de la persona o de su tutor'],
      ['f) Comunicaciones', 'Público: solo direcciones no residenciales. Correos y emergencias: según su función', 'Correos y emergencias: según su función y base legal. Otros: con base legal o consentimiento'],
      ['g) Responsable', 'Ministerio encargado de los Servicios Postales', 'Ministerio encargado de los Servicios Postales'],
      ['h) Derechos', 'Oficina indicada arriba', 'Oficina indicada arriba'],
      ['i) Seguridad', '[Medio]', '[Alto]'],
      ['Conservación', 'Permanente para la dirección. Solicitudes rechazadas: archivo a los 6 meses y anonimización a los 24', 'Mientras la persona mantenga el registro. Historial: [5 años]'],
    ] },
    { kind: 'table', columns: ['Contenido', '3. Emergencias médicas y por incendio', '4. Incidentes policiales'], widths: [22, 39, 39], rows: [
      ['a) Finalidad y usos', 'Recibir avisos y enviar ayuda', 'Recibir avisos y enviar unidades. Fichero específico, según el artículo 18 de la Ley 1/2016'],
      ['b) Personas afectadas', 'Quien avisa, personas atendidas y personal', 'Quien avisa, personas implicadas y personal'],
      ['c) Ubicación', 'La indicada arriba', 'La indicada arriba'],
      ['d) Datos', 'Contacto cifrado, lugar, mensaje, datos de salud imprescindibles, unidad y tiempos', 'Contacto cifrado, lugar, mensaje, notas, pruebas, unidad y tiempos'],
      ['e) Recogida', 'Llamada, web, aplicación y personal en el lugar', 'Llamada, web, aplicación y personal en el lugar'],
      ['f) Comunicaciones', 'Entre servicios que atienden el mismo incidente', 'Entre servicios que atienden el mismo incidente y autoridad judicial, según la ley'],
      ['g) Responsable', 'Ministerio encargado de la Sanidad y Ministerio del Interior, cada uno en su servicio', 'Ministerio encargado de la Seguridad Nacional'],
      ['h) Derechos', 'Oficina indicada arriba', 'Oficina indicada arriba, con las excepciones de la ley'],
      ['i) Seguridad', '[Alto]', '[Alto]'],
      ['Conservación', '[2 años], después anónimos', '[5 años] o hasta que dejen de ser necesarios'],
    ] },
    { kind: 'table', columns: ['Contenido', '5. Servicio postal', '6. Usuarios, SMS y registro de actividad'], widths: [22, 39, 39], rows: [
      ['a) Finalidad y usos', 'Gestionar envíos, cobros, apartados, recogidas y aduana', 'Dar acceso, enviar avisos, atender consultas por SMS y controlar el uso'],
      ['b) Personas afectadas', 'Remitentes, destinatarios, titulares de apartados y personal', 'Usuarios, personal y personas que consultan por SMS'],
      ['c) Ubicación', 'La indicada arriba', 'La indicada arriba'],
      ['d) Datos', 'Nombre, teléfono, dirección, envío, cobros y prueba de entrega (firma, foto o datos parciales del documento)', 'Nombre, contacto, función, área, teléfono, consultas y acciones realizadas'],
      ['e) Recogida', 'Ventanilla, aplicación, importación y correo internacional', 'Alta de usuario, SMS y uso del sistema'],
      ['f) Comunicaciones', 'Aduanas y operadores postales, para cada envío', 'Proveedor de SMS y organismos de control'],
      ['g) Responsable', 'Ministerio encargado de los Servicios Postales, por medio de Correos', 'Ministerio encargado de los Servicios Postales'],
      ['h) Derechos', 'Oficina indicada arriba', 'Oficina indicada arriba'],
      ['i) Seguridad', '[Medio]', '[Medio]'],
      ['Conservación', '[2 años]. Cobros: el plazo contable aplicable', 'Consultas por SMS: 90 días. Registro de actividad: [2 años]'],
    ] },
  ],
};

export const PresidentialDecreePDF: React.FC = () => {
  const { toast } = useToast();

  const generatePDF = () => {
    try {
      buildLegalPdf(DECREE).save('Decreto_Presidencial_Sistema_Direcciones_Digitales.pdf');
      toast({
        title: "PDF generado",
        description: "El borrador del Decreto Presidencial se ha descargado",
      });
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast({
        title: "Error",
        description: "Hubo un problema al generar el PDF",
        variant: "destructive",
      });
    }
  };

  return (
    <Button onClick={generatePDF} variant="outline" className="gap-2">
      <Scale className="h-4 w-4" />
      <Download className="h-4 w-4" />
      Descargar Decreto Presidencial
    </Button>
  );
};
