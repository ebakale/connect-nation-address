# ConEG: cómo funciona el sistema, módulo por módulo

## Visión general

ConEG es el sistema nacional de direcciones de Guinea Ecuatorial: da a cada lugar un código único (UAC), registra dónde vive cada persona y lo usa para las emergencias (policía, bomberos y ambulancias) y los correos. Funciona en español, francés e inglés.

Tiene cuatro módulos que comparten los mismos datos:

| Módulo | Para qué sirve | Quién lo usa |
| --- | --- | --- |
| Registro nacional de direcciones (NAR) | Lugares: existe, dónde está, qué código tiene | Ciudadanos (solicitan), agentes de campo, verificadores, registradores |
| Direcciones ciudadanas (CAR) | Personas: quién vive dónde, residencia o propiedad, personas a cargo | Ciudadanos, verificadores, administradores del registro |
| Emergencias y policía | Llamadas, incidentes, unidades, refuerzos | Despachadores, equipos de policía, bomberos y ambulancias, supervisores de cada servicio, jefe del centro |
| Correos | Envíos, recogidas, apartados, oficinas, pagos, envíos internacionales, SMS | Ventanilla, despachadores, repartidores, supervisores |

Todo funciona en un solo sitio web y en dos apps de teléfono hechas del mismo código:

- **Sitio web**: páginas públicas sin sesión (inicio, búsqueda de direcciones, emergencias, ayuda, seguimiento de envíos), la app ciudadana (`/citizen`) y el trabajo del personal (`/work`, `/police`, `/postal`, `/dashboard`).
- **App ConEG** (ciudadanos): abre en la app ciudadana y no tiene páginas de personal.
- **App ConEG Staff** (personal): abre en «Mi trabajo»; quien no tiene un rol de personal es enviado a ConEG.

El personal ve un menú hecho solo con sus roles. Su página de inicio es **Mi trabajo**: lo que le toca hacer y, a los supervisores, lo que espera en su equipo.

## Acceso, roles y áreas

Cada persona inicia sesión con su correo y tiene uno o varios roles; cada rol puede llevar un área (región o ciudad). El personal hace el trabajo de su rol; los supervisores y administradores lo supervisan y no lo hacen.

| Área | Hace el trabajo | Supervisa | Qué hace el supervisor |
| --- | --- | --- | --- |
| Registro | Agente de campo, verificador, registrador | Administrador del registro | Ve todas las solicitudes, el trabajo por región y las visitas de campo; no aprueba ni rechaza |
| Emergencias | Despachador común; policía, bomberos y ambulancias | Supervisor de cada servicio; jefe del centro de despacho | Reabre incidentes, fusiona duplicados, aprueba refuerzos de su servicio, pasa un incidente a otra unidad; no despacha ni cambia estados. El jefe del centro dirige a los despachadores y decide los refuerzos sin respuesta |
| Correos | Ventanilla, despachador postal, repartidor | Supervisor postal | Ve recepción y asignación por oficina y el trabajo de cada repartidor; reasigna; cancela, devuelve, aduanas; no recibe, asigna ni reparte |
| Administración | — | Administrador del sistema | Usuarios, permisos, traducciones, herramientas; conserva todos los poderes como último recurso |

Una persona con un rol de personal y otro de supervisor hace las dos cosas.

**Áreas.** El área sale solo del rol que corresponde: el área de verificador decide qué solicitudes revisa; la ciudad de despachador, qué incidentes despacha. Un rol sin área, o con área nacional, cubre todo el país. Regiones y ciudades se eligen de una lista única (8 regiones, 23 localidades), y la base de datos compara los nombres sin tildes, guiones ni mayúsculas.

**La base de datos aplica las mismas reglas.** Un verificador solo lee y decide las solicitudes de su área; una decisión fuera de su área se rechaza aunque venga de una función de aprobación. Los supervisores no pueden hacer el trabajo del personal ni siquiera fuera de la app.

## Registro nacional de direcciones (NAR)

