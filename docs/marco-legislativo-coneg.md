# Marco legislativo de ConEG

## Propuesta de normas para el Sistema Nacional de Direcciones Digitales

**Versión:** 2.0 (borrador de trabajo)
**Fecha:** diciembre de 2026
**Sustituye a:** versión 1.0, de marzo de 2026
**Ministerio impulsor:** Ministerio encargado de los Servicios Postales

> Este documento es una propuesta técnica. No es un dictamen jurídico: antes de tramitar cualquier texto debe revisarlo un jurista de Guinea Ecuatorial. Los puntos que hay que confirmar están en el [apartado 12](#12-puntos-que-debe-confirmar-un-jurista).

---

## Índice

1. [Resumen](#1-resumen)
2. [De qué se parte](#2-de-qué-se-parte)
3. [Principios](#3-principios)
4. [Quién hace qué](#4-quién-hace-qué)
5. [Decreto de creación](#5-decreto-de-creación)
6. [Ley del Sistema Nacional de Direcciones](#6-ley-del-sistema-nacional-de-direcciones)
7. [Protección de datos](#7-protección-de-datos)
8. [Servicio postal](#8-servicio-postal)
9. [Emergencias](#9-emergencias)
10. [Uso por la Administración, catastro y datos abiertos](#10-uso-por-la-administración-catastro-y-datos-abiertos)
11. [Contratación, orden de trabajo e indicadores](#11-contratación-orden-de-trabajo-e-indicadores)
12. [Puntos que debe confirmar un jurista](#12-puntos-que-debe-confirmar-un-jurista)
13. [Fuentes](#13-fuentes)

---

## 1. Resumen

ConEG da a cada lugar un código único (UAC), registra quién vive dónde y usa esa información para los correos y las emergencias. Para funcionar como servicio público necesita una base legal, pero no hace falta crearla toda desde cero.

| Paso | Instrumento | Para qué | Cuándo |
| --- | --- | --- | --- |
| 1 | Decreto de creación | Crear el sistema, designar al ministerio responsable y crear los ficheros públicos de datos | Mes 0 |
| 2 | Puesta en marcha del Órgano Rector de la Ley 1/2016 | Autorizar y vigilar el tratamiento de datos, incluido el alojamiento en el extranjero | Antes de tratar datos reales a escala |
| 3 | Órdenes y protocolos ministeriales | Norma técnica del UAC, procedimiento de registro, tarifas postales, protocolo de emergencias | Meses 1 a 6 |
| 4 | Contratación conforme a la Ley 11/2025 | Elegir al operador tecnológico | En paralelo a los pasos 2 y 3 |
| 5 | Ley del Sistema Nacional de Direcciones | Valor legal de la dirección, obligaciones, cesión de datos y sanciones | Tras evaluar la primera fase |
| 6 | Reformas postal, de protección de datos y catastral | Completar lo que las normas vigentes no cubren | Después de la ley |

**Lo más urgente.** El sistema está hoy alojado en Estados Unidos. La Ley 1/2016 exige autorización previa para transferir datos personales a países sin protección comparable, salvo excepciones, y trata la transferencia no autorizada como infracción muy grave. Esto debe resolverse antes de ampliar el registro de personas.

---

## 2. De qué se parte

### Normas que ya existen

| Norma | Qué aporta a ConEG |
| --- | --- |
| Ley Fundamental, art. 29 | Reserva al sector público el correo, las telecomunicaciones y el transporte. El Estado puede delegar, conceder o asociarse con particulares en la forma que establezca la ley |
| Ley Fundamental, art. 13 | Protege el domicilio y el secreto de las comunicaciones |
| Ley Fundamental, art. 69 | Indica las materias que solo puede regular una ley, entre ellas los derechos, las concesiones, las penas y los tributos |
| Ley Fundamental, art. 81 | Limita los decretos-leyes al periodo entre sesiones del Parlamento, con autorización de la Cámara de los Diputados |
| Ley 1/2016, de 22 de julio, de Protección de Datos Personales | Regula los ficheros públicos, los derechos de las personas, los encargados del tratamiento, las transferencias internacionales y las sanciones |
| Ley 11/2025, de 12 de diciembre, de Contratos del Sector Público | Regula cómo contrata el Estado. La licitación abierta es la regla y el trato directo, la excepción justificada |
| Decreto-Ley 02/2026, de 17 de junio | Fija los nombres actuales de los ministerios |

### Lo que falta

- Una norma que cree el sistema y designe a su responsable.
- El decreto que crea los ficheros públicos de datos, exigido por los artículos 17 y 19 de la Ley 1/2016.
- La autorización o la excepción que ampare el alojamiento de datos fuera del país.
- El valor legal de una dirección ConEG ante la Administración, los tribunales y las empresas.
- La relación entre el UAC y el Sistema Nacional de Códigos Postales Digitales que el Ministerio de Transportes, Telecomunicaciones y Aviación Civil anunció para julio-diciembre de 2026.

### UAC y código postal digital

Los dos deben formar un solo sistema, no competir:

- El **código postal** identifica una zona de reparto.
- El **UAC** identifica un lugar concreto dentro de ella.

Se propone una sola norma técnica, aprobada por el Ministerio encargado de los Servicios Postales, que asigne a cada UAC su código postal. El sistema tendrá que incorporar ese campo cuando se aprueben los códigos.

---

## 3. Principios

| Principio | Qué significa | Referencia |
| --- | --- | --- |
| Bien público | Los códigos, los registros y la marca son del Estado, aunque opere una empresa | Irlanda: la propiedad intelectual de Eircode es del ministro. La UPU trata las direcciones como infraestructura pública |
| Un lugar, un código | Cada entrada de edificio tiene un solo código; las viviendas de dentro se distinguen por planta y puerta. Los códigos no se reutilizan | Se evita la crítica hecha en Ghana a los varios códigos por propiedad |
| Complementar, no sustituir | El UAC se añade a la calle o al punto de referencia, que siguen siendo válidos | India: DIGIPIN es una capa añadida a la dirección postal |
| Decide una persona | Ninguna dirección se aprueba o rechaza de forma automática | Así funciona ConEG |
| Nadie queda fuera | No se niega un servicio por no tener UAC. Hay alternativa sin teléfono ni internet | Agentes de campo, ventanilla y consulta por SMS |
| Los datos justos | Solo se piden los necesarios y se guardan el tiempo necesario | Ley 1/2016, arts. 6 y 7 |
| Quien hace no supervisa | El personal hace el trabajo; el supervisor lo controla | Regla que aplica la base de datos |
| Sin dependencia de un proveedor | El Estado puede cambiar de operador sin perder datos ni servicio | Banco Mundial, guía de cláusulas contractuales de 2019 |

---

## 4. Quién hace qué

Los ministerios se nombran por su función, para que las normas sigan siendo válidas si cambia su nombre. El cuadro indica el nombre actual que parece corresponder.

| Función | Papel en ConEG | Nombre actual, por confirmar |
| --- | --- | --- |
| **Servicios Postales** | **Socio principal y supervisor gubernamental.** Responsable del sistema, del registro nacional de direcciones y del servicio postal. Preside la Comisión | Transportes, Telecomunicaciones y Aviación Civil |
| Sanidad | Emergencias médicas (116) | Sanidad e Infraestructuras Sanitarias |
| Seguridad Nacional | Emergencias policiales (114) | Seguridad Nacional |
| Interior | Emergencias por incendio (115) y enlace con las autoridades territoriales | Interior y Administración Territorial |
| Justicia | Protección de datos, registros y calidad jurídica de los textos | Justicia, Culto y Derechos Humanos |
| Hacienda | Presupuesto, tarifas y control del gasto | Hacienda, Presupuestos y Planificación Nacional |
| Obras Públicas y ordenación del territorio | Nombres de calles, urbanismo y catastro | Obras Públicas, Ordenación Territorial y Vivienda |

### Comisión Nacional de Direcciones

- **Preside:** el Ministerio encargado de los Servicios Postales.
- **Miembros:** los demás ministerios del cuadro, Correos y las autoridades locales. El Órgano Rector asiste como observador, para conservar su independencia.
- **Funciones:** proponer la norma técnica, coordinar a los ministerios, seguir los indicadores y publicar un informe anual.
- **Límite:** no aprueba direcciones concretas ni accede a datos personales.

El operador tecnológico no es miembro. Puede ser invitado a informar, sin voto.

---

## 5. Decreto de creación

**Instrumento:** Decreto en Consejo de Ministros. El borrador completo es el PDF «Decreto Presidencial».

### Qué puede hacer el decreto

- Crear el sistema como servicio público y designar al ministerio responsable.
- Reconocer el UAC como código oficial de la Administración.
- Crear los ficheros públicos de datos con el contenido del artículo 19 de la Ley 1/2016.
- Crear la Comisión y regular la primera fase.
- Fijar el procedimiento de registro, corrección y reclamación.

### Qué no debe hacer

- **Nombrar a una empresa, fijar su precio o darle exclusividad.** El operador se elige conforme a la Ley 11/2025.
- **Crear sanciones, tasas o limitaciones de derechos.** Son materias reservadas a la ley.
- **Obligar a los particulares a tener un UAC** para recibir un servicio.

### Primera fase

- Se propone cubrir **Malabo, Bata y Ciudad de la Paz**: las dos ciudades mayores y la capital declarada en enero de 2026.
- Duración de 12 meses, con evaluación pública antes de extender el sistema.
- La extensión sigue las 8 regiones y la lista oficial de localidades. El sistema tiene hoy 23; el plan de códigos postales prevé 100, por lo que habrá que ampliar la lista.

---

## 6. Ley del Sistema Nacional de Direcciones

**Instrumento:** Ley, tramitada ante el Parlamento Nacional (Cámara de los Diputados y Senado).
**Momento:** después de evaluar la primera fase, para legislar sobre resultados.

### Título I. Disposiciones generales

- Objeto, definiciones y ámbito nacional.
- El sistema es un servicio público y los registros son bienes del Estado.
- Derecho de toda persona a tener una dirección registrada, gratis para uso personal.

### Título II. El código UAC

- **Formato:** `GQ-BN-MAL-001A23-PB`, es decir, país, región, localidad, secuencia y caracteres de control. Las regiones siguen la norma ISO 3166-2:GQ.
- **Código corto:** `MAL-4821-7`, con un dígito de control, para decirlo por teléfono o enviarlo por SMS.
- Los códigos son únicos, permanentes y no se reutilizan.
- Un código corresponde a una entrada de edificio. Las viviendas, los locales y las oficinas de dentro se identifican por su planta y su puerta, que no forman parte del código.
- El código identifica un lugar. No acredita por sí solo la propiedad, la residencia ni la legalidad de una construcción.
- El formato detallado va en una orden ministerial, para poder ajustarlo sin cambiar la ley.

### Título III. Registro Nacional de Direcciones (NAR)

El NAR es el registro de los **lugares**: dónde están y qué código tienen.

- Una dirección entra solo cuando la aprueba un verificador o registrador de su área.
- La comprobación automática ordena el trabajo, pero no decide.
- La visita de campo informa, pero no decide.
- Todo rechazo lleva un motivo. La persona puede corregir la solicitud y enviarla de nuevo.
- Las direcciones residenciales son privadas por defecto. Las demás se publican.
- En el mapa para pedir una dirección, quien ha iniciado sesión puede ver el nombre, el lugar y el código de los edificios con viviendas registradas, nunca quién vive en ellos.
- Quien registra una institución demuestra con un documento que puede representarla.
- Plazo máximo de resolución: 15 días hábiles, o 30 si hace falta una visita de campo. El plazo se revisa con los datos de la primera fase.

### Título IV. Registro de Direcciones Ciudadanas (CAR)

El CAR es el registro de **quién vive dónde**. Contiene datos personales y necesita más protección que el NAR.

- Cada persona declara un domicilio principal y, si quiere, otras direcciones.
- La declaración queda confirmada cuando la dirección está verificada en el NAR. En un edificio con viviendas, un verificador la comprueba antes si la vivienda no está aprobada o si otra persona está o estuvo registrada en ella.
- La lista de viviendas de un edificio no es pública.
- Los documentos aportados son privados. El personal del registro del área los consulta solo mientras el caso está por decidir.
- La persona elige el nivel de privacidad de cada dirección:

| Nivel en el sistema | Significado |
| --- | --- |
| Privado (`PRIVATE`) | No aparece en búsquedas públicas |
| Solo región (`REGION_ONLY`) | Se muestra la región, no la dirección |
| Público (`PUBLIC`) | Se puede encontrar en la búsqueda pública |

- La residencia o la propiedad se verifican con documentos y, si hace falta, con visita y revisión legal.
- El tutor declara el domicilio de los menores y de las personas a su cargo. El sistema no guarda su número de identidad.
- El CAR no sustituye al registro civil, al censo ni al registro de la propiedad.

### Título V. Derechos y reclamaciones

- Acceso gratuito, rectificación y cancelación en el plazo de 15 días de la Ley 1/2016.
- Reclamación ante el Ministerio encargado de los Servicios Postales y, después, ante los tribunales.
- Derecho a saber qué organismo ha consultado los datos propios, con las excepciones que fije la ley.

### Título VI. Uso de los datos entre organismos

El artículo 21 de la Ley 1/2016 limita el intercambio de datos entre administraciones con competencias distintas. La ley debe autorizar de forma expresa:

- el uso de la dirección por los servicios de emergencia, solo para atender un incidente;
- la confirmación de una dirección a un organismo público, con respuesta de sí o no cuando sea suficiente;
- los usos estadísticos con datos anónimos.

Todo otro uso policial o judicial exige autorización judicial o la que establezca la ley. Las consultas quedan registradas.

### Título VII. Infracciones

- Dar datos falsos a sabiendas, alterar placas o códigos, y consultar o ceder datos sin autorización.
- Las sanciones por datos personales se remiten a la Ley 1/2016, para no castigar dos veces lo mismo.
- No es infracción no tener UAC ni equivocarse de buena fe.

---

## 7. Protección de datos

**No hace falta una ley nueva desde cero.** Ya existe la Ley 1/2016. Se propone aplicarla primero y mejorarla después.

### Aplicar la ley vigente

| Obligación | Artículo | Qué hay que hacer |
| --- | --- | --- |
| Crear los ficheros por decreto | 17 y 19 | Se incluyen en el anexo del decreto de creación |
| Inscribirlos en el Registro General | 33 | Inscripción antes de la puesta en marcha |
| Contrato escrito con el encargado | 8 | El operador trata los datos solo por instrucción del Estado, no los usa para sus fines y los devuelve o destruye al terminar |
| Informar a las personas | 9 | Aviso claro en el alta, en la app y en las oficinas |
| Atender derechos | 13 | Rectificación y cancelación en 15 días |
| Autorizar transferencias al extranjero | 27 y 28 | Ver más abajo |
| Limitar los datos policiales | 18 | Fichero específico y cancelación cuando dejen de ser necesarios |

### Órgano Rector

La ley prevé que se cree por decreto. La última información encontrada, de 2022, indicaba que todavía no funcionaba. Si sigue así, su creación es la primera medida, porque sin él nadie puede autorizar ni inscribir. Debe tener independencia, presupuesto y personal técnico, y no depender del operador.

### Alojamiento de los datos

Hoy la base de datos está en Estados Unidos. Hay tres caminos, compatibles entre sí:

1. **Regularizar:** pedir la autorización del artículo 27 o documentar la excepción del artículo 28 que se aplique, con garantías en el contrato.
2. **Trasladar** a un país con protección comparable reconocida por el Órgano Rector.
3. **Alojar en Guinea Ecuatorial**, cuando un centro de datos nacional pueda ofrecer electricidad, seguridad, copias y personal suficientes. Ya existe un plan técnico para ello.

Se propone empezar por el primero de inmediato y decidir entre los otros dos en un plazo de 12 meses. Exigir alojamiento nacional desde el primer día pondría en riesgo el servicio.

### Seguridad: lo que hay y lo que falta

| Ya funciona | Debe exigirse, con plazo |
| --- | --- |
| Acceso por rol y por área, aplicado por la base de datos | Segundo factor de acceso para el personal |
| Cifrado de los datos de quien avisa de una emergencia, y registro de cada lectura | Auditoría externa y prueba de intrusión anual |
| Registro de quién aprueba cada dirección | Prueba de recuperación de copias, al menos dos veces al año |
| Límite de consultas por SMS por teléfono, con registro guardado 90 días | Ejecución programada y comprobada de la política de conservación |

### Mejorar la ley después

No se han encontrado en la Ley 1/2016 reglas sobre estas materias. Se propone añadirlas:

- aviso de las brechas de seguridad al Órgano Rector en 72 horas y a las personas afectadas cuando haya riesgo alto;
- evaluación de impacto para tratamientos de riesgo;
- delegado de protección de datos en los organismos públicos;
- derecho a llevarse los datos propios;
- protección específica de la geolocalización.

También se propone estudiar la adhesión al Convenio de Malabo de la Unión Africana, si el país no es parte todavía.

---

## 8. Servicio postal

**Instrumento:** primero órdenes ministeriales; después, una ley postal si hay que regular concesiones, operadores privados o sanciones.

### Por orden ministerial

- **Tarifas de franqueo** en francos CFA, públicas y con recibo numerado. Toda anulación lleva motivo.
- **Quién paga:** el remitente o, si así se indica, el destinatario antes de la entrega.
- **Prueba de entrega:** firma, foto u otra prueba admitida por el sistema. Se fija su plazo de conservación.
- **Contra reembolso:** cobra el valor de la mercancía y se liquida por separado del franqueo.
- **Apartados de correos:** alquiler, renovación y entrega al titular.
- **Correo internacional:** numeración S10 de la UPU, retención en aduana, pago de aranceles, despacho y devolución. Los derechos los fija la autoridad aduanera.
- **Avisos por SMS**, con posibilidad de darse de baja.
- **Separación de funciones** entre ventanilla, despachador, repartidor y supervisor.

### Por ley

- Alcance del servicio postal universal y su financiación.
- Condiciones para operadores privados, dentro del artículo 29 de la Ley Fundamental.
- Secreto postal, responsabilidad por pérdida e indemnizaciones.

El envío con calle o punto de referencia se sigue aceptando. El UAC acelera la entrega, pero no es un requisito.

---

## 9. Emergencias

**Instrumento:** protocolo conjunto de los tres ministerios, aprobado por orden. No se propone un decreto-ley: la Ley Fundamental los limita a casos y momentos concretos, y aquí no hace falta.

### Números

| Servicio | Número | Ministerio |
| --- | --- | --- |
| Policía | **114** | El encargado de la Seguridad Nacional |
| Bomberos | **115** | Interior |
| Emergencias médicas | **116** | El encargado de la Sanidad |

Los números deben confirmarse de forma oficial antes de publicar la norma, porque hay listas publicadas que no coinciden. Un número único puede estudiarse más adelante; mientras tanto, los tres siguen activos.

### Contenido del protocolo

- **Origen del incidente:** llamada telefónica o aviso desde la web o la app.
- **Despacho humano:** el despachador de la ciudad decide qué unidad va. El sistema propone bomberos o ambulancias según el caso, pero no despacha solo.
- **Refuerzos:** los reconoce el despachador y los aprueba el supervisor. La alerta de agente caído tiene prioridad máxima.
- **Avisos duplicados:** el sistema los propone y una persona los une.
- **Datos de quien avisa:** cifrados, visibles solo para quien atiende el caso, con registro de cada lectura.
- **Domicilio:** la dirección se usa para llegar al lugar, no para vigilar a las personas.
- **Avisos falsos:** la sanción debe estar en una ley.
- **Continuidad:** si el sistema falla, las llamadas se atienden con el procedimiento manual.

ConEG no incluye control de fronteras ni análisis de inteligencia. Estas materias quedan fuera de este marco.

---

## 10. Uso por la Administración, catastro y datos abiertos

### Uso por la Administración

| Quién | Qué se propone |
| --- | --- |
| Organismos públicos | Aceptar el UAC en sus formularios en 12 meses, junto a la dirección habitual |
| Empresas de servicios, bancos y telecomunicaciones | Uso voluntario, con incentivos y acceso técnico igual para todos |
| Ciudadanos | Gratis y voluntario |

No se propone negar trámites, cuentas ni suministros a quien no tenga UAC. Tampoco dar ventaja en los contratos públicos a las empresas integradas con el sistema.

### Catastro y urbanismo

- Añadir el UAC como referencia en el catastro y en las licencias de obra nueva.
- Asignar los códigos de las nuevas urbanizaciones en la fase de planeamiento.
- Coordinar los nombres de calles y las placas con las autoridades locales.
- Mantener la separación: el catastro acredita la propiedad y ConEG, la ubicación.

### Datos abiertos

Publicar de forma gratuita la lista de localidades, calles, códigos postales y direcciones no residenciales, sin ningún dato personal. En Dinamarca, la apertura de los datos de direcciones dio beneficios directos de unos 62 millones de euros entre 2005 y 2009, con un coste de unos 2 millones.

---

## 11. Contratación, orden de trabajo e indicadores

### Contratación del operador

- Procedimiento conforme a la Ley 11/2025. Si se usa el trato directo, su justificación debe constar por escrito.
- Contrato por tiempo limitado, sin renovación automática. Irlanda contrató 10 años con prórroga limitada.
- El Estado conserva los datos, los códigos y la marca, y una licencia permanente de uso del software.
- Depósito del código fuente ante un tercero, con condiciones claras de entrega.
- Pagos por resultados aceptados y coste total publicado. En Ghana, el coste del sistema fue una de las principales críticas.
- Plan de salida, traspaso a otro operador y formación de personal nacional.

### Orden de trabajo

El mes 0 es la publicación del decreto.

| Meses | Trabajo | Condición para seguir |
| --- | --- | --- |
| Antes del 0 | Revisión jurídica, acuerdo entre ministerios, consulta pública | Texto aprobado en Consejo de Ministros |
| 0 a 3 | Comisión constituida, Órgano Rector en funciones, inscripción de ficheros, solución para el alojamiento | Autorización o excepción documentada |
| 1 a 6 | Norma técnica del UAC y del código postal, tarifas, protocolo de emergencias, contratación | Operador contratado y personal formado |
| 6 a 18 | Primera fase en Malabo, Bata y Ciudad de la Paz | Evaluación pública |
| 18 a 24 | Proyecto de ley al Parlamento Nacional | Ley aprobada |
| 24 a 48 | Extensión a las demás localidades, reformas postal y catastral | Revisión a los 4 años |

### Indicadores

- Direcciones aprobadas por localidad y tiempo medio de resolución.
- Porcentaje de solicitudes rechazadas y de reclamaciones aceptadas.
- Entregas logradas en el primer intento.
- Tiempo desde el aviso de emergencia hasta la llegada de la unidad.
- Personas registradas mediante agente de campo o ventanilla.
- Incidentes de seguridad y tiempo de respuesta a los derechos de las personas.

---

## 12. Puntos que debe confirmar un jurista

1. Qué ministerio tiene hoy atribuidos los servicios postales. El Decreto-Ley 02/2026 no los menciona en el nombre de ningún ministerio.
2. Si el Órgano Rector de la Ley 1/2016 ya funciona y qué países considera con protección comparable.
3. El texto oficial de la Ley 11/2025. Para esta propuesta solo se consultaron resúmenes de un despacho y de la prensa institucional, sin acceso a su articulado.
4. Si la operación por una empresa es un contrato de servicios, una concesión o una asociación público-privada, a la luz del artículo 29 de la Ley Fundamental.
5. Si hay normas postales, catastrales o de telecomunicaciones vigentes que deban citarse o derogarse.
6. Los números oficiales de emergencia.
7. La norma que declara la capital en Ciudad de la Paz y sus plazos, para fijar la sede y los lugares de firma.
8. Si el país es parte del Convenio de Malabo.
9. El alcance exacto de la excepción por actividad administrativa del Estado en el consentimiento (artículo 10 de la Ley 1/2016).

---

## 13. Fuentes

**Guinea Ecuatorial**

- [Ley Fundamental de 2012](https://www.constituteproject.org/constitution/Equatorial_Guinea_2012?lang=es)
- [Ley 1/2016 de Protección de Datos Personales](https://dataprotection.africa/wp-content/uploads/2022/09/Equatorial-Guinea_DPA.pdf) y [situación de su aplicación](https://dataprotection.africa/equatorial-guinea/)
- [Denominación de los ministerios, Decreto-Ley 02/2026](https://www.guineaecuatorialpress.com/index.php/noticias/decreto_ley_que_establece_las_denominaciones_de_los_departamentos_ministeriales)
- [Plan de julio a diciembre de 2026 y códigos postales digitales](https://www.guineaecuatorialpress.com/noticias/el_ministerio_de_transportes_presenta_su_plan_semestral_para_fortalecer_la_conectividad_terrestre_postal_y_digital)
- [Resumen de la Ley 11/2025 de Contratos del Sector Público](https://jonesandsacristan.es/blog-single?id=72)
- [Declaración de Ciudad de la Paz como capital](https://ahoraeg.com/politica/2026/01/02/guinea-ecuatorial-estrena-capital-la-ciudad-de-la-paz-en-la-provincia-de-djibloho-sustituye-oficialmente-a-malabo-tras-mas-de-medio-siglo/)

**Otros países y organismos**

- Irlanda: [propiedad de Eircode](https://www.oireachtas.ie/en/debates/question/2017-06-01/214/) y [prórroga del contrato](https://www.rte.ie/news/business/2023/1004/1408936-eircode-contract-extended-for-further-three-years)
- India: [DIGIPIN, Departamento de Correos](https://www.indiapost.gov.in/digipin)
- Ghana: [críticas a GhanaPostGPS](https://techlabari.com/?p=62624)
- Dinamarca: [valor de los datos abiertos de direcciones](https://opendatahandbook.org/value-stories/en/danish-address-registry/)
- UPU: [las direcciones como infraestructura](https://www.upu.int/UPU/media/upu/publications/whitePaperAddressingTheWorldEn.pdf)
- Banco Mundial: [guía de cláusulas contractuales, 2019](https://ppp.worldbank.org/public-private-partnership/sites/default/files/2021-03/Guidance%20on%20PPP%20Contractual%20Provisions_2019%20edition.pdf)

**Funcionamiento de ConEG**

- [Cómo funciona el sistema, módulo por módulo](coneg-como-funciona.md)
