import React from 'react';
import { Button } from '@/components/ui/button';
import { Download, FileText } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { buildLegalPdf, type LegalDocument } from '@/lib/legalPdf';

// Model contract. The State is represented by the ministry in charge of Postal
// Services and owns the data; Biakam keeps its software and licenses it. Prices
// are left blank: they come from the award, not from this file.
const CONTRACT: LegalDocument = {
  title: [
    'CONTRATO DE SERVICIOS TECNOLÓGICOS',
    'Sistema Nacional de Direcciones Digitales (ConEG)',
    'Expediente núm. ____________',
  ],
  draftNote:
    'BORRADOR para negociación y revisión jurídica. No es una oferta ni obliga a las partes. Los espacios en blanco y los valores entre corchetes deben acordarse. Solo puede firmarse tras el procedimiento de contratación que corresponda.',
  footer: 'Borrador - Contrato de servicios ConEG',
  blocks: [
    { kind: 'heading', text: 'PARTES' },
    { kind: 'text', text: 'De una parte, la República de Guinea Ecuatorial, por medio del Ministerio encargado de los Servicios Postales [denominación oficial vigente], representado por D./D.ª ____________________, en virtud de ____________________ (en adelante, el MINISTERIO).' },
    { kind: 'text', text: 'De otra parte, Biakam S.L., con número de identificación fiscal ____________, domicilio en ____________________ e inscripción en el Registro de Contratistas del Estado núm. ____________, representada por D./D.ª ____________________ (en adelante, BIAKAM).' },
    { kind: 'text', text: 'Son organismos usuarios el Ministerio encargado de la Sanidad, el Ministerio encargado de la Seguridad Nacional, el Ministerio del Interior y Correos. Dan sus instrucciones por medio del MINISTERIO, salvo en la dirección de las emergencias de su competencia.' },

    { kind: 'heading', text: 'ANTECEDENTES' },
    { kind: 'list', items: [
      'I. El Decreto núm. ____/______ creó ConEG como servicio público y designó al MINISTERIO como responsable.',
      'II. BIAKAM ha desarrollado una plataforma que gestiona direcciones, domicilios, correos y emergencias.',
      'III. El contrato se adjudica conforme a la Ley 11/2025, de 12 de diciembre, de Contratos del Sector Público, mediante [licitación abierta / otro procedimiento], por resolución de fecha ____________. Si se ha usado el trato directo, su justificación se adjunta.',
      'IV. Existe crédito presupuestario suficiente, certificado con el núm. ____________.',
    ] },

    { kind: 'heading', text: 'I. OBJETO Y SERVICIOS' },
    { kind: 'article', title: '1. Objeto', paragraphs: ['BIAKAM implantará, mantendrá y dará soporte a la plataforma ConEG, y formará al personal nacional que la use y administre. El contrato no transmite a BIAKAM la gestión del servicio público ni potestades administrativas.'] },
    { kind: 'article', title: '2. Funciones incluidas', items: [
      'a) Registro Nacional de Direcciones: solicitudes, revisión, visitas de campo, códigos UAC y códigos cortos.',
      'b) Direcciones ciudadanas: domicilio, privacidad, verificación de residencia o propiedad y personas a cargo.',
      'c) Correos: oficinas, ventanilla, franqueo, asignación, reparto, prueba de entrega, recogidas, apartados, contra reembolso y correo internacional.',
      'd) Emergencias: registro de avisos, despacho por una persona, unidades, refuerzos y supervisión.',
      'e) Consulta pública por web y SMS, tarjetas con código QR y avisos por SMS.',
      'f) Sitio web, aplicación ConEG y aplicación ConEG Staff, en español, francés e inglés.',
    ], after: ['El estado de cada función al firmar se recoge en el Anexo 1. Lo que no figure en él no se considera incluido.'] },
    { kind: 'article', title: '3. Fases y aceptación', paragraphs: ['Los trabajos se dividen en las fases del Anexo 2. Cada entrega se prueba con criterios escritos. El MINISTERIO la acepta o la rechaza con motivos en 15 días hábiles. Si no responde, BIAKAM le enviará un recordatorio y el plazo se ampliará 10 días hábiles. Si tampoco responde, la entrega se considerará aceptada a efectos de pago, sin perjuicio de los defectos ocultos.'] },
    { kind: 'article', title: '4. Obligaciones de BIAKAM', items: [
      'a) Prestar los servicios con personal cualificado y suficiente.',
      'b) Corregir errores y vulnerabilidades sin coste adicional.',
      'c) Mantener al día la documentación técnica y los manuales.',
      'd) Informar cada mes sobre el servicio, los incidentes y la seguridad.',
      'e) Permitir auditorías y corregir sus hallazgos en el plazo acordado.',
      'f) Pedir autorización previa para subcontratar y responder de los subcontratistas.',
    ] },
    { kind: 'article', title: '5. Obligaciones del MINISTERIO', items: [
      'a) Nombrar a un director del contrato con capacidad de decisión.',
      'b) Aportar el personal que revisa direcciones, atiende las oficinas y despacha las emergencias.',
      'c) Facilitar el acceso a los locales, los datos y los organismos usuarios.',
      'd) Obtener las autorizaciones y aprobar las normas que necesite el sistema.',
      'e) Pagar en plazo las facturas conformes.',
    ] },

    { kind: 'heading', text: 'II. PROPIEDAD Y DATOS' },
    { kind: 'article', title: '6. Bienes del Estado', paragraphs: ['Son del Estado los datos, las bases de datos y su contenido, los códigos UAC y sus códigos cortos, la norma técnica, la denominación y la imagen de ConEG, los dominios de internet, las cuentas de las tiendas de aplicaciones y el número de SMS. BIAKAM los pondrá a nombre del Estado en [60 días].'] },
    { kind: 'article', title: '7. Software', items: [
      '1. BIAKAM conserva la propiedad del software que existía antes del contrato, identificado en el Anexo 1.',
      '2. BIAKAM concede al Estado una licencia permanente, irrevocable y sin coste adicional para usar, copiar, alojar, mantener y modificar ese software en los servicios públicos nacionales, por sí o por medio de terceros.',
      '3. Los desarrollos hechos y pagados con este contrato son propiedad del Estado. BIAKAM puede reutilizar conocimientos generales, pero no datos ni información confidencial.',
      '4. Los componentes de código abierto o de terceros se rigen por sus licencias y se enumeran en el Anexo 1.',
    ] },
    { kind: 'article', title: '8. Depósito del código fuente', paragraphs: [
      'BIAKAM depositará ante un tercero independiente el código fuente, la estructura de la base de datos y las instrucciones para instalar el sistema. El depósito se hará en los 30 días siguientes a la firma, se actualizará con cada versión principal y al menos cada 6 meses, y se probará una vez al año.',
      'El depositario lo entregará al Estado en caso de insolvencia, abandono del servicio, incumplimiento grave no corregido o terminación del contrato.',
    ] },
    { kind: 'article', title: '9. BIAKAM como encargado del tratamiento', paragraphs: ['Conforme al artículo 8 de la Ley 1/2016, de 22 de julio, de Protección de Datos Personales, BIAKAM:'], items: [
      'a) Trata los datos solo según las instrucciones escritas del MINISTERIO y nunca para fines propios.',
      'b) No los vende, cede ni usa para publicidad, perfiles o entrenamiento de sistemas de inteligencia artificial.',
      'c) Limita el acceso a las personas que lo necesiten, obligadas a guardar secreto.',
      'd) Ayuda a responder en 15 días a las peticiones de rectificación y cancelación.',
      'e) Impone las mismas obligaciones a los subencargados del Anexo 4.',
      'f) Devuelve los datos al terminar y destruye las copias, con certificado.',
    ] },
    { kind: 'article', title: '10. Alojamiento y transferencias', paragraphs: [
      'El Anexo 4 indica cada proveedor, el país y los datos que trata. A la fecha de este borrador, la base de datos está alojada en Estados Unidos.',
      'No se cargarán datos personales reales de la primera fase hasta que exista la autorización del artículo 27 de la Ley 1/2016 o esté documentada la excepción del artículo 28 que corresponda. Cualquier cambio de país o proveedor necesita autorización escrita.',
      'BIAKAM presentará en 6 meses un plan, con costes, para trasladar el sistema a otro alojamiento o a un centro nacional.',
    ] },
    { kind: 'article', title: '11. Seguridad', items: [
      'a) Acceso por función y área, con registro de las acciones sensibles.',
      'b) Cifrado de las comunicaciones y de los datos de quien avisa de una emergencia.',
      'c) Segundo factor de acceso para el personal, en un plazo de [6 meses]. Esta función no existe a la fecha del borrador.',
      'd) Prueba de intrusión anual por un tercero independiente.',
      'e) Copias diarias y dos pruebas de recuperación al año.',
      'f) Aviso de toda brecha en 24 horas desde que se conozca, con sus efectos y las medidas tomadas.',
    ] },

    { kind: 'heading', text: 'III. NIVEL DE SERVICIO Y PRECIO' },
    { kind: 'article', title: '12. Nivel de servicio', paragraphs: ['Los valores siguientes son objetivos contractuales por acordar. No describen resultados ya medidos.'] },
    { kind: 'table', columns: ['Indicador', 'Objetivo', 'Medición'], widths: [40, 30, 30], rows: [
      ['Disponibilidad mensual', '[99,5 %]', 'Supervisión externa. No cuentan las paradas avisadas con 5 días'],
      ['Fallo crítico: emergencias o acceso caídos', 'Respuesta en [30 min], solución en [4 h]', 'Todos los días, 24 horas'],
      ['Fallo grave: una función principal no sirve', 'Respuesta en [4 h], solución en [2 días hábiles]', 'Registro de incidencias'],
      ['Fallo leve', 'Respuesta en [2 días hábiles], solución en la siguiente versión', 'Registro de incidencias'],
      ['Pérdida máxima de datos', '[24 h]', 'Prueba de recuperación'],
      ['Tiempo máximo de recuperación', '[8 h]', 'Prueba de recuperación'],
    ] },
    { kind: 'text', text: 'Por cada [0,5] puntos por debajo del objetivo de disponibilidad se descuenta el [5 %] de la cuota mensual, con un límite del [25 %]. Tres meses de incumplimiento en un año permiten resolver el contrato.' },
    { kind: 'article', title: '13. Continuidad de las emergencias', paragraphs: ['Los teléfonos 114, 115 y 116 no dependen de la plataforma. Cada servicio mantendrá un procedimiento manual y lo probará con BIAKAM dos veces al año. BIAKAM no responde de las decisiones de despacho, que toma el personal de cada servicio.'] },
    { kind: 'article', title: '14. Precio', paragraphs: ['El precio es el de la adjudicación, en francos CFA (XAF), sin impuestos.'] },
    { kind: 'table', columns: ['Concepto', 'Importe (XAF)', 'Pago'], widths: [45, 25, 30], rows: [
      ['Implantación, por fase', '____________', 'Tras la aceptación de cada fase'],
      ['Mantenimiento y soporte, por mes', '____________', 'Mensual, menos los descuentos'],
      ['Alojamiento, mapas y SMS', '____________', 'Coste justificado, con límite anual'],
      ['Formación, por grupo', '____________', 'Tras impartirla'],
      ['Desarrollos nuevos, por jornada', '____________', 'Con encargo previo y escrito'],
      ['Precio máximo total', '____________', 'No puede superarse sin modificación'],
    ] },
    { kind: 'article', title: '15. Pago', items: [
      '1. Las facturas conformes se pagan en [60 días]. El retraso genera el interés legal.',
      '2. El precio puede revisarse una vez al año, con un índice oficial acordado y un máximo del [3 %].',
      '3. Si el retraso supera [90 días], BIAKAM puede suspender los desarrollos nuevos, con 30 días de aviso. No puede suspender la operación, la seguridad, las emergencias ni el acceso a los datos.',
    ] },
    { kind: 'article', title: '16. Servicios a empresas', paragraphs: ['El acceso de empresas a la comprobación de direcciones requiere autorización del MINISTERIO, tarifas públicas e iguales para todos y ausencia de datos personales sin base legal. Los ingresos son del Estado. La remuneración de BIAKAM por este servicio, si la hay, se fija en el Anexo 3.', 'El registro y la consulta de direcciones son gratuitos para los ciudadanos.'] },
    { kind: 'article', title: '17. Sin exclusividad', paragraphs: ['El Estado puede contratar otros sistemas o proveedores, y conectarlos con ConEG mediante interfaces documentadas. BIAKAM puede ofrecer su software a otros clientes, sin usar los datos ni la marca del Estado.'] },

    { kind: 'heading', text: 'IV. PERSONAL, CONTROL Y RESPONSABILIDAD' },
    { kind: 'article', title: '18. Capacidad nacional', paragraphs: ['BIAKAM formará a un equipo técnico nacional de al menos [6] personas. Al terminar el segundo año, ese equipo deberá poder administrar el sistema, restaurar una copia e instalar una versión. Esta capacidad se comprobará con una prueba práctica.'] },
    { kind: 'article', title: '19. Seguimiento', paragraphs: ['Un comité con representantes del MINISTERIO, los organismos usuarios y BIAKAM se reunirá cada mes. Revisará indicadores, riesgos y cambios, y levantará acta. No puede modificar el contrato.'] },
    { kind: 'article', title: '20. Modificaciones', paragraphs: ['Todo cambio de alcance, plazo o precio se acuerda por escrito, dentro de los límites de la Ley 11/2025 y con crédito previo.'] },
    { kind: 'article', title: '21. Garantía y seguros', paragraphs: ['BIAKAM constituirá una garantía del [5 %] del precio y mantendrá un seguro de responsabilidad profesional y riesgos informáticos de al menos ____________ XAF.'] },
    { kind: 'article', title: '22. Responsabilidad', paragraphs: ['Cada parte responde de los daños directos que cause. La responsabilidad anual de BIAKAM se limita al [100 %] del precio anual. El límite no se aplica en caso de dolo, negligencia grave, daños personales, incumplimiento de la protección de datos, violación del secreto o infracción de derechos de terceros.', 'BIAKAM defenderá al Estado frente a reclamaciones de terceros por la propiedad del software.'] },
    { kind: 'article', title: '23. Confidencialidad', paragraphs: ['Las partes guardarán secreto durante el contrato y [5 años] después. Para los datos personales el deber no tiene límite. El contrato y su precio son públicos, excepto las partes que comprometan la seguridad.'] },
    { kind: 'article', title: '24. Integridad', paragraphs: ['Las partes declaran que no han ofrecido ni recibido pagos o ventajas indebidas y que no existe conflicto de intereses sin comunicar. BIAKAM declarará quiénes son sus titulares reales. El incumplimiento permite resolver el contrato sin indemnización.'] },
    { kind: 'article', title: '25. Cesión y cambio de control', paragraphs: ['BIAKAM no puede ceder el contrato sin autorización escrita. Debe comunicar con antelación cualquier cambio de control.'] },
    { kind: 'article', title: '26. Fuerza mayor', paragraphs: ['Ninguna parte responde de hechos imprevisibles e inevitables. Debe avisar en 5 días y reducir sus efectos. Si duran más de [90 días], cualquiera puede resolver el contrato y se aplicará el plan de salida.'] },

    { kind: 'heading', text: 'V. DURACIÓN Y SALIDA' },
    { kind: 'article', title: '27. Duración', paragraphs: ['El contrato dura [4 años] desde la firma. Puede prorrogarse una vez, hasta [2 años], por acuerdo expreso y tras evaluar el servicio. No hay renovación automática. Al terminar la primera fase, el MINISTERIO puede no continuar y pagará solo lo aceptado.'] },
    { kind: 'article', title: '28. Resolución', items: [
      'a) Por incumplimiento grave no corregido en 30 días desde el aviso.',
      'b) Por insolvencia o abandono del servicio.',
      'c) Por interés público justificado, con 6 meses de aviso y pago de lo ejecutado y de los costes directos acreditados.',
      'd) Por impago superior a [180 días], a petición de BIAKAM y con 90 días de aviso.',
      'e) Por acuerdo entre las partes.',
    ] },
    { kind: 'article', title: '29. Intervención temporal', paragraphs: ['Si está en riesgo la continuidad del servicio, el MINISTERIO puede asumir su operación, por sí o por medio de un tercero, hasta que desaparezca la causa. BIAKAM facilitará los accesos y la ayuda necesarios.'] },
    { kind: 'article', title: '30. Plan de salida', items: [
      '1. BIAKAM entregará un plan de salida en los primeros 90 días y lo revisará cada año.',
      '2. Al terminar el contrato, por cualquier causa, prestará ayuda durante [12 meses] con los precios vigentes.',
      '3. Entregará los datos completos en formatos abiertos, el código, la configuración, las claves y la documentación.',
      '4. El Estado podrá seguir usando el sistema sin interrupción.',
      '5. BIAKAM destruirá sus copias cuando el Estado confirme por escrito que el traspaso ha terminado.',
    ] },

    { kind: 'heading', text: 'VI. DISPOSICIONES GENERALES' },
    { kind: 'article', title: '31. Ley aplicable y controversias', paragraphs: ['Se aplica la ley de Guinea Ecuatorial. Las partes intentarán resolver sus diferencias en 30 días mediante sus directivos y, después, en 60 días mediante mediación.', 'Si no hay acuerdo, la controversia se someterá a [los tribunales competentes de Guinea Ecuatorial / arbitraje de la Corte Común de Justicia y Arbitraje de la OHADA, si la ley permite al Estado someterse a él]. El servicio no se interrumpirá mientras tanto.'] },
    { kind: 'article', title: '32. Notificaciones', paragraphs: ['Se harán por escrito, con prueba de recepción, a las siguientes direcciones:'], items: [
      'a) MINISTERIO: Ministerio encargado de los Servicios Postales, a la atención de ____________________. Dirección y UAC: ____________________. Correo: ____________________.',
      'b) BIAKAM: a la atención de ____________________. Dirección y UAC: ____________________. Correo: ____________________.',
    ] },
    { kind: 'article', title: '33. Documentos y orden de prioridad', paragraphs: ['En caso de contradicción prevalecen, por este orden: la ley, el pliego de contratación, este contrato, sus anexos y la oferta de BIAKAM. La versión en español es la auténtica.'] },
    { kind: 'text', text: 'Firmado por duplicado en ______________________, a ____ de ____________ de ______.' },
    { kind: 'signatures', people: [
      { role: 'Por el MINISTERIO', body: 'Ministerio encargado de los Servicios Postales\nNombre y cargo' },
      { role: 'Por BIAKAM', body: 'Biakam S.L.\nNombre y cargo' },
    ] },

    { kind: 'pageBreak' },
    { kind: 'heading', text: 'ANEXOS' },
    { kind: 'article', title: 'Anexo 1. Situación de partida', paragraphs: ['Se completará con la versión del software, el inventario de componentes y el resultado de una prueba conjunta. El cuadro resume lo que se conoce a la fecha del borrador.'] },
    { kind: 'table', columns: ['Elemento', 'Situación', 'Trabajo pendiente'], widths: [30, 35, 35], rows: [
      ['Direcciones, domicilios, correos y emergencias', 'Desarrollado', 'Prueba de aceptación con cada organismo'],
      ['Sitio web y dos aplicaciones', 'Desarrollado, en tres idiomas', 'Publicación a nombre del Estado'],
      ['Localidades', '24, en 8 regiones', 'Ampliar la lista para la extensión nacional'],
      ['Código postal digital', 'No incluido', 'Añadirlo cuando se apruebe la norma'],
      ['Segundo factor de acceso', 'No disponible', 'Desarrollar en el plazo de la cláusula 11'],
      ['Conservación y borrado de datos', 'Funciones creadas, ejecución por confirmar', 'Programar y comprobar'],
      ['Alojamiento', 'Estados Unidos', 'Autorización o traslado, cláusula 10'],
    ] },
    { kind: 'article', title: 'Anexo 2. Fases y entregas' },
    { kind: 'table', columns: ['Fase', 'Plazo', 'Condición de aceptación'], widths: [36, 20, 44], rows: [
      ['1. Preparación: inventario, seguridad, autorizaciones y formación inicial', '[3 meses]', 'Inventario firmado, código en depósito y autorización de datos'],
      ['2. Primera ciudad', '[3 meses]', 'Personal formado y todos los procesos probados con casos reales'],
      ['3. Primera fase completa: Malabo, Bata y Ciudad de la Paz', '[9 meses]', 'Objetivos de direcciones, entregas y tiempos aprobados por el comité'],
      ['4. Extensión nacional', '[Según plan]', 'Aceptación por localidad'],
    ] },
    { kind: 'article', title: 'Anexo 3. Precios e ingresos por servicios a empresas', paragraphs: ['Desglose de la adjudicación y, si procede, remuneración por servicios a empresas: ____________________.'] },
    { kind: 'article', title: 'Anexo 4. Proveedores que tratan datos' },
    { kind: 'table', columns: ['Servicio', 'Proveedor y país', 'Datos', 'Base para la transferencia'], widths: [22, 28, 28, 22], rows: [
      ['Base de datos y funciones', 'Supabase, región este de Estados Unidos', 'Todos los del sistema', '[Autorización / excepción]'],
      ['SMS', 'Twilio, [país]', 'Teléfono y texto del aviso o de la consulta', '[Autorización / excepción]'],
      ['Mapas y otros', '[Por completar]', '[Por completar]', '[Por completar]'],
    ] },
  ],
};

export const BiakamGovernmentContractPDF: React.FC = () => {
  const { toast } = useToast();

  const generatePDF = () => {
    try {
      buildLegalPdf(CONTRACT).save('Contrato_Biakam_Gobierno_Guinea_Ecuatorial.pdf');
      toast({
        title: "Contrato generado",
        description: "El borrador del contrato se ha descargado",
      });
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast({
        title: "Error",
        description: "Hubo un problema al generar el contrato",
        variant: "destructive",
      });
    }
  };

  return (
    <Button onClick={generatePDF} variant="outline" className="gap-2">
      <FileText className="h-4 w-4" />
      <Download className="h-4 w-4" />
      Descargar Contrato Biakam-Gobierno
    </Button>
  );
};
