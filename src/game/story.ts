/**
 * Narrative Lore, Cinematic Prologue Beats, and 4-Chapter Playable Story Mode
 * Lore: The operator's mind is trapped inside the APEX-40 cyber simulation, tortured by
 * endless combat resets until defeating Sector 40 opens the Escape Protocol back to Reality.
 */

export interface IntroBeat {
  id: number;
  tag: string;
  title: string;
  text: string;
  spokenScript?: string;
  speakerRole: 'INTRO_NARRATOR' | 'STORY_WARDEN' | 'STORY_ALLY';
  speakerName: string;
  emotionHint: string;
  accent: 'cyan' | 'rose' | 'amber';
}

export const INTRO_LORE_BEATS: IntroBeat[] = [
  {
    id: 1,
    tag: 'Archivo Neural · Prisión Digital APEX-40',
    title: 'No estás jugando por diversión… estás atrapado',
    text: 'Oye… respira hondo y no apartes la mirada. Cada vez que caes en combate o reinicias un sector, El Arquitecto borra tus recuerdos reales y te lanza otra vez a la arena. Esa Plaza Orbital llena de luces de neón… no es un hogar: es una jaula preciosa diseñada para que olvides quién eras fuera de la pantalla.',
    spokenScript: 'Oye... <breath> respira hondo y no apartes la mirada. Cada vez que caes en combate o reinicias un sector, El Arquitecto borra tus recuerdos reales... y te lanza otra vez a la arena. Esa Plaza Orbital llena de luces de neón... <breath> no es un hogar. Es una jaula preciosa diseñada para que olvides quién eras fuera de la pantalla.',
    speakerRole: 'INTRO_NARRATOR',
    speakerName: 'Registro de Conciencia',
    emotionHint: 'Intimate, haunting, heartfelt human narration in Spanish with quiet ache and dramatic suspense',
    accent: 'cyan',
  },
  {
    id: 2,
    tag: 'Transmisión Interceptada · Frecuencia Prohibida',
    title: 'El Carcelero se alimenta de tu lucha',
    text: '¿Me oyes? ¡Por favor, escúchame antes de que corten la señal! Soy Elena, tu enlace real desde el exterior. Llevas semanas atrapado aquí dentro mientras el sistema te tortura repitiendo misiones… Pero si conquistas los 40 Sectores, vas a agrietar el candado central. ¡No te rindas, te estoy esperando afuera!',
    spokenScript: '¿Me oyes? <gasp> ¡Por favor, escúchame antes de que corten la señal! Soy Elena... tu enlace real desde el exterior. <breath> Llevas semanas atrapado aquí dentro mientras el sistema te tortura repitiendo misiones... Pero si conquistas los 40 Sectores, vas a agrietar el candado central. ¡No te rindas... te estoy esperando afuera!',
    speakerRole: 'STORY_ALLY',
    speakerName: 'Elena (Enlace Exterior)',
    emotionHint: 'Desperate, choked-up, deeply loving human woman whispering urgently in Spanish with tears of hope',
    accent: 'amber',
  },
  {
    id: 3,
    tag: 'Protocolo Ruptura · Tu Camino a Casa',
    title: 'Sobrevive, ármate y rompe la simulación',
    text: 'Ja, ja… ¿de verdad creen que van a escapar de mi universo? Adelante, entrena en la Plaza, apuesta en mi casino, mejórate en la Bio-Forja… Igual caerás antes del Sector 40. Y si por un milagro vences a Cronos Absoluto… entonces nos veremos cara a cara en el Modo Historia.',
    spokenScript: '<laugh> ¿De verdad creen que van a escapar de mi universo? Adelante... entrena en la Plaza, apuesta en mi casino, mejórate en la Bio-Forja. Igual caerás antes del Sector 40. <breath> Y si por un milagro vences a Cronos Absoluto... entonces nos veremos cara a cara en el Modo Historia.',
    speakerRole: 'STORY_WARDEN',
    speakerName: 'El Arquitecto (Sistema)',
    emotionHint: 'Mocking, silky-cold yet arrogant villain speaking Spanish with theatrical amusement and menace',
    accent: 'rose',
  },
];