Una dirección entra en el registro solo cuando un verificador o registrador de su área aprueba la solicitud; entonces recibe su código UAC, por ejemplo GQ-BN-MAL-001A23-PB, y un código corto como MAL 4821 7.

![Una dirección entra en el registro solo cuando un revisor de su área la aprueba](/docs/diagramas/solicitud-de-direccion.png)

La comprobación automática solo ordena el trabajo del revisor; la decisión es siempre suya.

**Cómo llega una solicitud.** Un ciudadano la envía desde la app (con la posición de su teléfono, la calle o un punto de referencia, la localidad y la región, una foto y el motivo), o un agente de campo la captura en el lugar. La solicitud es para el edificio: la planta y la puerta se dan al declarar el domicilio. Los negocios y las instituciones (escuelas, clínicas, ministerios) se registran con su propio formulario, en un edificio que ya tiene código o en un lugar nuevo, y sus solicitudes se revisan en la misma lista. Los documentos de propiedad o de representación son privados: los revisores del área solo pueden abrirlos mientras la solicitud está por decidir.

**Comprobación automática.** Cuando un revisor abre la solicitud, el sistema la comprueba con reglas claras y la clasifica como «bien», «revisar» o «problema». Nunca aprueba ni rechaza:

- hay calle o punto de referencia, localidad, región y país;
- la posición GPS está dentro del país y en la parte declarada (Bioko, la parte continental o Annobón);
- no hay direcciones iguales o muy cercanas ya registradas;
- hay un motivo o descripción.

**Decisión del revisor.** El verificador o registrador puede:

1. aprobar;
2. corregir los datos y aprobar;
3. rechazar con un motivo: el ciudadano ve el motivo, corrige y la vuelve a enviar;
4. pedir una visita de campo cuando duda (ver *Visitas de campo*).

**Al aprobar.** Se crea la dirección verificada con su UAC. Las direcciones de viviendas, también en edificios mixtos, quedan privadas; las demás se publican. En el mapa para pedir una dirección, quien ha iniciado sesión ve las públicas y los edificios con viviendas o locales registrados por planta y puerta (solo nombre, lugar y código, nunca quién vive allí); las casas privadas no aparecen. El registrador decide después qué se publica o se retira de la búsqueda pública; las viviendas nunca se publican.

**Edificios y casas muy juntas.** Cada entrada de edificio tiene un solo código. Los apartamentos, locales y oficinas de dentro se distinguen por su planta y su puerta (por ejemplo, planta 3, puerta B), sin código propio. Una casa vecina tiene su propio código, por cerca que esté. Antes de aprobar, el sistema avisa de las direcciones a menos de 20 metros, o a menos de 50 en la misma calle; el revisor decide si es otro edificio, un duplicado o una vivienda de ese edificio.

Las viviendas de un edificio las añade el personal o las propone un residente al declarar su domicilio, y las aprueba un revisor del área. Si otra persona está o estuvo registrada en la misma vivienda, quien la declare después espera a que un revisor lo confirme. El revisor ve quién declara vivir allí y puede pedir una visita de campo o un documento al residente. El documento es privado: el personal solo puede abrirlo mientras la vivienda está por decidir, y solo los revisores del área y los administradores. La lista de viviendas de un edificio no es pública. La planta y la puerta aparecen en los envíos, las etiquetas, los avisos de emergencia y la tarjeta impresa del propio residente. Un envío con planta y puerta solo lo ven los residentes confirmados de esa vivienda, y solo si se envió desde el día en que la declararon.

**Correcciones.** Si un lugar se registró dos veces, el registrador compara las dos direcciones y decide si son la misma. Al unirlas, las personas, viviendas, envíos y organizaciones pasan a la que se conserva, y el código antiguo sigue llevando a ella. Una dirección que alguien usa no se puede eliminar.

## Direcciones ciudadanas (CAR)

