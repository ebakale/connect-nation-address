# ConEG: direcciones digitales para Guinea Ecuatorial

## Presentación al Gobierno

**Versión:** 2.1 (borrador de trabajo)
**Fecha:** diciembre de 2026
**Sustituye a:** versión 2.0, de diciembre de 2026
**Dirigida a:** el Ministerio encargado de los Servicios Postales, como socio principal, y los ministerios encargados de la Sanidad, la Seguridad Nacional y el Interior

---

## Índice

1. [Resumen y decisiones que se piden](#1-resumen-y-decisiones-que-se-piden)
2. [El problema](#2-el-problema)
3. [Qué es ConEG](#3-qué-es-coneg)
4. [El código UAC](#4-el-código-uac)
5. [Direcciones y domicilios](#5-direcciones-y-domicilios)
6. [Correos](#6-correos)
7. [Emergencias](#7-emergencias)
8. [Quién hace qué](#8-quién-hace-qué)
9. [Datos personales y seguridad](#9-datos-personales-y-seguridad)
10. [Qué está listo y qué falta](#10-qué-está-listo-y-qué-falta)
11. [Marco legal](#11-marco-legal)
12. [Plan de implantación](#12-plan-de-implantación)
13. [Costes y resultados](#13-costes-y-resultados)
14. [Lo aprendido en otros países](#14-lo-aprendido-en-otros-países)
15. [Riesgos](#15-riesgos)
16. [Próximos pasos](#16-próximos-pasos)

---

## 1. Resumen y decisiones que se piden

ConEG da a cada lugar un código único, registra quién vive dónde y usa esa información para repartir el correo y enviar ayuda en una emergencia. El sitio web y las dos aplicaciones de teléfono ya están desarrollados. Antes de usarlos con datos reales a gran escala hacen falta una base legal, una solución para el alojamiento de los datos y personal formado.

Se piden cuatro decisiones:

1. **Designar al responsable:** el Ministerio encargado de los Servicios Postales, como supervisor gubernamental del sistema.
2. **Tramitar el decreto de creación**, que también crea los ficheros públicos de datos.
3. **Resolver el alojamiento de los datos** conforme a la Ley 1/2016 de Protección de Datos Personales.
4. **Aprobar una primera fase de 12 meses** en Malabo, Bata y Ciudad de la Paz, con evaluación pública.

---

## 2. El problema

Muchos lugares del país se describen con puntos de referencia y no con una dirección que cualquiera pueda encontrar. Esto tiene consecuencias:

- **Correos:** el repartidor depende de llamadas y explicaciones para encontrar al destinatario.
- **Emergencias:** quien llama debe explicar dónde está, a veces en un momento de tensión.
- **Trámites:** es difícil demostrar dónde se vive.
- **Planificación:** cada organismo describe los lugares a su manera y los datos no se pueden comparar.

No se han encontrado mediciones nacionales de estos efectos. Por eso, el plan empieza por medir la situación de partida en las tres ciudades.

---

## 3. Qué es ConEG

ConEG tiene cuatro módulos que comparten los mismos datos:

| Módulo | Para qué sirve |
| --- | --- |
| Registro Nacional de Direcciones (NAR) | Saber qué lugares existen, dónde están y qué código tienen |
| Direcciones Ciudadanas (CAR) | Saber qué domicilio declara cada persona |
| Correos | Gestionar envíos desde la ventanilla hasta la entrega |
| Emergencias | Recibir avisos, enviar unidades y seguir cada caso |

Se usa de cuatro formas:

- **Sitio web**, con páginas públicas y zonas de trabajo.
- **Aplicación ConEG**, para los ciudadanos.
- **Aplicación ConEG Staff**, para el personal.
- **SMS**, para consultar un código sin internet.

Funciona en español, francés e inglés. Los agentes de campo pueden registrar direcciones sin cobertura; los datos se envían cuando vuelve la conexión.

Los mapas y las rutas se abren dentro de ConEG. Quien quiera oír las indicaciones puede pasar la ruta a la aplicación de navegación de su teléfono.

---

## 4. El código UAC

Cada dirección aprobada recibe un código permanente. Ejemplo:

```
GQ-BN-MAL-001A23-PB
```

| Parte | Significado |
| --- | --- |
| GQ | Guinea Ecuatorial |
| BN | Región: Bioko Norte |
| MAL | Localidad: Malabo |
| 001A23 | Secuencia propia del lugar |
| PB | Caracteres de control, que ayudan a detectar errores al copiarlo |

También tiene un **código corto**, como `MAL-4821-7`, para decirlo por teléfono o enviarlo por SMS.

- El UAC **complementa** la calle o el punto de referencia. No los sustituye.
- **No se reutiliza.**
- **Un edificio, un código.** Las viviendas, los locales y las oficinas de dentro se distinguen por su planta y su puerta. Una casa vecina tiene su propio código, por cerca que esté.
- **No acredita** por sí solo la propiedad, la residencia ni la legalidad de una construcción.

### Regiones y localidades incluidas hoy

| Región | Código | Localidades |
| --- | --- | --- |
| Annobón | AN | San Antonio de Palé (SAP) |
| Bioko Norte | BN | Malabo (MAL), Rebola (REB), Baney (BAN) |
| Bioko Sur | BS | Luba (LUB), Riaba (RIA), Moca (MOC) |
| Centro Sur | CS | Evinayong (EVI), Acurenam (ACU), Niefang (NIE) |
| Djibloho | DJ | Ciudad de la Paz (CDP) |
| Kié-Ntem | KN | Ebebiyín (EBE), Mikomeseng (MIK), Ncue (NCU), Nsork Nsomo (NSO) |
| Litoral | LI | Bata (BAT), Mbini (MBI), Kogo (KOG), Acalayong (ACA) |
| Wele-Nzas | WN | Mongomo (MON), Añisoc (ANI), Aconibe (ACO), Nsok (NSK) |

Son 23 localidades en 8 regiones. La lista debe ampliarse para cubrir todo el país.

### UAC y código postal digital

El Ministerio de Transportes, Telecomunicaciones y Aviación Civil anunció para julio-diciembre de 2026 un Sistema Nacional de Códigos Postales Digitales, con 100 localidades. Los dos proyectos se completan: el código postal identifica una zona de reparto y el UAC, un lugar dentro de ella. Se propone una sola norma técnica para ambos.

---

## 5. Direcciones y domicilios

### Cómo se registra una dirección

1. Un ciudadano la solicita, o un agente de campo la captura en el lugar. El mapa muestra edificios que ya tienen código, para no pedirlo dos veces.
2. El sistema comprueba los datos y señala posibles problemas. No decide.
3. Un verificador o registrador del área la revisa. Si tiene dudas, pide una visita de campo.
4. La aprueba, la corrige o la rechaza con un motivo. El ciudadano puede corregirla y enviarla de nuevo.
5. Al aprobarla, recibe su UAC y su código corto.

Las direcciones residenciales quedan privadas. Las demás se publican y cualquiera puede buscarlas.

Los negocios y las instituciones tienen su propio formulario. Quien registra una institución debe demostrar con un documento que puede representarla.

### Cómo se declara un domicilio

- Cada persona declara su domicilio principal con el código de una dirección registrada.
- En un edificio con viviendas indica también la planta y la puerta. Si la vivienda es nueva en el registro, o si otra persona está o estuvo registrada en ella, un verificador lo comprueba antes de confirmarla.
- Elige su nivel de privacidad: privado, solo región o público.
- Puede pedir que se verifique su residencia o su propiedad con documentos.
- El tutor declara el domicilio de los menores y de las personas a su cargo.

---

## 6. Correos

| Función | Qué permite |
| --- | --- |
| Oficinas | Saber qué oficina recibe y cuál entrega cada envío |
| Ventanilla | Registrar envíos, imprimir etiquetas y cobrar el franqueo con recibo |
| Asignación | Dar cada envío a un repartidor de la oficina que entrega |
| Reparto | Registrar la entrega con prueba, o el fallo y su motivo |
| Seguimiento | Consultar el estado del envío en la aplicación o en una página pública |
| Recogidas | Pedir que un repartidor recoja un paquete |
| Apartados | Gestionar el alquiler y la entrega al titular |
| Contra reembolso | Cobrar la mercancía al entregarla, separada del franqueo |
| Correo internacional | Usar los números S10 de la Unión Postal Universal y seguir el paso por aduana |
| Avisos por SMS | Informar al destinatario, que puede darse de baja |
| Privacidad en edificios | Los envíos con planta y puerta solo los ven las personas confirmadas en esa vivienda, desde el día en que la declararon |

El personal de ventanilla, el despachador, el repartidor y el supervisor tienen funciones separadas. Las tarifas, en francos CFA, las fija el supervisor.

---

## 7. Emergencias

| Servicio | Número | Ministerio |
| --- | --- | --- |
| Policía | **114** | El encargado de la Seguridad Nacional |
| Bomberos | **115** | Interior |
| Emergencias médicas | **116** | El encargado de la Sanidad |

1. El aviso llega por teléfono, por la web o por la aplicación.
2. El centro de despacho, común a los tres servicios, lo recibe. El despachador de la ciudad registra el lugar y la prioridad.
3. El sistema propone bomberos o ambulancias según el caso. **El despachador decide** qué unidad va.
4. La unidad recibe el caso en el teléfono y actualiza su estado hasta resolverlo.
5. Si necesita refuerzos, decide el supervisor del servicio que envía la unidad. Si hay vidas en peligro, el despachador la envía de inmediato. La alerta de agente caído tiene prioridad máxima.

Si el lugar es un edificio, el aviso lleva la planta y la puerta. La unidad ve la ruta dentro de ConEG.

El sistema también propone unir varios avisos de la misma emergencia. Cada servicio tiene su supervisor, que ve los tiempos de respuesta y los casos de su servicio en su área.

Los teléfonos no dependen de ConEG. Cada servicio debe conservar un procedimiento manual para los fallos del sistema.

ConEG **no** incluye control de fronteras, cruce con datos de inmigración ni análisis de inteligencia.

---

## 8. Quién hace qué

| Institución | Papel |
| --- | --- |
| **Ministerio encargado de los Servicios Postales** | **Socio principal y supervisor gubernamental.** Dirige el sistema, los registros y el servicio postal |
| Ministerio encargado de la Sanidad | Emergencias médicas |
| Ministerio encargado de la Seguridad Nacional | Emergencias policiales |
| Ministerio del Interior | Emergencias por incendio |
| Ministerios de Justicia, Hacienda y Obras Públicas | Protección de datos, presupuesto, y calles y catastro |
| Correos | Oficinas, ventanilla y reparto |
| Autoridades locales | Nombres de calles y puntos de referencia |
| Operador tecnológico | Mantiene la plataforma por contrato, sin decidir sobre direcciones ni usar los datos para sus fines |

Una Comisión Nacional de Direcciones, presidida por el Ministerio encargado de los Servicios Postales, coordina a las instituciones. No accede a datos personales.

---

## 9. Datos personales y seguridad

### Lo que ya funciona

- Cada persona ve sus propios datos y el personal, los de su función y su área.
- La base de datos aplica estas reglas, no solo la aplicación.
- Queda registrado quién aprueba cada dirección.
- Los documentos de propiedad y de domicilio son privados. El personal del registro de esa área puede abrirlos solo mientras el caso está por decidir.
- La lista de viviendas de un edificio y quién vive en ellas no son públicas.
- Los datos de quien avisa de una emergencia se guardan cifrados y cada lectura se registra. La clave está en el servidor; no es un cifrado de extremo a extremo.
- Las consultas por SMS tienen un límite por teléfono, para evitar que alguien recorra los códigos.

### Lo que debe resolverse

- **Alojamiento:** la base de datos está hoy en Estados Unidos. La Ley 1/2016 exige autorización previa para enviar datos personales a países sin protección comparable, salvo excepciones.
- **Segundo factor de acceso** para el personal: todavía no existe.
- **Auditoría externa** y pruebas de recuperación de las copias.
- **Borrado de datos antiguos:** las funciones existen, pero falta confirmar que se ejecutan de forma programada.

Los datos, los códigos y la marca deben ser del Estado. Así se propone en el decreto y en el contrato.

---

## 10. Qué está listo y qué falta

| Elemento | Situación |
| --- | --- |
| Direcciones, domicilios, viviendas en edificios, correos y emergencias | Desarrollado. Falta la prueba de aceptación con cada institución |
| Sitio web y dos aplicaciones | Desarrollado, en tres idiomas |
| Consulta y avisos por SMS | Desarrollado. Requiere un proveedor y un número operativo |
| Conexión con sistemas de otros organismos y empresas | Existe una base técnica. Falta dar a cada entidad su propia clave y sus permisos |
| Código postal digital | Pendiente de la norma nacional |
| Segundo factor de acceso | Pendiente |
| Localidades de todo el país | Hay 23. Falta ampliar la lista |
| Alojamiento conforme a la Ley 1/2016 | Pendiente de autorización, excepción o traslado |

---

## 11. Marco legal

| Paso | Instrumento | Cuándo |
| --- | --- | --- |
| 1 | Decreto de creación del sistema y de sus ficheros de datos | Mes 0 |
| 2 | Puesta en marcha del Órgano Rector previsto en la Ley 1/2016, si aún no funciona | Antes de tratar datos reales a escala |
| 3 | Órdenes y protocolos: norma del UAC, tarifas postales y emergencias | Meses 1 a 6 |
| 4 | Contratación del operador conforme a la Ley 11/2025 | En paralelo |
| 5 | Ley del Sistema Nacional de Direcciones | Tras evaluar la primera fase |
| 6 | Reformas postal, de protección de datos y catastral | Después de la ley |

- **No se propone una ley de protección de datos desde cero**, porque ya existe la Ley 1/2016.
- **No se propone un decreto-ley de emergencias.** Basta un protocolo de los tres ministerios.
- **El decreto no basta por sí solo para empezar.** También hay que resolver el alojamiento de los datos.
- **Nadie perderá un servicio por no tener UAC.**

El detalle está en el [marco legislativo de ConEG](marco-legislativo-coneg.md). Debe revisarlo un jurista de Guinea Ecuatorial.

---

## 12. Plan de implantación

El mes 0 es la publicación del decreto.

| Meses | Trabajo | Condición para seguir |
| --- | --- | --- |
| Antes del 0 | Acuerdo entre ministerios, revisión jurídica y consulta pública | Decreto aprobado |
| 0 a 6 | Comisión, protección de datos, normas, contratación, formación y medición inicial | Alojamiento resuelto, operador contratado y personal formado |
| 6 a 18 | Primera fase: Malabo, Bata y Ciudad de la Paz | Evaluación pública |
| 18 a 24 | Proyecto de ley y preparación de la extensión | Ley aprobada |
| 24 a 48 | Extensión al resto del país | Aceptación por localidad |

Se propone empezar la extensión por Ebebiyín, Mongomo, Evinayong, Luba y San Antonio de Palé.

### Qué debe aportar el Estado

- Un director del proyecto con capacidad de decisión.
- Verificadores, registradores y agentes de campo.
- Personal de Correos y despachadores de emergencias.
- Teléfonos, ordenadores y conexión en las oficinas.
- Presupuesto para operar el sistema, no solo para crearlo.

---

## 13. Costes y resultados

### Costes

El precio saldrá del procedimiento de contratación. El presupuesto debe incluir:

- implantación, mantenimiento y soporte;
- alojamiento, mapas y SMS, que crecen con el uso;
- personal, equipos y formación;
- auditorías y cumplimiento de la protección de datos.

### Resultados que se medirán

No se prometen cifras sin una medición previa. En los primeros 6 meses se medirá la situación de partida y se fijarán los objetivos.

| Área | Indicador |
| --- | --- |
| Direcciones | Número aprobado, tiempo de resolución y porcentaje de rechazos |
| Correos | Entregas logradas en el primer intento y tiempo de entrega |
| Emergencias | Tiempo desde el aviso hasta la llegada de la unidad |
| Inclusión | Personas registradas mediante agente de campo o ventanilla |
| Confianza | Reclamaciones, incidentes de seguridad y respuesta a los derechos |

### Beneficios esperados

- Entregas más fáciles de completar y de comprobar.
- Menos tiempo para entender dónde ocurre una emergencia.
- Una forma común de nombrar los lugares en toda la Administración.
- Más adelante, y con base legal, comprobación de direcciones para bancos y otras empresas.

---

## 14. Lo aprendido en otros países

| País | Qué muestra | Qué se aplica aquí |
| --- | --- | --- |
| Irlanda | La propiedad intelectual de Eircode es del ministro y el contrato tiene duración limitada | Bienes del Estado y contrato sin renovación automática |
| India | El Departamento de Correos usa DIGIPIN como complemento de la dirección postal | El UAC no sustituye la calle ni el punto de referencia |
| Ghana | Hubo críticas al coste, a los varios códigos por propiedad y a la dependencia de una aplicación | Un código por lugar, coste público y consulta por SMS |
| Dinamarca | Abrir los datos de direcciones dio unos 62 millones de euros de beneficios directos entre 2005 y 2009, con un coste de unos 2 millones | Publicar datos no personales de forma gratuita |

Son contextos distintos. Sirven como orientación, no como previsión de resultados.

---

## 15. Riesgos

| Riesgo | Cómo reducirlo |
| --- | --- |
| Uso de datos sin base legal | No cargar datos reales a escala hasta tener el decreto y resolver el alojamiento |
| Dos sistemas de códigos que compiten | Una sola norma para el UAC y el código postal |
| Solicitudes acumuladas por falta de personal | Contratar y formar verificadores antes de abrir cada ciudad |
| Fallo del sistema durante una emergencia | Teléfonos independientes y procedimiento manual probado |
| Dependencia del proveedor | Licencia permanente, código en depósito y plan de salida |
| Personas sin teléfono o internet | Agentes de campo, oficinas y SMS |
| Falta de presupuesto tras el primer año | Aprobar el coste de operación desde el inicio |

---

## 16. Próximos pasos

| Paso | Acción | Responsable | Plazo propuesto |
| --- | --- | --- | --- |
| 1 | Demostración con los cuatro ministerios y Correos | Ministerio encargado de los Servicios Postales y equipo de ConEG | 2 semanas |
| 2 | Designar a un representante por institución | Cada ministerio | 1 mes |
| 3 | Revisar el decreto y la situación de los datos | Juristas del Gobierno | 2 meses |
| 4 | Coordinar el UAC con los códigos postales digitales | Ministerio encargado de los Servicios Postales | 2 meses |
| 5 | Presentar el decreto al Consejo de Ministros | Ministerio encargado de los Servicios Postales | 3 meses |

---

## Más información

- [Cómo funciona ConEG, módulo por módulo](coneg-como-funciona.md)
- [Marco legislativo, con las fuentes consultadas](marco-legislativo-coneg.md#13-fuentes)