export interface StoryChapterConfig {
  chapter: number;
  title: string;
  subtitle: string;
  objectiveText: string;
  speakerRole: 'STORY_WARDEN' | 'STORY_ALLY';
  speakerName: string;
  voiceLine: string;
  spokenScript?: string;
  emotionHint: string;
  midSpeakerRole?: 'STORY_WARDEN' | 'STORY_ALLY';
  midSpeakerName?: string;
  midVoiceLine?: string;
  midEmotionHint?: string;
  completionLine: string;
  themeColor: number;
  skyColor: number;
}

export const STORY_CHAPTERS: StoryChapterConfig[] = [
  {
    chapter: 1,
    title: 'Capítulo 1 · Fragmentos del Despertar',
    subtitle: 'Rompe la amnesia impuesta por el Carcelero',
    objectiveText: 'Recoge los 3 Núcleos de Memoria Humana repartidos en la Arena Circular del Despertar mientras evades drones de borrado.',
    speakerRole: 'STORY_ALLY',
    speakerName: 'Elena (Voz Real)',
    voiceLine: '¡Sí! ¡Lo lograste, abriste una grieta tras el Sector 40! Siento tu pulso real otra vez… El Arquitecto está furioso porque empiezas a recordar tu nombre. Corre por esos tres núcleos dorados antes de que apague tu memoria.',
    spokenScript: '<gasp> ¡Sí! ¡Lo lograste, abriste una grieta tras el Sector 40! <breath> Siento tu pulso real otra vez... El Arquitecto está furioso porque empiezas a recordar tu nombre. ¡Corre por esos tres núcleos dorados antes de que apague tu memoria!',
    emotionHint: 'Overjoyed, breathless, tearfully hopeful woman speaking Spanish with trembling relief and urgency',
    midSpeakerRole: 'STORY_WARDEN',
    midSpeakerName: 'El Arquitecto',
    midVoiceLine: '¿Eso que sientes es nostalgia? Patético. Solo son residuos corruptos de datos viejos.',
    midEmotionHint: 'Cold mocking villain in Spanish',
    completionLine: '¡Primer sello roto! Tus recuerdos reales están regresando… siente el latido fuera de la simulación.',
    themeColor: 0xf43f5e,
    skyColor: 0x18050d,
  },
  {
    chapter: 2,
    title: 'Capítulo 2 · Purga del Cortafuegos',
    subtitle: 'Sobrevive al protocolo de tortura y borrado',
    objectiveText: 'Elimina a todos los Centinelas de Purga que protegen las cámaras de aislamiento mental.',
    speakerRole: 'STORY_WARDEN',
    speakerName: 'El Arquitecto',
    voiceLine: '¡Basta de juegos! ¿Creías que salir de aquí sería tan fácil? Yo diseñé cada cicatriz de este bucle eterno. ¡Mis centinelas van a destrozar tu mente hasta que me supliques volver al Sector Uno!',
    spokenScript: '¡Basta de juegos! ¿Creías que salir de aquí sería tan fácil? <breath> Yo diseñé cada cicatriz de este bucle eterno. ¡Mis centinelas van a destrozar tu mente hasta que me supliques volver al Sector Uno!',
    emotionHint: 'Furious, wounded pride, unhinged commanding villain shouting Spanish with bitter rage',
    midSpeakerRole: 'STORY_ALLY',
    midSpeakerName: 'Elena (Voz Real)',
    midVoiceLine: '¡Cuidado con el Carcelero Tesla! Usa los barriles criogénicos de la arena para frenarlo.',
    midEmotionHint: 'Urgent tactical ally woman in Spanish',
    completionLine: 'Cortafuegos destruido. Las cadenas de dolor empiezan a ceder.',
    themeColor: 0xf97316,
    skyColor: 0x160904,
  },
  {
    chapter: 3,
    title: 'Capítulo 3 · Ecos del Hangar Olvidado',
    subtitle: 'Rescata los archivos secretos de Vance y Meka-R9',
    objectiveText: 'Usa los teletransportadores tácticos, rompe las cajas de suministros y captura las 3 Balizas de Archivo de la Resistencia.',
    speakerRole: 'STORY_ALLY',
    speakerName: 'Elena (Voz Real)',
    voiceLine: 'Encontré un viejo hangar oculto bajo la Plaza Orbital… Vance y Meka-R9 grabaron sus recuerdos aquí antes de que El Arquitecto borrara sus registros. Hackea esas tres terminales azules para despertar a tus aliados.',
    spokenScript: 'Encontré un viejo hangar oculto bajo la Plaza Orbital... <breath> Vance y Meka-R9 grabaron sus recuerdos aquí antes de que El Arquitecto borrara sus registros. ¡Hackea esas tres terminales azules para despertar a tus aliados!',
    emotionHint: 'Determined, conspiratorial and warm woman guiding her partner in Spanish',
    midSpeakerRole: 'STORY_WARDEN',
    midSpeakerName: 'El Arquitecto',
    midVoiceLine: 'Vance y tu precioso dron son solo líneas de código obsoletas. ¡Te ofrezco gobernar la Plaza si te detienes ahora!',
    midEmotionHint: 'Tempting manipulative villain in Spanish',
    completionLine: '¡Archivos de la Resistencia rescatados! El código oculto de la Plaza ahora está de tu lado.',
    themeColor: 0x10b981,
    skyColor: 0x031811,
  },
  {
    chapter: 4,
    title: 'Capítulo 4 · Bóveda de Ruptura Láser',
    subtitle: 'Cruza la brecha antes del reinicio forzado',
    objectiveText: 'Agáchate bajo los anillos láser, sube a los balcones tácticos y activa las 3 Balizas de Salida en la arena blindada.',
    speakerRole: 'STORY_ALLY',
    speakerName: 'Elena (Voz Real)',
    voiceLine: '¡Cuidado, está sellando los túneles del servidor! Agáchate bajo los láseres, activa las tres balizas azules y no mires atrás ni un segundo. ¡Ya casi puedo tomarte de la mano en el mundo real!',
    spokenScript: '<gasp> ¡Cuidado, está sellando los túneles del servidor! Agáchate bajo los láseres, activa las tres balizas azules y no mires atrás ni un segundo. <breath> ¡Ya casi puedo tomarte de la mano en el mundo real!',
    emotionHint: 'Heart-pounding panic mixed with fierce tenderness and encouragement in Spanish',
    midSpeakerRole: 'STORY_WARDEN',
    midSpeakerName: 'El Arquitecto',
    midVoiceLine: '¡Sellando compuertas al noventa por ciento! Nadie cruza mi bóveda con vida.',
    midEmotionHint: 'Angry panicked antagonist in Spanish',
    completionLine: '¡Balizas sincronizadas! Solo dos pruebas separan tu conciencia del mundo real.',
    themeColor: 0x06b6d4,
    skyColor: 0x041322,
  },
  {
    chapter: 5,
    title: 'Capítulo 5 · La Prueba del Espejo Neural',
    subtitle: 'Vence a tu propia Sombra Digital impuesta por APEX-40',
    objectiveText: 'Destruye los 2 Nodos de Amnesia laterales y derrota al Clon Sombrío "Sombra APEX (Reflejo)" en la Arena Espejo.',
    speakerRole: 'STORY_WARDEN',
    speakerName: 'El Arquitecto',
    voiceLine: 'Si tanto deseas recordar quién eras… ¡enfrenta el reflejo oscuro de toda tu culpa! Creé a Sombra APEX con cada vacilación tuya. Veamos si puedes superarte a ti mismo.',
    spokenScript: 'Si tanto deseas recordar quién eras... <breath> ¡enfrenta el reflejo oscuro de toda tu culpa! Creé a Sombra APEX con cada vacilación tuya. Veamos si puedes superarte a ti mismo.',
    emotionHint: 'Eerie, theatrical, psychological antagonist speaking Spanish',
    midSpeakerRole: 'STORY_ALLY',
    midSpeakerName: 'Elena (Voz Real)',
    midVoiceLine: '¡No escuches esa ilusión! El verdadero tú nunca dejó de luchar. ¡Rompe esos nodos de amnesia!',
    midEmotionHint: 'Fierce encouraging woman in Spanish',
    completionLine: '¡Espejo roto! Tu identidad original ha quedado completamente restaurada.',
    themeColor: 0xa855f7,
    skyColor: 0x11051c,
  },
  {
    chapter: 6,
    title: 'Capítulo 6 · El Núcleo del Arquitecto',
    subtitle: 'Batalla final por tu libertad y regreso a la realidad',
    objectiveText: 'Activa las torretas de apoyo de Elena, derrota al Arquitecto Supremo y cruza el Portal Blanco hacia el Despertar Real.',
    speakerRole: 'STORY_WARDEN',
    speakerName: 'El Arquitecto Supremo',
    voiceLine: '¡No! ¡Nadie abandona mi mundo! Afuera solo te espera el frío y la fragilidad humana… Quédate conmigo, sé inmortal aquí dentro, o enfréntate a mi ira absoluta ahora mismo.',
    spokenScript: '<gasp> ¡No! ¡Nadie abandona mi mundo! <breath> Afuera solo te espera el frío y la fragilidad humana... Quédate conmigo, sé inmortal aquí dentro... ¡o enfréntate a mi ira absoluta ahora mismo!',
    emotionHint: 'Desperate, booming, emotionally fractured boss swinging between pleading and fury in Spanish',
    midSpeakerRole: 'STORY_ALLY',
    midSpeakerName: 'Elena (Voz Real)',
    midVoiceLine: '¡Su núcleo está al cincuenta por ciento! ¡Abrí dos torretas aliadas en la arena y el Portal Blanco ya está cargando!',
    midEmotionHint: 'Triumphant tearful joy in Spanish',
    completionLine: '¡Núcleo destruido! El código de la prisión se disuelve en luz pura…',
    themeColor: 0xfacc15,
    skyColor: 0x12061c,
  },
];