El registro ciudadano dice quién vive dónde: cada persona declara su domicilio eligiendo una dirección del registro nacional por su código. Si esa dirección está verificada en el registro nacional, la declaración queda confirmada sola, salvo en un edificio si la vivienda aún no está aprobada o si otra persona está o estuvo registrada en ella: entonces espera al revisor; si no, queda rechazada hasta que lo esté. En un edificio con viviendas registradas hay que indicar la planta y la puerta.

| Qué | Cómo funciona |
| --- | --- |
| Domicilio principal | Uno por persona. Al cambiarlo, el anterior queda en el historial con sus fechas |
| Otras direcciones | Trabajo, segunda vivienda u otras, además del domicilio principal |
| Privacidad | Cada dirección tiene su nivel de privacidad; la persona decide si se puede encontrar en búsquedas públicas |
| Residencia o propiedad | La persona pide que se verifique que vive allí o que es propietaria, con un documento (contrato de alquiler, escritura, certificado) |
| Personas a cargo | Menores u otras personas que dependen de alguien; su tutor declara dónde viven |

**Verificación de residencia o propiedad.** La revisa un verificador o registrador del área de la dirección, en tres pasos:

1. el revisor mira quién la pide y para qué dirección;
2. abre el documento y comprueba el nombre, la dirección y la fecha;
3. decide: aprobar, pedir otro documento, pedir una visita de campo o rechazar con un motivo.

Los administradores del registro ven todas las solicitudes, pero no deciden.

**Personas a cargo.** El tutor las añade desde su app. «Vive conmigo» les pone el domicilio del tutor; cuando el tutor cambia de domicilio, las personas a cargo que viven con él se mudan con él. Quien vive en otro lugar (un estudiante en otra ciudad) se queda donde está.

## Visitas de campo y agentes de campo

La mayoría de las solicitudes se comprueban desde la oficina: la posición viene del teléfono del solicitante y el revisor la ve en el mapa. Una visita de campo es para las dudosas: la descripción y el punto no coinciden, el lugar no se ve en el mapa o dos personas lo reclaman.

1. El verificador o registrador del área pulsa «Pedir una visita de campo» en la solicitud y escribe qué hay que comprobar.
2. Los agentes de campo de esa área la ven en Mi trabajo y en **Mi ronda**, con el punto en el mapa y la foto del solicitante.
3. El agente va al lugar y elige: el lugar coincide, existe pero algo no coincide, o no se encontró. Si no coincide, explica por qué.
4. Añade su posición (el sistema calcula a cuántos metros está del punto pedido) y, si quiere, una foto.
5. El revisor ve el resultado en la solicitud y decide. La visita nunca aprueba ni rechaza nada.

Los administradores del registro ven en su página Equipo el trabajo pendiente de cada región y cuántas personas hay para hacerlo.

Los agentes de campo también **capturan direcciones nuevas** en el lugar para quien no puede usar la app: la dirección capturada entra como una solicitud más y sigue el mismo camino de revisión. En su ronda ven qué se decidió de cada una y, si se rechazó, por qué. Pueden capturar sin cobertura: la solicitud se guarda en el teléfono con su posición y su foto y se envía sola al volver la conexión, y el mapa de su zona se puede guardar antes en el teléfono, hasta el nivel de las calles.

## Emergencias y policía

Un solo centro de despacho sirve a la policía, los bomberos y las ambulancias. Un incidente nace de una llamada o de un aviso desde la app, lo despacha un despachador de esa ciudad a una unidad, y la unidad lo atiende en el lugar hasta resolverlo.

![Un incidente pasa de reportado a resuelto; el supervisor puede reabrirlo](/docs/diagramas/estados-de-un-incidente.png)

El despachador asigna la unidad; los cambios de estado en el campo los hace la unidad.

**Cómo nace un incidente.**

