// Keep network values, player names, room titles and chat in their original form.
const labelsES={
 Back:'Volver',Leave:'Salir',Cancel:'Cancelar',Options:'Opciones',Graphics:'Gráficos',Controller:'Mando','Frame limit':'Límite de FPS',Overlay:'Indicadores',Motion:'Movimiento','Pilot colors':'Colores','Menu language':'Idioma',Music:'Música',Effects:'Efectos','UI scale':'Escala','Stick inset':'Margen del mando','Action inset':'Margen de acciones','Pilot record':'Historial',
 'Join game':'Unirse',Join:'Entrar',Create:'Crear',Apply:'Aplicar',Private:'Privada',Public:'Pública',Host:'Anfitrión',Kick:'Expulsar',Ban:'Bloquear','Vote kick':'Votar expulsión','Room settings':'Configurar sala','Flight roster':'Tripulación','Suit up':'Traje',Practice:'Práctica','Copy link':'Copiar enlace',Ready:'Listo',Unready:'Esperar',Start:'Iniciar',Chat:'Chat',Send:'Enviar',Close:'Cerrar',Crew:'Tripulación',Map:'Mapa',Use:'Usar',Repair:'Reparar',Meeting:'Reunión',Report:'Avisar',Kill:'Eliminar',Vent:'Conducto',Exit:'Salir',Skip:'Omitir','Select a pilot to vote':'Elige a quién votar','Vote recorded':'Voto registrado',Spectating:'Observando','Classic Impostor':'Impostor clásico','Invisible Impostor':'Impostor invisible','Finish your tasks. Find the impostors.':'Completa las tareas y encuentra a los impostores.','Blend in. Sabotage the ship.':'Disimula y sabotea la nave.','Press Invisible or F to vanish. You cannot eliminate or vent while hidden.':'Pulsa Invisible o F para desaparecer. Mientras tanto no puedes eliminar ni usar conductos.',
 map:'Mapa',traitors:'Impostores',impostors:'Tipo de impostor',cloak:'Invisibilidad (s)',recharge:'Recarga (s)',voice:'Voz',speed:'Velocidad',vision:'Visión',cooldown:'Espera (s)',tasks:'Tareas',vote:'Votación',capacity:'Capacidad',discussion:'Debate',distance:'Distancia',emergency:'Emergencia',anonymous:'Anónimo',reveal:'Revelar',visual:'Visual',progress:'Progreso',spectators:'Espectadores',
 Voice:'Voz',Talk:'Hablar','Mic live':'En vivo','Enable microphone':'Activar micrófono','Proximity voice':'Voz de proximidad','Voice volume':'Volumen de voz',Microphone:'Micrófono',Disconnect:'Desconectar',Mute:'Silenciar',Unmute:'Escuchar','Push to talk':'Pulsar para hablar','Open mic':'Micrófono abierto',Muted:'Silenciado','Hold V or the Talk button to transmit. Hidden tabs go silent.':'Mantén V o Hablar para transmitir. Al cambiar de pestaña se silencia el audio.','Starts in push-to-talk mode. WebRTC connects opted-in players directly.':'Pulsa para hablar. WebRTC conecta directamente a quienes activen la voz.','Nearby pilots hear you. Walls soften voices. Meetings connect living pilots. Ghosts have a separate channel. No recording by the game.':'Te oyen los pilotos cercanos. Las paredes atenúan la voz. En reuniones se escuchan los vivos. Los fantasmas tienen otro canal. El juego no graba audio.',
 'Hold ID':'Mantén la tarjeta','Hold the ID against the reader for two seconds.':'Mantén la tarjeta dos segundos.',Even:'Par',Odd:'Impar',Intake:'Entrada',Exhaust:'Salida',Stop:'Parar',Blue:'Azul',Red:'Rojo',Drain:'Vaciar',Port:'Babor',Starboard:'Estribor',Lock:'Fijar',Thrust:'Impulso',Coast:'Inercia','Take patch':'Tomar parche','Select a leak':'Elige una fuga','Find matching pairs':'Busca las parejas','Repeat the course':'Repite la ruta','Match all clocks to 12':'Pon todos los relojes a las 12','Locate three moving signals.':'Localiza tres señales móviles.','Take one patch for each leak.':'Usa un parche por fuga.','Turn all channels on. Neighbors toggle together.':'Activa todos los canales. Los vecinos cambian juntos.','Alternate intake and exhaust to prime the pump.':'Alterna entrada y salida para cebar la bomba.','Connect each marked input to its matching output.':'Conecta cada entrada con la salida correspondiente.','Remove all clogged filters. Leave clear filters in place.':'Quita solo los filtros obstruidos.',
 'Select a room for details.':'Elige una sala para ver detalles.','Security has cameras, vitals and door logs.':'En Seguridad hay cámaras, signos vitales y registros de puertas.',Security:'Seguridad'
}
jobNames.forEach((v,i)=>labelsES[v]='Cebar bomba|Alinear antena|Clasificar muestras|Conectar red|Escanear pase|Sintonizar radio|Ordenar cajas|Limpiar filtros|Igualar pulso|Desbloquear terminal|Enfriar reactor|Acoplar nave|Trazar ruta|Indexar archivos|Regar plantas|Mezclar refrigerante|Buscar señales|Cambiar fusible|Equilibrar carga|Ajustar relojes|Abrir caja fuerte|Llenar tanques|Reparar casco|Quitar interferencias|Sincronizar órbita'.split('|')[i])
const roomLabels='Motor|Puente|Laboratorio|Energía|Comedor|Comunicaciones|Carga|Oxígeno|Enfermería|Seguridad|Reactor|Muelle|Navegación|Archivos|Jardines|Refrigeración|Radar|Taller|Almacén|Camarotes|Cámara|Hangar'.split('|')
deckNames.forEach((room,i)=>labelsES[room]=roomLabels[i])
const originals=new WeakMap()
function localize(root){
 if(root.nodeType===1){
  if(root.matches('script,style,#list,#log,.member b'))return
  for(const child of root.childNodes)localize(child)
  return
 }
 const parent=root.parentElement
 if(root.nodeType!==3||!parent||parent.closest('#list,#log,.member b,script,style'))return
 let t=root.data.trim()
 if(!t)return
 if(prefs.locale!=='Español'){
  const prev=originals.get(root)
  if(prev&&prev.es===root.data)root.data=prev.en
  return
 }
 let es=Object.hasOwn(labelsES,t)?labelsES[t]:null
 if(!es&&parent.id==='crew')es=t.replace(/^Crew /,'Equipo ')
 if(!es&&parent.id==='title')es=t.replace(/^Room /,'Sala ')
 if(!es&&parent.id==='hud')es=t.replace('Crew','Tripulación').replace('Classic Impostor','Impostor clásico').replace('Invisible Impostor','Impostor invisible').replace(' jobs',' tareas')
 if(parent.id==='hud'||parent.closest('.atlas')||parent.id==='readout'){
  es=(es||t).split(' · ').map(x=>deckNames.includes(x)?labelsES[x]:x).join(' · ')
 }
 if(!es&&parent.id==='hint')es=t.replace('Heaviest first','De mayor a menor').replace('Tune MHz','Ajusta MHz').replace('Distribute equally','Reparte por igual').replace('Stop within 7 of','Para a menos de 7 de').replace('Pressure','Presión').replace('Dish','Antena').replace('Satellite','Satélite').replace('Sample','Muestra').replace('even or odd?','¿par o impar?').replace('Connect ','Conecta ').replace('Enter ','Introduce ').replace('Cool to','Enfría a').replace('Center on zero','Centra en cero').replace('Memorize','Memoriza').replace('Mix 2 blue for 1 red · Fill 9 units','Mezcla 2 azules por 1 rojo hasta 9 unidades').replace('Balance 22 kg','Equilibra 22 kg').replace('Turn dial to','Gira hasta').replace('then lock','y fija').replace('Fill exactly','Llena exactamente').replace('Reach speed 3 and phase 0','Alcanza velocidad 3 y fase 0')
 if(!es||es===t)return
 if(parent.tagName==='OPTION'&&!parent.hasAttribute('value'))parent.value=t
 if(parent.closest('#actions'))parent.dataset.action=t
 originals.set(root,{en:root.data,es:root.data.replace(t,es)})
 root.data=root.data.replace(t,es)
}
function languageChanged(){
 document.documentElement.lang=prefs.locale==='Español'?'es':'en'
 localize(document.body)
}
languageChanged()
new MutationObserver(changes=>{
 if(prefs.locale!=='Español')return
 for(let m of changes)if(m.type==='characterData')localize(m.target);else for(let n of m.addedNodes)localize(n)
}).observe(document.body,{childList:true,subtree:true,characterData:true})