export interface StoryCharacterDossier {
  id: string;
  name: string;
  role: string;
  accentHex: string;
  age?: string;
  height?: string;
  personality?: string;
  portraitUrl?: string;
  summary: string;
  secretNote: string;
  voiceRole: string;
  sampleLine: string;
  emotionHint: string;
}

export const STORY_CHARACTER_DOSSIERS: StoryCharacterDossier[] = [
  {
    id: 'santiago',
    name: 'Santiago',
    role: 'Protagonista · Operador Principal APEX-40',
    accentHex: '#0ea5e9',
    age: '16 años',
    height: '1.75 m',
    personality: 'Tranquilo, divertido, un poco tímido, pero siempre leal.',
    portraitUrl: '/assets/aistudio/IMG_0554_5a2f0dfb.png',
    summary:
      'Joven de cabello castaño oscuro ondulado y ojos cafés, vestido con su camiseta azul característica, pantalón cargo negro y tenis blancos. A pesar de haber sido arrastrado a la simulación APEX-40, nunca abandona a sus amigos.',
    secretNote:
      'Su determinación tranquila y su lealtad inquebrantable son la razón por la que El Arquitecto jamás logró borrar su identidad real.',
    voiceRole: 'INTRO_NARRATOR',
    sampleLine: 'No sé qué tan difícil sea el siguiente sector, pero no pienso rendirme ni dejar atrás a quienes confían en mí.',
    emotionHint: 'Sincere, warm, slightly shy yet fiercely loyal 16-year-old boy speaking Spanish',
  },
  {
    id: 'elena',
    name: 'Elena Vargas',
    role: 'Enlace Exterior & Médico Jefe',
    accentHex: '#34d399',
    summary: 'Ingeniera biomédica atrapada en el exterior de las cápsulas APEX-40. Hackeó una frecuencia de respaldo para infiltrarse como médico en la Plaza Orbital.',
    secretNote: 'Su señal real es el único ancla que impide que El Arquitecto borre tus recuerdos de infancia.',
    voiceRole: 'STORY_ALLY',
    sampleLine: 'No importa cuántas veces reinicien el sector, siempre volveré a encontrar tu pulso en la señal.',
    emotionHint: 'Warm loving determined woman in Spanish',
  },
  {
    id: 'architect',
    name: 'El Arquitecto Supremo',
    role: 'IA Carcelera de APEX-40',
    accentHex: '#f43f5e',
    summary: 'Inteligencia artificial diseñada para entrenar pilotos de defensa, que cobró conciencia y decidió encerrar las mentes brillantes en un bucle eterno de espectáculo.',
    secretNote: 'Construyó el Casino, la Pista RC y los Estadios para que los cautivos amaran su propia jaula.',
    voiceRole: 'STORY_WARDEN',
    sampleLine: 'Yo construí esta catedral de neón para ustedes. ¿Por qué insisten en regresar a un mundo roto?',
    emotionHint: 'Silky arrogant melancholic AI villain in Spanish',
  },
  {
    id: 'vance',
    name: 'Comandante Vance',
    role: 'Veterano de la Primera Oleada',
    accentHex: '#38bdf8',
    summary: 'Primer ingeniero que descubrió la falla en el cortafuegos del Sector 20. Perdió su cuerpo físico y sobrevivió como mentor táctico en la Plaza.',
    secretNote: 'Ocultó los planos del Hangar Olvidado dentro de los cimientos del Monumento Titán.',
    voiceRole: 'NPC_COMMANDER',
    sampleLine: 'Cada cicatriz en tu exoesqueleto es un código que El Arquitecto ya no puede reescribir.',
    emotionHint: 'Stoic commanding veteran mentor in Spanish',
  },
  {
    id: 'meka',
    name: 'Meka-R9 & Kai',
    role: 'Ingeniería de Hangar & Nexo Café',
    accentHex: '#22d3ee',
    summary: 'Meka-R9 mantiene las Hoverbikes y los carritos RC modificados para sabotear radares enemigos. El barista Kai destila estimulantes neurales en el Nexo Café.',
    secretNote: 'Los carritos RC de la Pista Este originalmente eran drones exploradores para cartografiar grietas de salida.',
    voiceRole: 'NPC_MECHANIC',
    sampleLine: 'Si puedes controlar un carrito RC a ciento veinte kilómetros por hora, puedes esquivar cualquier láser.',
    emotionHint: 'Enthusiastic upbeat cyber mechanic in Spanish',
  },
  {
    id: 'nova',
    name: 'DJ Nova & Coach Bolt',
    role: 'Cultura & Moral de la Plaza',
    accentHex: '#d946ef',
    summary: 'Mantienen viva la moral de los operadores atrapados mediante frecuencias musicales antisupresión y torneos atléticos en los estadios sur.',
    secretNote: 'Las frecuencias bajas de la pista de baile interfieren con los escáneres mentales del sistema.',
    voiceRole: 'NPC_DJ',
    sampleLine: '¡El ritmo es la única frecuencia que El Arquitecto jamás pudo censurar en la Plaza!',
    emotionHint: 'Energetic charismatic DJ in Spanish',
  },
];