- **Llamada telefónica**: el despachador pulsa «Nueva llamada» y sigue tres pasos: qué ocurre, dónde y qué unidades enviar. La prioridad (1 es la más urgente) se propone según el tipo; las notas y los datos de quien llama son opcionales.
- **Aviso desde la web o la app**: la persona pulsa qué ocurre, dice dónde (aquí, en su casa o en otro lugar) y envía; escribir es opcional y no hace falta cuenta. El botón para llamar está siempre a la vista. La prioridad se propone según el tipo, la localidad se deduce de la posición y el despachador recibe el aviso al momento; si su localidad no tiene despachador, va al de la más cercana que lo tenga. Después, la persona ve el número de su aviso y por dónde va la unidad.

**Despacho.** Un aviso nuevo se da al despachador de turno que cubre la ciudad y tiene menos casos abiertos; si no hay nadie de turno, queda sin asignar y lo ven todos los despachadores de la ciudad. Cada despachador trabaja en una sola página: los incidentes de su ciudad en el orden en que hay que atenderlos, el mapa, las unidades libres y los mensajes con las unidades. El sistema propone la unidad libre más cercana de cada servicio que hace falta (bomberos y ambulancia para un incendio, ambulancia para una emergencia médica) y el despachador la envía o elige otra. La unidad recibe el aviso. El incidente muestra qué servicios atienden, los peligros marcados y quién manda en el lugar: los bomberos en incendios y rescates, y en accidentes con fuego o personas atrapadas; la policía en delitos y en los demás accidentes. Las decisiones médicas son siempre del personal sanitario.

**En el campo.** Los miembros de la unidad ven sus incidentes en «Mi unidad» y en el modo campo del teléfono. Un solo botón avanza paso a paso: en camino, en el lugar, terminado. La hora y el estado de la unidad se registran solos, y al terminar la unidad queda libre; el incidente se cierra cuando termina la última unidad. Añaden notas (solo para su servicio o compartidas) y piden refuerzos si hace falta. Las pruebas son solo de la policía.

**Agente en peligro.** El botón EMERGENCIA de la unidad abre un incidente urgente con la posición del agente y avisa a los despachadores de turno, al supervisor de su servicio y al jefe del centro. El aviso se queda en sus pantallas, con un sonido. Necesita conexión: sin ella, el botón dice que la alerta no se envió.

**Refuerzos.** La unidad elige a qué servicio pide ayuda y decide el supervisor del servicio que envía la unidad. Si hay vidas en peligro, el despachador la envía de inmediato y el supervisor lo revisa después. Si nadie responde en 5 minutos, decide el jefe del centro.

**Centro de despacho.** El jefe del centro ve en una sola página lo que espera unidad, las ciudades sin despachador de turno, los casos de cada despachador, los tiempos del centro y quién abrió los datos de una llamada. Puede pasar casos de un despachador a otro y enviarles mensajes; no envía unidades ni cambia estados.

**Duplicados.** Cuando varias personas avisan de la misma emergencia, el sistema propone los avisos del mismo tipo a menos de 500 m y 30 minutos. El despachador o el supervisor fusiona el duplicado en el incidente principal: el duplicado se cierra, sus unidades pasan al principal y sus datos quedan visibles. La fusión se puede deshacer mientras el principal sigue abierto.

**Supervisión.** El supervisor ve los incidentes de su área que atiende su servicio, el trabajo de cada unidad, los tiempos de respuesta y los refuerzos. Lo tiene en una sola página: arriba lo que espera su decisión, que aprueba o deniega con un botón, y debajo el mapa y sus unidades. Puede reabrir un incidente resuelto y pasar un incidente a otra unidad. Quien trabaja en el campo tiene también su página: la emergencia actual con su siguiente paso, los refuerzos en dos toques, sus compañeros y los mensajes con el centro. En el teléfono tiene lo mismo. Las unidades y el personal se gestionan en «Unidades y personal».

## Correos

Un envío entra por la ventanilla de una oficina, el despachador de la oficina que lo entrega se lo asigna a un repartidor, y el repartidor lo entrega con prueba de entrega. Cada paso lo hace el personal de ese paso; el supervisor lo sigue y reasigna.