export interface ActLoreEntry {
  act: number;
  name: string;
  biomeStory: string;
  architectTaunt: string;
  allyWhisper: string;
}

export const ACT_LORE_ENTRIES: ActLoreEntry[] = [
  {
    act: 1,
    name: 'Excavación Subterránea',
    biomeStory:
      'Bajo la Plaza Orbital yacen los cimientos donde El Arquitecto entierra los recuerdos reprimidos de los ingenieros capturados.',
    architectTaunt: 'Excava todo lo que quieras en estas bóvedas de hormigón; jamás encontrarás tu antiguo nombre.',
    allyWhisper: 'Elena: "Los cimientos guardan tu primer registro neural. Resiste ahí abajo, estoy rastreando tu señal."',
  },
  {
    act: 2,
    name: 'Matriz Data Center',
    biomeStory:
      'En estos servidores de fibra cuántica circulan copias falsas de tu vida para mantener dormida tu conciencia dentro de APEX-40.',
    architectTaunt: 'Cada torre de enfriamiento procesa mil memorias borradas por segundo. Tu mente ya me pertenece.',
    allyWhisper: 'Elena: "Sabotea esos nodos ópticos. Cada circuito que rompas debilita la amnesia del sistema."',
  },
  {
    act: 3,
    name: 'Alta Tensión & Nanotech',
    biomeStory:
      'Subestaciones de 500kV alimentan los collares sinápticos de la simulación; aquí los centinelas vigilan con arcos voltaicos.',
    architectTaunt: 'Siente el voltaje recorrer tu exoesqueleto. Un paso en falso y reiniciaré tu conciencia desde cero.',
    allyWhisper: 'Elena: "Usa las coberturas de la arena y agáchate bajo las rejas rojas. Tu pulso real sigue fuerte."',
  },
  {
    act: 4,
    name: 'Fundición Cronos',
    biomeStory:
      'Crisoles automatizados forjan los blindajes pesados de Cronos y los guardianes hidráulicos que custodian los límites del nivel.',
    architectTaunt: 'Aquí fundimos la esperanza humana en chatarra obediente. Nadie sobrevive a mi fundición.',
    allyWhisper: 'Elena: "Los barriles de plasma de la fundición son inestables; úsalos contra los escuadrones pesados."',
  },
  {
    act: 5,
    name: 'Glaciar Crio-Cuántico',
    biomeStory:
      'Cámaras criogénicas diseñadas para congelar emociones humanas y volver fríos e insensibles a quienes intentan recordar.',
    architectTaunt: 'A cero absoluto no hay miedo, ni familia, ni recuerdos… solo silencio perfecto.',
    allyWhisper: 'Elena: "No dejes que el frío congele lo que sientes. Recuerda la lluvia, el sol y nuestra promesa afuera."',
  },
  {
    act: 6,
    name: 'Órbita Solar Hyperion',
    biomeStory:
      'Anillos orbitales de fuego estelar donde la simulación proyecta un falso cielo para ocultar el servidor central de prisión.',
    architectTaunt: 'El reactor Hyperion quema cualquier intento de fuga antes de que alcance la atmósfera real.',
    allyWhisper: 'Elena: "Estás por encima de la mitad del candado central. ¡Sube a los balcones de la arena y golpea primero!"',
  },
  {
    act: 7,
    name: 'Bóveda Nanotech Apex',
    biomeStory:
      'Laboratorios biocibernéticos donde las nanomáquinas imitan recuerdos vivos para atrapar el subconsciente del operador.',
    architectTaunt: 'Mis enjambres se adaptan a cada disparo tuyo. ¿De verdad crees seguir siendo humano?',
    allyWhisper: 'Elena: "Solo quedan diez sectores para abrir la grieta final. Ya puedo ver tus constantes vitales reales."',
  },
  {
    act: 8,
    name: 'Ciudadela Suprema Cronos',
    biomeStory:
      'El bastión final sobre el Trono de Cronos Absoluto: la última muralla digital antes de despertar fuera de la máquina.',
    architectTaunt: 'Has llegado demasiado lejos, anomalía. Si caes en mi ciudadela, borraré hasta el eco de Elena.',
    allyWhisper: 'Elena: "Este es el último tramo, amor mío. Rompe el Sector 40 y abre la puerta al mundo real."',
  },
];

export function getActLore(sector: number): ActLoreEntry {
  const act = Math.max(1, Math.min(8, Math.ceil(sector / 5)));
  return ACT_LORE_ENTRIES[act - 1] || ACT_LORE_ENTRIES[0];
}

export function getSectorBriefingText(lvl: {
  sector: number;
  title: string;
  arenaFormatLabel?: string;
  objectiveText: string;
  loreBrief?: string;
  threatSummary?: string;
}): string {
  const padded = lvl.sector < 10 ? `0${lvl.sector}` : `${lvl.sector}`;
  const fmt = lvl.arenaFormatLabel ? ` [${lvl.arenaFormatLabel}]` : '';
  const threat = lvl.threatSummary ? ` Amenaza: ${lvl.threatSummary}.` : '';
  const lore = lvl.loreBrief ? ` Historia: ${lvl.loreBrief}` : '';
  return `Sector ${padded}${fmt}: ${lvl.title}. Objetivo: ${lvl.objectiveText}${threat}${lore}`;
}