![Cada paso de un envío lo hace quien le toca](/docs/diagramas/recorrido-de-un-envio.png)

El correo internacional retenido en aduana entra en este recorrido cuando se despacha; los cancelados y devueltos los gestiona el supervisor.

**Oficinas.** Cada envío tiene una oficina que lo recibe y una que lo entrega (la de la zona del destinatario, que se puede cambiar). El personal está destinado a una oficina y ve primero el trabajo de la suya. Un repartidor solo puede recibir envíos de su oficina. Las oficinas tienen horario, teléfono y dirección, y los ciudadanos las consultan en la app.

**Ventanilla.** El personal de ventanilla crea los envíos (uno a uno o por importación de Excel o CSV), imprime la etiqueta, cobra el franqueo según la tarifa y los marca listos para asignar. El franqueo lo paga el remitente en la ventanilla o, si así se indica al crear el envío, el destinatario: el repartidor (o la ventanilla, si se recoge en la oficina) lo cobra antes de entregarlo, con su recibo, y el sistema no deja entregar el envío sin ese cobro. El contra reembolso es otra cosa: cobra al destinatario el valor de la mercancía. También gestiona los apartados de correos: alquiler, correo que llega al apartado y entrega al titular.

**Asignación y reparto.** El despachador elige envíos y repartidor. El repartidor ve sus envíos y recogidas en «Mis entregas», sale a repartir, y registra la entrega (con prueba) o el fallo y su motivo.

**Recogidas.** Un ciudadano pide que recojan un paquete en su dirección; el despachador asigna un repartidor y este lo recoge.

**Correo internacional.** El envío que llega del extranjero se recibe con su número de seguimiento internacional. Puede quedar retenido en aduana, con o sin aranceles que el destinatario paga en ventanilla; después sigue como un envío más, o se devuelve al remitente.

**Avisos por SMS.** El destinatario recibe un SMS cuando su envío está listo para recoger, retenido en aduana, con aranceles por pagar, despachado de aduana, en reparto o entregado. Puede desactivarlos en sus preferencias o para su apartado. El supervisor ve en Administración postal los SMS de la semana y los que no llegaron, con el motivo.

**Para el ciudadano.** Sigue sus envíos en la app o en la página pública de seguimiento, elige si quiere recoger su correo en una oficina y pide recogidas.

## Mi trabajo, vista de equipo y reasignación

**Mi trabajo** es la página de inicio del personal: reúne en una sola página lo que le toca hacer, de todas sus áreas, empezando por lo que lleva más tiempo esperando. Al pulsar un elemento se abre la tarea, no solo sus datos.

| Rol | Lista en Mi trabajo | Al pulsar se abre |
| --- | --- | --- |
| Despachador | Incidentes sin unidad de su ciudad | El incidente con los controles de despacho arriba |
| Policía, bomberos, ambulancias | Incidentes de su unidad | El incidente en «Mi unidad» |
| Ventanilla | Envíos por recibir | El envío con su botón «Listo para asignar» |
| Despachador postal | Envíos por asignar y recogidas | La asignación con el envío ya elegido, o la recogida con la elección de repartidor |
| Repartidor | Sus entregas y recogidas | El envío o la recogida, resaltado |
| Verificador o registrador | Solicitudes de dirección de su área | La tarjeta de la solicitud abierta |
| Verificador o registrador | Verificaciones de residencia | El formulario de revisión |
| Agente de campo | Visitas de campo de su área | La visita con su formulario |

**Vista de equipo.** Supervisores y administradores ven «Su equipo» en lugar de las listas del personal: qué espera, para quién y desde cuándo. Lo que está asignado a alguien se agrupa por unidad o repartidor; lo que puede tomar cualquiera del equipo, por ciudad, oficina o región.

**Reasignar.** Desde la vista de equipo el supervisor pasa un incidente a otra unidad, o una entrega o recogida a otro repartidor. Solo se ofrecen los repartidores de la oficina que entrega el envío. El estado no cambia.

## Búsqueda pública, mapa, impresión y SMS de consulta

Cualquiera puede encontrar una dirección pública sin iniciar sesión; las direcciones residenciales privadas no aparecen.

- **Búsqueda**: por código UAC, código corto, calle o ciudad, o escaneando el código QR de una dirección impresa. Con el GPS activado, los resultados se ordenan del más cercano al más lejano; si nada coincide, se muestran las direcciones públicas a menos de 10 km.
- **Desde un resultado**: ver en el mapa, cómo llegar, copiar el código, compartir, imprimir o avisar de una emergencia en esa dirección.
- **Impresión**: una tarjeta con el logo, el código, el código corto, la dirección, si está verificada, un código QR para encontrarla y la fecha. El QR se genera en el propio navegador.
- **SMS de consulta**: quien no tiene internet envía un código (completo o corto) por SMS al número de ConEG y recibe la dirección y un enlace al mapa, en español, francés o inglés según el mensaje. «AYUDA» explica cómo usarlo. Cada teléfono puede hacer hasta 10 consultas por hora y 30 al día, para que nadie recorra códigos buscando viviendas; los administradores ven el registro de consultas.
- **Mapa del personal**: el personal tiene un mapa compartido con capas según su trabajo (direcciones, incidentes, unidades, entregas).

## Datos, seguridad y reglas de la base de datos

La base de datos (Supabase) aplica las reglas de acceso por sí misma, de modo que no se pueden saltar desde fuera de la app.

- **Cada persona ve sus datos.** Un ciudadano solo ve sus solicitudes, sus direcciones, sus personas a cargo y sus envíos.
- **El personal ve su área.** Verificadores y registradores leen y deciden solo las solicitudes de su área; los agentes de campo ven solo las visitas pedidas en su área; los despachadores trabajan los incidentes de su ciudad; la policía, los bomberos y las ambulancias ven solo los incidentes que atiende su servicio.
- **Los supervisores supervisan.** La base de datos rechaza el trabajo del personal cuando lo intenta alguien que solo tiene el rol de supervisor; el administrador del sistema conserva todos los poderes como último recurso.
- **Las aprobaciones se registran.** Quien aprueba queda registrado siempre como la persona que inició sesión, no como un nombre enviado por la app.
- **Lugares escritos igual.** Regiones y localidades se eligen de una lista única y se comparan sin tildes, guiones ni mayúsculas.
- **Privacidad.** Las direcciones residenciales no son públicas; los datos de quien avisa de una emergencia van cifrados, y el servicio que atiende solo los ve mientras el incidente está abierto; el jefe del centro no los ve; la consulta por SMS está limitada por teléfono.

**Cómo se aplican los cambios.** Los cambios de la base de datos (migraciones) se aplican a mano en el editor SQL de Supabase, en orden; las funciones del servidor se despliegan con `npx supabase functions deploy`. Nada de esto se aplica solo al publicar el código.

## Glosario

| Término | Significado |
| --- | --- |
| UAC | Código único de dirección: país, región, ciudad, número y dígitos de control (GQ-BN-MAL-001A23-PB) |
| Código corto | Versión corta del UAC para decirla o enviarla por SMS (MAL 4821 7) |
| NAR | Registro nacional de direcciones: los lugares |
| CAR | Registro de direcciones ciudadanas: quién vive dónde |
| Área | Región o ciudad asignada a un rol; sin área, todo el país |
| Mi trabajo | Página de inicio del personal con lo que le toca hacer |
| Visita de campo | Comprobación en el lugar que un revisor pide a un agente de campo |
| Persona a cargo | Menor u otra persona cuyo domicilio declara su tutor |
| Fusión | Unir avisos duplicados de una emergencia en un incidente principal |
| Oficina que entrega | La oficina de correos cuyos repartidores llevan el envío |
| Apartado | Buzón alquilado en una oficina de correos |
| ConEG Staff | App de teléfono del personal |
