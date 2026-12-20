import type { LocaleCatalog } from './en';
export const es419 = {
  // Common labels and actions
  common: {
    language: 'Idioma',
    // Language choices
    languages: { en: 'English', es419: 'Español (Latinoamérica)' },
    // Common actions
    actions: {
      copy: 'Copiar',
      close: 'Cerrar',
      cancel: 'Cancelar',
      done: 'Listo',
      previous: 'Anterior',
      next: 'Siguiente',
      resetScores: 'Reiniciar marcadores',
      swapPlayers: 'Intercambiar jugadores',
      select: 'Seleccionar…'
    },
    // Status labels
    status: {
      live: 'En vivo',
      sending: 'Enviando',
      loading: 'Cargando…',
      reconnecting: 'Reconectando',
      ready: 'Listo',
      working: 'Procesando',
      pending: 'Pendiente',
      completed: 'Completado',
      onStream: 'En stream'
    },
    // Match details
    match: {
      bestOf: 'Mejor de {{count}}',
      firstTo: 'Primero a {{count}}',
      topanga: 'Reglas Topanga',
      topangaDescription:
        'Gana quien llegue primero a 7 victorias con dos de ventaja. Al llegar a 10 victorias, gana sin importar la ventaja.',
      seed: 'Seed {{seed}}',
      set: 'Set {{id}}',
      stream: 'Stream',
      versus: 'vs.',
      finalScore: 'Marcador final: {{one}} - {{two}}'
    },
    flags: {
      none: 'Sin bandera seleccionada',
      pride: 'Orgullo: {{name}}',
      prideNames: {
        agender: 'Agénero',
        aromantic: 'Arromántico',
        asexual: 'Asexual',
        bigender: 'Bigénero',
        bisexual: 'Bisexual',
        demisexual: 'Demisexual',
        gay: 'Gay',
        genderfluid: 'Género fluido',
        genderqueer: 'Genderqueer',
        intersex: 'Intersexual',
        lesbian: 'Lesbiana',
        nonbinary: 'No binario',
        pansexual: 'Pansexual',
        polyamory: 'Poliamor',
        polysexual: 'Polisexual',
        transgender: 'Transgénero'
      }
    },
    // Media folders
    pagination: 'Página {{page}} de {{totalPages}}'
  },
  // OBS overlays
  overlay: {
    playerDetails: 'Datos de jugadores',
    characterPortraits: 'Retratos de los personajes seleccionados',
    invalidTitle: 'URL de overlay no válida',
    invalidBody:
      'Usa /overlay/active/main, /overlay/active/winner, /overlay/active/versus, /overlay/active/stats?player=1, /overlay/active/top-eight-matchups, /overlay/commentators, /overlay/active/bracket o una ruta fija de juego compatible.',
    waiting: 'Esperando una partida…',
    broadcastInformation: 'Información de stream',
    winnerAnnouncement: 'Ganador',
    championAnnouncement: 'Campeón',
    stats: {
      title: 'Estadísticas del jugador',
      recentPlacements: 'Resultados recientes',
      currentRun: 'Recorrido actual',
      loading: 'Cargando resultados del torneo…',
      unavailable: 'Los resultados no están disponibles. Reintentando…',
      placementsUnavailable: 'No se pudieron cargar los resultados recientes. Reintentando…',
      runUnavailable: 'No se pudo cargar el recorrido del torneo. Reintentando…',
      incompleteRun: 'No se pudieron cargar algunas partidas. Reintentando…',
      noMatches: 'Aún no hay partidas terminadas',
      linkProfile: 'Vincula un perfil de start.gg para mostrar resultados recientes.',
      invalidPlayer: 'Usa ?player=1 o ?player=2 en la URL de estadísticas.',
      runPage: 'Partidas {{first}}–{{last}} de {{total}}'
    },
    // Top 8 Matchups
    topEightMatchups: {
      title: 'Enfrentamientos del Top 8',
      winners: 'Ganadores',
      losers: 'Perdedores',
      loading: 'Cargando enfrentamientos del Top 8…'
    },
    versus: {
      upcomingMatch: 'Próximo enfrentamiento',
      fromLosers: 'Viene del bracket de perdedores',
      location: 'Ubicación {{country}}',
      locationUnknown: 'Ubicación desconocida',
      representing: 'Representando a {{sponsor}}',
      stats: {
        age: 'Edad',
        sponsor: 'Patrocinador',
        seed: 'Seed',
        nickname: 'Apodo',
        main: 'Main',
        pronouns: 'Pronombres',
        lifetimeSets: 'Sets históricos',
        lifetimeGames: 'Partidas históricas',
        setWinRate: '% de sets ganados',
        gameWinRate: '% de partidas ganadas'
      },
      games: 'Partidas',
      scoredGames: 'Partidas registradas',
      localUnavailable: 'Historial local no disponible',
      localSet: 'Set local',
      online: 'En línea',
      offline: 'Presencial',
      headToHead: 'Cara a cara',
      noHeadToHead: 'No se encontraron enfrentamientos',
      noPlacements: 'No se encontraron posiciones recientes',
      win: 'W',
      loss: 'L'
    },
    playerScore: 'Marcador de {{player}}: {{score}}'
  },
  // Operator interface
  operator: {
    mobilePairing: {
      verifyCode: 'Aprueba la conexión solo si este código coincide con el de tu teléfono.',
      allowControls: 'Controlar la cola y los marcadores en vivo',
      allowReporting: 'Reportar resultados a start.gg',
      reject: 'Rechazar',
      approve: 'Aprobar dispositivo',
      device: 'Dispositivo {{id}}',
      readOnly: 'Ver el bracket',
      revoke: 'Revocar',
      title: 'Vincular dispositivo',
      comingSoon: '¡Próximamente!',
      instruction: 'Conecta ambos dispositivos a la misma red. En la app móvil JABS Quick Score, abre JABS Desktop y escanea este código.',
      qrCode: 'Código QR de vinculación',
      pairedDevices_one: '{{count}} dispositivo vinculado',
      pairedDevices_other: '{{count}} dispositivos vinculados',
      connected: 'Dispositivo vinculado.',
      failed: 'No se pudo iniciar la vinculación.',
      newCode: 'Nuevo código',
      disconnect: 'Desconectar todos',
      showCode: 'Mostrar código QR'
    },
    ux: {
      obsSetup: 'Configuración de OBS',
      automatic: 'Auto',
      requiredNames: 'Completa el nombre visible y los nombres de ambos jugadores antes de guardar.',
      streamMatch: 'En transmisión',
      noMatch: 'Sin partida seleccionada',
      save: {
        saved: 'Guardado automático activo',
        pending: 'Cambios pendientes',
        saving: 'Guardando…',
        blocked: 'Cambios sin enviar'
      },
      result: {
        local: 'Exhibición · Sin reporte a start.gg',
        reported: 'Resultado reportado a start.gg',
        ready: 'Listo para reportar a start.gg',
        pending: 'Resultado sin reportar a start.gg'
      },
      scoreShortcuts: 'Atajos de teclado',
      matchDetails: 'Nombre visible y estación',
      scoreboardAppearance: 'Apariencia del marcador',
      playerDetails: 'Bandera y datos del jugador',
      setup: 'Torneo y acceso a la API',
      saveError: 'No se guardaron estos cambios. Revisa los campos o vuelve a intentarlo.',
      retrySave: 'Reintentar guardado',
      inspectMatch: 'Revisar a {{one}} contra {{two}}',
      loadingQueue: 'Cargando cola…',
      queueConnection: 'Esperando que JABS se vuelva a conectar.',
      queueEditing: 'Esperando que termines de editar la cola.',
      streamEditing: 'Esperando que termines de editar el estado de transmisión.',
      queueWorking: 'Esperando que termine la acción o el guardado actual.',
      noPrevious: 'Estás al principio de la cola.',
      noNext: 'No hay más partidas en la cola.',
      queuePosition: 'Posición de la cola'
    },
    queue: {
      topEightAutomatic: 'Agregar el Top 8 automáticamente',
      topEightNotDetected:
        'JABS no pudo identificar un único bracket de Top 8. Revisa la estructura del evento o agrega las partidas a la cola manualmente.',
      topEightConfirm: '¿Enviar todas las partidas del Top 8 a la cola?',
      topEightHelp:
        'Agrega las partidas pendientes que faltan en el orden mostrado. La cola existente y la partida en transmisión se mantienen. Se incluye el reset de la Gran Final si start.gg lo muestra.',
      topEightAlreadyQueued: 'Todas las partidas detectadas del Top 8 ya están en cola o reportadas.',
      topEightYes: 'Sí, agregar partidas',
      topEightNo: 'No, cancelar',

      refreshStale: 'La cola puede estar desactualizada',
      refreshFailed: 'No se pudo actualizar la cola desde start.gg. Las partidas mostradas pueden estar desactualizadas. JABS volverá a intentarlo automáticamente.',
      pauseReasons: {
        inactivity: 'En pausa por inactividad. Revisa la cola antes de continuar.',
        'event-changed': 'En pausa porque cambió el evento.',
        disconnected: 'En pausa porque no hay un operador conectado a este evento.',
        'match-changed': 'En pausa porque cambió la partida en vivo.'
      },
      pausedCountdown: 'En pausa · quedan {{time}}',
      title: 'Cola de partidas',
      open: 'Cola ({{count}})',
      matchCount_one: '{{count}} partida',
      matchCount_other: '{{count}} partidas',
      loadFailed: 'No se pudo cargar la cola de partidas.',
      actionFailed: 'No se pudo actualizar la cola.',
      chooseEvent: 'Selecciona un evento',
      advance: 'Avanzar a la siguiente partida',
      delay: 'Espera antes de avanzar (minutos)',
      upNext: 'A continuación',
      current: 'Actual',
      reported: 'Reportado',
      reportedHelp: 'Resultado reportado a start.gg.',
      completedHelp: 'Ganador definido. Resultado sin reportar a start.gg.',
      previous: 'Partida anterior',
      next: 'Siguiente partida',
      pause: 'Pausar cola',
      resume: 'Reanudar',
      start: 'Iniciar cola',
      clear: 'Vaciar cola',
      add: 'Agregar partida a la cola',
      queued: 'En cola · #{{position}}',
      send: 'Enviar a transmisión',
      remove: 'Quitar',
      moveTop: 'Mover al inicio',
      moveBottom: 'Mover al final',
      moveUp: 'Subir',
      moveDown: 'Bajar',
      moved: 'Partida movida a la posición {{position}}.',
      order: 'Partidas en cola',
      countdown: 'Siguiente partida en {{time}}',
      otherEvent:
        'Esta cola pertenece a otro evento. Regresa a ese evento para continuar o vacía la cola para preparar otra.',
      emptyHelp: 'Agrega partidas desde el selector. Agregar una partida mantiene la transmisión actual.',
      modes: {
        manual: 'Manual',
        report: 'Tras reportar el resultado',
        'winner-delay': 'Esperar tras definir al ganador'
      },
      help: {
        manual: 'Usa Anterior y Siguiente para cambiar la partida en transmisión.',
        report: 'Avanza cuando start.gg confirme el resultado actual, aunque se haya reportado fuera de JABS.',
        'winner-delay':
          'La cola espera los minutos elegidos desde que la partida actual tiene un ganador y luego avanza a la siguiente. El tiempo de juego no cuenta.'
      },
      status: {
        empty: 'La cola está vacía',
        paused: 'En pausa',
        'waiting-winner': 'Esperando un ganador',
        'waiting-report': 'Esperando el reporte del resultado',
        countdown: 'Cuenta regresiva',
        'waiting-edits': 'Esperando que terminen la edición o el reporte',
        'waiting-players': 'Esperando a los rivales · se comprueba esta partida cada 15 segundos',
        loading: 'Cargando la siguiente partida…',
        finished: 'Cola finalizada'
      }
    },
    support: {
      title: 'Diagnóstico y soporte',
      description: 'Cuéntanos qué pasó y cuándo. Exporta un informe y adjúntalo a tu correo.',
      export: 'Exportar informe',
      openFolder: 'Abrir carpeta de registros',
      desktopOnly: 'Los registros están disponibles en la aplicación de escritorio de JABS.',
      privacy:
        'Los informes no incluyen tokens, datos de jugadores ni ajustes guardados. Nada se envía automáticamente.',
      copyEmail: 'Copiar correo',
      copied: 'Correo de soporte copiado.',
      failed: 'JABS no pudo completar esta acción. Inténtalo de nuevo.'
    },
    backup: {
      create: 'Crear copia de seguridad',
      restore: 'Restaurar copia de seguridad',
      createHint: 'Elige qué guardar. JABS reúne todo en un ZIP. Tu token de start.gg y los dispositivos vinculados quedan en esta computadora.',
      restoreHint: 'Elige un ZIP de JABS y revisa qué quieres restaurar.',
      choose: 'Elegir ZIP',
      chooseAnother: 'Elegir otro ZIP',
      save: 'Guardar copia',
      saved: 'Se guardó la copia de seguridad.',
      prepare: 'Preparar restauración',
      ready: 'Reinicia JABS para restaurar la copia',
      safetyCopy: 'Al reiniciar, JABS guarda aquí una copia de tus datos antes de restaurarlos.',
      restart: 'Reiniciar y restaurar',
      later: 'Reiniciar después',
      error: 'Falló la copia o la restauración',
      retry: 'Revisa el ZIP y la carpeta de destino e inténtalo de nuevo.',
      restored: 'Se restauró la copia. Encontrarás tus datos anteriores en la carpeta backup-recovery.',
      restoreFailed: 'No se pudo completar la restauración. Encontrarás tu copia de seguridad en la carpeta backup-recovery.',
      restoreNotStarted: 'JABS no pudo preparar la restauración. Tus datos actuales siguen intactos. Revisa el ZIP y el espacio disponible antes de volver a intentarlo.',
      editionMismatch: 'Este ZIP viene de otra edición de JABS. Puedes importar perfiles y recursos. Los ajustes y encuadres de las superposiciones requieren la misma edición.',
      mergeHint: 'JABS agrega los perfiles que faltan y combina las imágenes al reiniciar. Los archivos con la misma ruta se reemplazan. Los marcadores personalizados quedan en su edición.',
      replaceHint: 'JABS guarda una copia de tus datos primero. Al reiniciar, se reemplazan los ajustes y datos seleccionados. Los recursos se combinan y se reemplazan los archivos con el mismo nombre.',
      parts: {
        settings: { label: 'Ajustes y diseños de superposiciones', hint: 'Apariencia, marcadores personalizados y encuadres guardados.' },
        database: { label: 'Base de datos SQLite', hint: 'Jugadores, personajes predeterminados, encuadres por jugador y partidas guardadas.', shared: 'Agrega perfiles y preferencias de juego. Conserva los perfiles y encuadres de esta edición.' },
        assets: { label: 'Recursos', hint: 'Imágenes de personajes, retratos, fotos, logos, fuentes importadas y marcadores personalizados.' }
      }
    },
    help: {
      title: 'Ayuda',
      tutorials: 'Tutoriales',
      supportDevelopment: 'Apoya a JABS en Ko-fi',
      next: 'Siguiente',
      previous: 'Atrás',
      done: 'Listo',
      close: 'Cerrar guía',
      progress: '{{current}} de {{total}}',
      missing: 'Completa los pasos anteriores para que aparezca esta sección. Puedes volver atrás o continuar.',
      failed: 'No se pudo abrir esta guía. Inténtalo de nuevo desde Ayuda.',
      tokenLink: 'Abrir las instrucciones de tokens de start.gg',
      guides: {
        artworkImport: 'Descargar imágenes de un juego',
        multistream: 'Usar Multistream',
        teamBattle: 'Llevar el marcador de Team Battle',
        backupRestore: 'Crear y restaurar copias de JABS',
        quickStart: 'Primeros pasos',
        tournament: 'Organizar un torneo',
        matchQueue: 'Usar la cola de partidas',
        exhibition: 'Preparar una exhibición',
        topEight: 'Crear una imagen de Top 8',
        thumbnail: 'Crear una miniatura de YouTube',
        tokens: 'Conectar un token de start.gg',
        library: 'Usar la biblioteca de jugadores',
        folders: 'Recursos y carpetas de imágenes',
        media: 'Mover y ajustar imágenes',
        scoreboard: 'Crear un marcador personalizado'
      },
      steps: {
        artworkChooseGame: { title: 'Elige un juego', body: 'Selecciona el juego para el que quieres imágenes. Así se habilita **Importar recursos del juego** en Recursos.' },
        artworkDownload: { title: 'Revisa y descarga un paquete', body: 'Abre **Recursos → Importar recursos del juego**. Elige un paquete para ver las imágenes y los créditos. Descarga el paquete, completa los archivos que faltan o importa las posiciones de los ojos si están disponibles.' },
        multistreamQueue: { title: 'Asigna partidas a las estaciones', body: 'Agrega partidas del evento actual a la cola. Elige **2**, **3** o **4** en Multistream. JABS llena las estaciones en el orden de la cola. Elige **Desactivado** al terminar.' },
        multistreamReport: { title: 'Lleva el marcador de cada partida', body: 'Usa los controles de cada estación y confirma el resultado antes de reportarlo. Cuando termina una partida, la siguiente ocupa su estación.' },
        multistreamObs: { title: 'Agrega los marcadores en OBS', body: 'Abre **Configuración de OBS** y copia el enlace de Multistream. Agrégalo como fuente de navegador de 1920 × 1080 encima de las capturas de juego. Cada estación corresponde a una captura de 960 × 540.' },
        teamBattleSetup: { title: 'Configura los equipos', body: 'Escribe los nombres, elige las banderas y fija los puntos o vidas iniciales. JABS busca el logo del equipo por nombre de archivo en la carpeta sponsors.' },
        teamBattleObs: { title: 'Muestra Team Battle en la transmisión', body: 'Copia el enlace de la fuente de navegador desde **Configuración de OBS**. Actualiza los puntos o vidas en JABS durante la exhibición.' },
        backupCreate: { title: 'Guarda una copia en ZIP', body: 'Abre **Ayuda → Crear copia de seguridad**. Deja marcadas las tres opciones para guardar todo, o elige lo que necesites. Guarda el ZIP en un lugar al que puedas acceder desde otra computadora.' },
        backupApply: { title: 'Restaura una copia', body: 'Abre **Ayuda → Restaurar copia de seguridad**, elige el ZIP y revisa su contenido. Al reiniciar, JABS guarda una copia de tus datos actuales antes de aplicar la restauración.' },
        queueAdd: {
          title: 'Agrega las próximas partidas',
          body: 'Carga un torneo y elige un evento. En el selector, **Agregar partida a la cola** prepara partidas sin cambiar la transmisión. **Enviar a transmisión** inicia una cola vacía con esa partida. Los rivales **por definir** se completan cuando se actualiza el bracket.'
        },
        queueOpen: {
          title: 'Abre la cola de partidas',
          body: 'Abre **Partidas → Cola**, o elige **Cola** junto a **Borrar datos de jugadores**. Cada cola pertenece a **un evento** y admite hasta **100 partidas**. Para el Top 8, elige **Agregar el Top 8 automáticamente**, revisa la lista y confirma con **Sí, agregar partidas**. Agregar estas partidas mantiene la transmisión y el estado de la cola.'
        },
        queueOrder: {
          title: 'Identifica cada estado',
          body: '**Actual** indica tu posición en la cola. **A continuación** es la próxima partida sin terminar. **Completado** indica que JABS registró un ganador local. **Reportado** indica que start.gg confirmó el resultado. Enviar la siguiente partida a transmisión conserva el orden de las partidas terminadas.'
        },
        queueModes: {
          title: 'Elige cómo avanzar',
          body: '**Manual** espera a que cambies de partida. **Tras reportar el resultado** espera a que start.gg confirme el resultado, aunque se haya reportado fuera de JABS. **Esperar tras definir al ganador** inicia la cuenta cuando la partida tiene un ganador. Cambiar de modo inicia la cola si quedan partidas por jugar.'
        },
        queuePlayback: {
          title: 'Inicia, pausa y reanuda',
          body: '**Iniciar cola** mantiene una partida de la cola que ya esté en transmisión y no se haya reportado, o carga la próxima sin terminar. **Pausar cola** y **Reanudar** controlan el avance automático. **Partida anterior** y **Siguiente partida** lo pausan. **Vaciar cola** quita la lista y mantiene la partida en transmisión. Con **rivales por definir**, JABS comprueba cada **15 segundos** y mantiene visible la partida actual.'
        },
        queueEdit: {
          title: 'Reordena o quita partidas',
          body: 'Usa las flechas para mover las próximas partidas. **Pausa primero** para mover la actual o las anteriores. **Quitar la partida actual** carga la siguiente y mantiene la cola en marcha o en pausa. **Si no hay otra partida**, la cola se detiene y mantiene la transmisión visible. Quitar otras entradas conserva la partida actual.'
        },
        queueTiming: {
          title: 'Ajusta el tiempo de espera',
          body: 'En el modo de espera tras definir al ganador, elige **de 1 a 30 minutos**. Editar los minutos mantiene la cola en marcha o en pausa y **reinicia una cuenta regresiva existente** con esa duración. El avance espera mientras editas, guardas o reportas.'
        },
        queueSaved: {
          title: 'Retoma tu cola',
          body: 'El orden de la cola y los marcadores locales se guardan. Reiniciar JABS o perder la conexión **detiene el avance automático**. Revisa la partida actual antes de continuar. Cuando una cola termine, agrega más partidas y usa **Iniciar cola** para seguir con ellas. Vacía la cola antes de preparar otra para **un evento distinto**.'
        },
        assetFolders: {
          title: 'Encuentra tus carpetas de imágenes',
          body: 'Abre **Recursos → Abrir carpeta de recursos**, o elige una carpeta específica en Recursos. Las carpetas de personajes corresponden al **juego seleccionado**. Las imágenes pueden ser **PNG, JPEG o WebP**.'
        },
        assetCharacters: {
          title: 'Agrega arte de personajes',
          body: 'Abre **Arte de personajes** para el juego seleccionado. Reemplaza los archivos vacíos con tus imágenes **sin cambiar sus nombres**. Numera los archivos para agregar atuendos.'
        },
        assetPhotos: {
          title: 'Agrega fotos de jugadores',
          body: 'Nombra las fotos con el **tag del jugador**. Usa Fotos de jugadores para recortes transparentes y Retratos de jugadores para fotos cuadradas de marcador. **Los retratos tienen prioridad** en los marcadores. Revisa la foto de cada jugador desde Jugadores.'
        },
        assetLogos: {
          title: 'Agrega logos de patrocinadores y torneos',
          body: 'Nombra los logos de patrocinadores con el **equipo o patrocinador del jugador**. Los logos de torneos pueden tener cualquier nombre. **Elige el que quieras** en las opciones del overlay.'
        },
        assetReload: {
          title: 'Actualiza las imágenes',
          body: 'Elige **Recargar recursos** después de agregar o reemplazar archivos. Luego selecciona tus imágenes en JABS y ajusta su encuadre en la vista previa.'
        },
        quickWelcome: {
          title: '¡Bienvenido a JABS!',
          body: 'Prepara un torneo o una exhibición y agrega los overlays a OBS. Estos menús están disponibles en todas las pestañas. En **Jugadores** verás los perfiles y en **Partidas** encontrarás Seleccionar set y Cola. Puedes volver a abrir este recorrido desde **Ayuda → Primeros pasos**.'
        },
        quickTournament: {
          title: 'Prepara la transmisión de un torneo',
          body: 'Pega el enlace del torneo de start.gg y elige **Cargar eventos**. Selecciona un evento, filtra por fase o grupo, abre una partida y elige **Enviar a transmisión**.'
        },
        quickExhibition: {
          title: 'O prepara una exhibición',
          body: 'Sin un torneo cargado, usa **Editar estado de transmisión** para elegir el juego y los jugadores. Si ya cargaste un torneo, elige **Bracket → Cerrar torneo** primero.'
        },
        quickStream: {
          title: 'Prepara la partida y lleva el marcador',
          body: 'Elige jugadores, personajes y estilo en **Editar estado de transmisión**. Los cambios **se guardan automáticamente**. Usa los controles en vivo para llevar el marcador.'
        },
        quickAssets: {
          title: 'Agrega tus recursos multimedia',
          body: 'Usa **Recursos** para abrir las carpetas de imágenes de personajes, fotos de jugadores y logos. Agrega tus imágenes y elige **Recargar recursos** para usarlas en los overlays y gráficos.'
        },
        quickReporting: {
          title: 'Envía resultados a start.gg',
          body: 'Debes tener **permiso para reportar resultados** en el torneo cargado. **Reportar resultado** actualiza el marcador final en start.gg, termina la partida y actualiza la progresión del bracket.'
        },
        quickLibrary: {
          title: 'Reutiliza los datos de jugadores',
          body: 'Abre **Jugadores → Base de datos de jugadores** para guardar perfiles, fotos y personajes de cada juego. Al elegir jugadores guardados para una partida, se completan sus datos. Puedes agregarlos más adelante.'
        },
        quickFinish: {
          title: 'Todo listo para empezar',
          body: 'Empieza con el enlace de un torneo o prepara una exhibición en **Editar estado de transmisión**. En **Ayuda** hay guías para ajustar imágenes de jugadores, crear marcadores personalizados y usar otras herramientas.'
        },
        tournament: {
          title: 'Carga tu torneo',
          body: 'Pega el enlace del torneo de start.gg y elige **Cargar eventos**. Los torneos públicos funcionan **sin token**.'
        },
        event: {
          title: 'Elige un evento',
          body: 'Selecciona el evento que vas a organizar. Los **filtros de fase, grupo y estación** ayudan a reducir la lista de partidas.'
        },
        sets: {
          title: 'Envía una partida a transmisión',
          body: 'Busca los jugadores o la ronda y abre una partida. Elige **Enviar a transmisión** para cargarla en los overlays.'
        },
        stream: {
          title: 'Prepara la partida',
          body: 'Revisa nombres, personajes, banderas y **formato**. JABS comprueba y **guarda tus cambios** antes de actualizar OBS.'
        },
        obs: {
          title: 'Conecta OBS',
          body: 'Copia una URL de este menú y agrégala como Fuente de navegador de **1920×1080** en OBS. **Mantén JABS abierto** durante la transmisión. Para repetir la animación del overlay al volver a la escena, marca “Apagar fuente cuando no sea visible” y “Actualizar el navegador cuando la escena se active”.'
        },
        exhibition: {
          title: 'Empieza sin un torneo',
          body: 'Si hay un torneo cargado, elige **Bracket → Cerrar torneo** primero. Esto **limpia la partida en transmisión** para preparar una exhibición.'
        },
        game: {
          title: 'Elige el juego',
          body: 'Elige el juego en **Editar estado de transmisión** para establecer las reglas y las imágenes disponibles. Puedes elegir otro estilo de marcador.'
        },
        players: {
          title: 'Elige los jugadores',
          body: 'Escribe los tags o elige jugadores de las sugerencias y selecciona sus personajes y atuendos. Al elegir **jugadores guardados**, se completan sus datos y puedes consultar su historial de enfrentamientos.'
        },
        scores: {
          title: 'Lleva el marcador local',
          body: 'Actualiza el marcador al terminar cada juego. Las exhibiciones incluyen formatos primero a y Reglas Topanga. **Los cambios locales son independientes del reporte a start.gg**.'
        },
        topEight: {
          title: 'Prepara una imagen de Top 8',
          body: 'Elige un juego, el nombre del torneo y el título. Carga los **resultados finales de start.gg** o llena los puestos a mano.'
        },
        assets: {
          title: 'Agrega tus imágenes',
          body: 'Abre una carpeta desde **Recursos**. Nombra los archivos según el jugador, patrocinador o personaje y elige **Recargar recursos**.'
        },
        placements: {
          title: 'Completa los puestos',
          body: 'Revisa los **jugadores**, patrocinadores, personajes, atuendos y banderas. Puedes elegir **jugadores guardados** entre las sugerencias de nombres.'
        },
        topEightExport: {
          title: 'Ajusta y exporta',
          body: 'Arrastra las imágenes en la vista previa para encuadrar a cada jugador y descarga el **PNG de 1920×1080**. La exportación usa tus **imágenes originales**.'
        },
        thumbnail: {
          title: 'Prepara una miniatura',
          body: 'Elige un juego, el nombre del torneo y el título. Usa la **partida en transmisión** o ingresa **tus propios jugadores**.'
        },
        thumbnailPlayers: {
          title: 'Configura ambos jugadores',
          body: 'Elige el nombre, patrocinador, personaje, atuendo y bandera de cada jugador. Si eliges **uno guardado**, se completan los datos que ya habías configurado.'
        },
        thumbnailExport: {
          title: 'Encuadra la miniatura',
          body: 'Acomoda las imágenes en la vista previa y descarga el **PNG de 1280×720**. El arte de personajes y las fotos se pueden **mover por separado**.'
        },
        tokenPurpose: {
          title: 'Cuándo necesitas un token',
          body: 'Los torneos públicos y los controles locales de OBS funcionan **sin token**. Agrega uno para **reportar resultados** o navegar con tu cuenta.'
        },
        tokenCreate: {
          title: 'Crea un token de start.gg',
          body: 'Sigue las instrucciones oficiales de abajo para crear un token en **Developer Settings** de start.gg. Cópialo cuando aparezca y pégalo en **Acceso a la API**.'
        },
        tokenStorage: {
          title: 'Guarda el token o úsalo por esta sesión',
          body: '**Guardar token** usa el almacenamiento seguro del sistema operativo. Si no está disponible, **Usar durante la sesión** lo conserva en memoria **hasta cerrar JABS**.'
        },
        reporting: {
          title: 'Reportar requiere permiso',
          body: 'Tu cuenta de start.gg debe tener **permiso para reportar** en el torneo. JABS pide **confirmación** y verifica la partida actual antes de enviar el resultado.'
        },
        library: {
          title: 'Abre Jugadores',
          body: 'Abre **Jugadores → Base de datos de jugadores** para guardar los datos y personajes habituales de tus jugadores para futuras partidas. Elige **Siguiente** para abrir la biblioteca.'
        },
        libraryFind: {
          title: 'Agrega un jugador',
          body: 'Busca un perfil de start.gg, agrega un jugador local o usa uno que ya esté en transmisión. **Importar jugadores del evento**, junto al selector de evento, permite agregar los participantes de un torneo.'
        },
        librarySelect: {
          title: 'Encuentra un jugador guardado',
          body: 'Busca en la lista y selecciona un jugador para editarlo. Sus **perfiles de start.gg** ayudan a distinguir a quienes usan el mismo tag.'
        },
        libraryDefaults: {
          title: 'Guarda la configuración de un jugador',
          body: 'Configura personajes, atuendos y encuadre de fotos por juego y elige **Guardar jugador**. En Editar estado de transmisión, los cambios de banderas, pronombres, redes y personajes de jugadores guardados **se guardan automáticamente**.'
        },
        libraryBackup: {
          title: 'Respalda tu biblioteca',
          body: '**Exportar biblioteca** guarda tus jugadores y su configuración en un archivo JSON. **Las imágenes quedan en sus carpetas**. **Importar biblioteca** agrega jugadores sin reemplazar los registros que ya tienes.'
        },
        media: {
          title: 'Trabaja en la vista previa',
          body: 'Cuando las imágenes carguen, **haz clic en una** para seleccionarla. El modo **Personaje + foto** comienza con el personaje detrás de la foto.'
        },
        mediaSelect: {
          title: 'Selecciona cualquiera de las imágenes',
          body: 'Haz clic en una parte visible para seleccionarla. Las zonas transparentes dejan pasar a la otra imagen. **Alt+clic** selecciona la imagen que está detrás.'
        },
        mediaMove: {
          title: 'Mueve, cambia el tamaño y voltea',
          body: 'Arrastra para mover la imagen seleccionada. **Las flechas** la mueven, **Shift + flechas** aumenta la distancia, **+ / −** cambia el tamaño y **F** la voltea.'
        },
        mediaReset: {
          title: 'Restablece una imagen',
          body: 'Elige **Restablecer posición** para recuperar la posición, el tamaño y la orientación de la imagen seleccionada. **La otra imagen conserva sus ajustes**.'
        },
        scoreboard: {
          title: 'Importa un marco de marcador',
          body: 'Elige un **PNG transparente** cercano a **1920×1080**, escribe un nombre e impórtalo. El marco puede pesar hasta **20 MB**.'
        },
        scoreboardLayout: {
          title: 'Ubica los campos en vivo',
          body: 'Selecciona un campo y muévelo con las flechas. Mantén presionada la tecla Shift para moverlo **10 píxeles** a la vez. Usa **Alt+clic** para seleccionar campos superpuestos. Para que ambas banderas tengan bordes rectos, desactiva **Inclinar las banderas** en **Apariencia**.'
        },
        scoreboardRails: {
          title: 'Agrega extras de transmisión',
          body: 'Activa los **rieles izquierdo, central y derecho** en el editor. Los laterales muestran tu texto de transmisión y el central muestra los datos de la partida.'
        },
        scoreboardSave: {
          title: 'Los diseños se guardan automáticamente',
          body: 'Los cambios **se guardan automáticamente**. El indicador junto al título muestra si ya se guardaron. Elige **Usar en OBS** para mostrar el diseño en la transmisión.'
        }
      }
    },
    artworkImport: {
      title: 'Importar recursos del juego',
      menuTitle: 'Importar recursos del juego ({{game}})',
      instructions: 'Descomprime el paquete de {{game}} en Descargas o busca la carpeta donde lo guardaste. JABS copia las imágenes que elijas a tu biblioteca.',
      thanks: 'Gracias a joaorb64 y a quienes contribuyen a StreamHelperAssets por reunir estos paquetes.',
      wrongGame: 'Elige imágenes del juego seleccionado.',
      browse: 'Buscar las imágenes descargadas',
      chooseFolder: 'Buscar recursos del juego',
      upstreamRelease: 'Abrir la publicación de StreamHelperAssets',
      gallery: 'Explorar imágenes',
      fromFolder: 'Importar desde una carpeta',
      loadingGallery: 'Cargando imágenes de StreamHelperAssets…',
      tryAgain: 'Volver a intentar',
      packDirectory: 'Carpeta del paquete',
      downloadPack: 'Descargar paquete',
      downloadRemaining: 'Descargar imágenes faltantes',
      packInLibrary: 'Paquete en tu biblioteca',
      importEyePositions: 'Importar posiciones de los ojos',
      eyePositionsSaved_zero: 'Este paquete no tiene posiciones nuevas para guardar.',
      eyePositionsSaved_one: 'Se guardó la posición de los ojos de {{count}} imagen.',
      eyePositionsSaved_other: 'Se guardó la posición de los ojos de {{count}} imágenes.',
      findCharacter: 'Buscar un personaje',
      noMatchingArtwork: 'Ningún personaje coincide con tu búsqueda.',
      willSetDefault: 'Se usará como predeterminado',
      willSetOutfit: 'Se usará como atuendo {{number}}',
      willSetSeveralOutfits: 'Cada imagen muestra el atuendo que usará.',
      numberedOutfit: 'Atuendo {{number}}',
      inLibrary: 'En tu biblioteca',
      downloading: 'Descargando imágenes…',
      saving: 'Agregando imágenes a tu biblioteca…',
      cancelling: 'Cancelando la descarga…',
      cancelDownload: 'Cancelar descarga',
      downloadResult: '{{installed}} imágenes agregadas a tu biblioteca · {{preserved}} archivos locales conservados',
      downloadRetry: 'No se pudieron guardar algunas imágenes. Puedes volver a intentar la descarga.',
      previewUnavailable: 'Vista previa no disponible',
      baseConfig: 'Configuración del juego',
      credits: 'Créditos de las imágenes',
      creditsMissing: 'Consulta la publicación de StreamHelperAssets para ver los créditos.',
      filenameBased: 'JABS conservará los nombres de archivo en {{game}}. Puedes cambiarlos en la carpeta de imágenes del juego.',
      summary: '{{ready}} por importar · {{present}} ya presentes · {{conflict}} archivos locales conservados · {{skipped}} omitidos',
      artworkTable: 'Imágenes por personaje y atuendo',
      character: 'Personaje',
      outfitLabel: 'Atuendo',
      defaultOutfit: 'Predeterminado',
      render: 'Render',
      portrait: 'Retrato',
      status: {
        ready: 'Por importar',
        present: 'Ya existe',
        conflict: 'Se conserva el archivo local',
        missing: 'No disponible'
      },
      select: {
        render_one: 'Importar {{count}} render',
        render_other: 'Importar {{count}} renders',
        portrait_one: 'Importar {{count}} retrato',
        portrait_other: 'Importar {{count}} retratos'
      },
      confirm_one: 'Importar {{count}} imagen',
      confirm_other: 'Importar {{count}} imágenes',
      result: '{{installed}} imágenes importadas · {{preserved}} archivos locales conservados desde la vista previa',
      retry_one: 'No se pudo guardar una imagen. Vuelve a elegir la carpeta de origen para reintentar.',
      retry_other: 'No se pudieron guardar {{count}} imágenes. Vuelve a elegir la carpeta de origen para reintentar.',
      retry_zero: 'JABS no pudo guardar el registro de importación. Vuelve a elegir la carpeta de origen para reintentar.',
      openFolder: 'Abrir carpeta de imágenes del juego',
      skippedDetails: 'Ver archivos y carpetas omitidos',
      showMore: 'Mostrar más',
      skip: {
        invalidFile: 'Usa un archivo PNG, JPEG o WebP que esté intacto y dentro de los límites de tamaño.',
        unknownName: 'El nombre del archivo no identifica a un solo personaje del catálogo de JABS.',
        unknownOutfit: 'Ese número de atuendo no corresponde al formato revisado para el paquete.',
        duplicateSlot: 'Hay más de un archivo para el mismo personaje, atuendo y tipo de imagen.',
        unsupportedPack: 'Verifica que la carpeta contenga un paquete compatible de renders o retratos y su archivo config.json.'
      },
      errors: {
        onlineUnavailable: 'JABS no pudo conectarse a StreamHelperAssets. Vuelve a intentarlo en un momento.',
        noOnlinePack: 'Este juego no tiene un paquete en línea. Puedes importar imágenes desde una carpeta.',
        invalidDownload: 'El archivo descargado no coincide con la lista de origen o no es una imagen válida. Vuelve a intentarlo.',
        cancelled: 'Descarga cancelada.',
        invalidFolder: 'JABS no pudo identificar una sola carpeta del juego en Descargas. Puedes buscar las imágenes donde las guardaste.',
        invalidConfig: 'Verifica que la carpeta del juego contenga un archivo base_files/config.json que se pueda leer.',
        unsupportedGame: 'La configuración del juego no coincide con un catálogo de JABS. Verifica que elegiste el archivo correcto.',
        noPacks: 'JABS no encontró carpetas de imágenes. Extrae el paquete de renders o retratos en la carpeta del juego, y vuelve a intentarlo.',
        limits: 'Esta importación supera el límite de archivos o de tamaño. Intenta importar un paquete a la vez.',
        busy: 'Espera a que termine la operación de imágenes en curso y vuelve a intentarlo.',
        stalePreview: 'Esta vista previa venció. Vuelve a elegir la carpeta de origen.',
        nothingSelected: 'Selecciona las imágenes que quieres importar.',
        sourceChanged: 'Las imágenes o la configuración cambiaron después de la vista previa. Vuelve a elegir la carpeta de origen para revisar los cambios.',
        storage: 'JABS no pudo guardar las imágenes. Revisa el espacio disponible y los permisos de la carpeta de imágenes del juego.'
      }
    },
    quickTools: {
      assets: 'Abrir carpeta de recursos',
      folders: 'Carpetas de recursos',
      playerPhotos: 'Fotos de jugadores',
      characterPortraits: 'Retratos de personajes',
      headshots: 'Retratos de jugadores',
      sponsors: 'Patrocinadores',
      logos: 'Logos de torneos',
      characters: 'Arte de personajes',
      folderFailed: 'No se pudo abrir esta carpeta.',
      tools: 'Herramientas',
      bracketOptions: 'Opciones',
      presentation: 'Apariencia',
      moreDetails: 'Más detalles',
      playerDetails: 'Datos de jugadores',
      preview: 'Vista previa',
      download: 'Descargar PNG',
      loadingPreview: 'Actualizando vista previa…',
      enterPlayers: 'Ingresa los nombres de ambos jugadores.',
      broadcastExtras: 'Extras de transmisión',
      leftRail: 'Riel izquierdo',
      centerRail: 'Riel central',
      rightRail: 'Riel derecho',
      importNew: 'Importar un marcador nuevo',
      railsHelp: 'Los rieles laterales muestran tu texto de transmisión. El central muestra los datos de la partida.',
      clipSettings: 'Ajustes del ganador'
    },
    shortcutConfirm: {
      resetScoresTitle: 'Restablecer marcador',
      resetScores: '¿Restablecer el marcador de ambos jugadores?',
      clearQueue: '¿Vaciar toda la cola de partidas?',
      clearPlayers: '¿Borrar los datos de ambos jugadores y poner el marcador en cero?',
      yes: 'Sí (Y)',
      no: 'No (N)'
    },
    shortcutGuide: { navigation: 'Navegación y cola', scoring: 'Puntuación', matchActions: 'Acciones de partida' },
    queueTicker: {
      settingsFailed: 'No se pudieron cargar o guardar los ajustes del ticker.',
      retryingLoad: 'No se pudieron cargar los ajustes del ticker. Reintentando…',
      preview: 'Vista previa de la franja',
      on: 'Activada',
      off: 'Desactivada',
      upcomingStatus: '{{count}}/{{limit}} próximas',
      resultsStatus_one: '{{count}} resultado',
      resultsStatus_other: '{{count}} resultados',
      composition: 'Tamaño',
      standard: 'Estándar',
      compact: 'Compacto',
      showLogo: 'Mostrar logo',
      logo: 'Logo de la franja',
      title: 'Franja de la cola',
      upcoming: 'A continuación',
      results: 'Resultados recientes',
      enabled: 'Mostrar franja de la cola',
      count: 'Próximas partidas',
      showResults: 'Mostrar resultados recientes',
      resultsHelp:
        'Muestra hasta tres partidas terminadas de esta cola. Los resultados restablecidos o no disponibles no se muestran.',
      loading: 'Cargando franja de la cola…',
      saveFailed: 'No se pudieron guardar los ajustes de la franja. Inténtalo de nuevo.',
      empty: 'Agrega partidas a la cola para mostrarlas aquí.'
    },
    scoreboardPhotos: {
      cameraWindows: 'Usar ventanas para cámaras',
      cameraSetup: 'Configuración de cámaras en OBS',
      camera: 'Cámara',
      cameraSize: 'Tamaño (px)',
      cameraHelp: 'En OBS, agrega una escena de 1920 × 1080 para las cámaras debajo del marcador. Dentro de esa escena, ajusta el tamaño y la posición de cada toma según la tabla.',
      maskHelp: 'Aplica el PNG a la escena de las cámaras con el filtro Máscara de imagen/mezcla. Elige la opción de máscara alfa con canal alfa.',
      maskSaved: 'Se guardó {{filename}} en Descargas.',
      maskStarted: 'Descargando {{filename}}',
      maskFailed: 'No se pudo guardar la máscara. Comprueba que puedas guardar archivos en Descargas e inténtalo de nuevo.',
      downloadMask: 'Descargar máscara (PNG)',
      maskSides: { both: 'Ambos jugadores', left: 'Jugador 1', right: 'Jugador 2' },
      framing: 'Encuadre de fotos',
      contained: 'Dentro del marco',
      extendAbove: 'Extender hacia arriba (Experimental)',
      framingHelp: 'Cada modo guarda su propio encuadre. Elige un juego en el editor de fotos para ver su configuración de OBS.',
      obsSetup: 'Fuente de navegador en OBS',
      obsSize: 'Para extender las fotos, abre las propiedades de la fuente de navegador y pon el ancho en 1920 y la altura en {{height}}.',
      obsContained: 'En este juego, las fotos quedan dentro del marco. Usa una fuente de navegador de 1920 × 1080.',
      obsUnavailable: 'El marcador de este juego no admite fotos.',

      saveScope: 'Aplicar encuadre a',
      savePlayerOne: 'Lado del jugador 1',
      savePlayerTwo: 'Lado del jugador 2',
      saveBoth: 'Ambos lados',
      saveScopeHelp:
        'Aplica el mismo encuadre y orientación a ambos lados o ajusta cada lado por separado. Elige Guardar jugador para conservar los cambios.',
      side: 'Lado de la foto',
      unsupported: 'Este juego no tiene un marco para fotos en el marcador.',
      recommendedSize:
        'Usa una foto de cabeza y hombros. No necesitas cambiarle el tamaño ni agregar márgenes transparentes.',
      enabled: 'Fotos de jugadores en marcadores',
      showCharacterNames: 'Mostrar nombres de personajes',
      logoBackdrop: 'Logo del torneo detrás de los jugadores',
      sponsorBackdrop: 'Logos de patrocinadores detrás de los jugadores',
      chooseLogo: 'Elige un logo de torneo en <extras>Logo</extras>.',
      help: 'Prepara las fotos para los marcadores en <players>Jugadores</players>.',
      preparation: 'Foto para el marcador',
      reload: 'Recargar imágenes',
      imageFailed: 'No se pudo cargar esta imagen. Revisa el archivo y recarga.',
      changed: 'Esta imagen cambió. Revisa el encuadre antes de confirmar.',
      confirmImage: 'Usar imagen actual',
      autoFrame: 'Encuadrar automáticamente',
      reset: 'Restablecer encuadre',
      saveFailed: 'No se pudo guardar la configuración de fotos. Recarga e inténtalo de nuevo.',
      loadFailed: 'No se pudo cargar la configuración de fotos.',
      noImage: 'No hay una imagen coincidente.'
    },
    // Player library
    matches: {
      result: 'Resultado',
      rival: 'Rival',
      eventColumn: 'Evento y ronda',
      actions: 'Acciones',
      compareWith: 'Cara a cara con {{opponent}}',
      deleteWarning: 'Al eliminar este perfil, también se borran los sets y las notas de enfrentamientos del historial de ambos jugadores.',
      note: 'Nota privada del enfrentamiento',
      noteHelp: 'Puedes anotar un marcador anterior aquí. La nota no aparece en la transmisión ni cambia el historial.',
      saveNote: 'Guardar nota',
      title: 'Historial de sets',
      player: 'Jugador (opcional)',
      opponent: 'Rival (opcional)',
      winner: 'Ganador',
      date: 'Fecha',
      high: 'Puntos del ganador (opcional)',
      low: 'Puntos del rival (opcional)',
      event: 'Nombre del evento (opcional)',
      mode: 'Modalidad',
      unknown: 'Sin especificar',
      online: 'En línea',
      offline: 'Presencial',
      delete: 'Eliminar set',
      cancel: 'Cancelar',
      save: 'Guardar resultado',
      setRecord: 'Sets (W/L)  {{wins}}–{{losses}}',
      gameRecord: 'Partidas (W/L)  {{score}}',
      coverage: 'Se cuentan las partidas de {{scored}} de {{total}} sets. Los demás no tienen marcador.',
      import: 'Importar de start.gg',
      add: 'Agregar set',
      savedSets: 'Sets guardados ({{total}})',
      loading: 'Cargando historial…',
      empty: 'No hay sets guardados para esta selección.',
      win: 'Victoria',
      loss: 'Derrota',
      manual: 'Manual',
      compare: 'H2H',
      deleteHint: '¿Eliminar este set del historial local y de las estadísticas? El marcador en vivo y start.gg seguirán igual.',
      editScore: 'Editar marcador',
      localCorrection: 'Los cambios solo se guardan en el historial local. El marcador en vivo sigue igual.',
      importCorrection: 'Los cambios se guardan solo en este equipo. Si vuelves a importar el evento, se recuperará el marcador de start.gg.',
      edit: 'Editar',
      failed: 'No se pudo abrir el historial. Vuelve a intentarlo.',
      imported: 'Sets guardados o actualizados en este equipo ({{count}}).',
      tournament: 'Enlaces o identificadores de torneos, uno por línea',
      loaded: 'Importar torneo cargado',
      importGames: 'Juegos para importar',
      importHint: 'Elige los juegos para ver todos los eventos que coincidan. En Smash Ultimate, JABS omite los eventos de dobles y Squad Strike.',
      events: 'Eventos para importar',
      find: 'Buscar eventos',
      chooseEvent: 'Evento',
      noEvents: 'Ningún evento cumple los criterios de importación.',
      wait: 'start.gg está ocupado. JABS volverá a intentarlo en un minuto.',
      page: 'Cargando página {{page}} de {{pages}}…',
      records: 'Resultados',
      sets: 'Sets por guardar · {{count}}',
      profiles: 'Perfiles nuevos · {{count}}',
      skipped: 'Omitidos · {{count}}',
      unlinked: 'Perfiles por vincular · {{count}}',
      round: 'Ronda',
      score: 'Marcador',
      loser: 'Perdedor',
      search: 'Buscar por jugador o ronda',
      policy: 'Solo cuentan los sets individuales terminados. Al volver a importar, se actualizan los marcadores y se eliminan los resultados anulados o por descalificación.',
      link: 'Elige el perfil de {{name}}',
      confirm: 'Guardar en el historial',
    },
    players: {
      // Library navigation
      title: 'Jugadores',
      database: 'Base de datos de jugadores',
      quickAdd: 'Agregar jugador',
      alreadyInDatabase: '{{name}} ya está en tu base de datos de jugadores.',
      playerAdded: 'Se agregó a {{name}} a la base de datos de jugadores.',
      saveDefaults: 'Guardar preferencias del jugador',
      saveDefaultsHelp: 'Elige qué datos quieres guardar para este jugador.',
      saveNewDefaultsHelp: 'Se creará un jugador local. Si ya tiene un perfil guardado, selecciónalo primero en el campo del tag.',
      saveGameDefaults: 'Personajes y atuendo del personaje principal en {{game}}',
      saveNameDefault: 'Tag preferido',
      saveFlagDefault: 'Bandera',
      saveHandleDefault: 'Usuario de X',
      savePhotoDefault: 'Foto del jugador',
      add: 'Nuevo jugador',
      closePlayer: 'Cerrar jugador',
      search: 'Buscar tags y alias',
      searchPlaceholder: 'Tag o alias…',
      count_one: '{{count}} jugador guardado',
      count_other: '{{count}} jugadores guardados',
      localPlayer: 'Jugador local',
      gameCount: 'Juegos: {{count}}',
      noMatches: 'No se encontraron jugadores con esa búsqueda.',
      emptyLibrary: 'Tus jugadores guardados aparecerán aquí.',
      onStream: 'En stream',
      fromStream: 'Abrir jugador: {{name}}',
      newPlayer: 'Nuevo jugador',
      choosePlayer: 'Elige un jugador',
      choosePlayerHelp: 'Elige un jugador guardado para editar sus datos o agrega uno nuevo.',

      // Player details and saved choices
      detailsHeading: 'Datos del jugador',
      identityHeading: 'Perfil vinculado e identificadores',
      localId: 'ID local',
      startggId: 'ID de jugador de start.gg',
      profile: 'Ver perfil de start.gg',
      useImported: 'Usar el valor importado',
      aliases: 'Otros tags',
      gamesHeading: 'Preferencias por juego',
      game: 'Juego',
      chooseGameHelp: 'Elige un juego para guardar los personajes e ilustraciones de este jugador.',
      characters: 'Personajes, en orden de equipo',
      artwork: 'Ilustración del personaje',
      portrait: 'Retrato del personaje',
      clearGame: 'Borrar las preferencias de este juego',
      save: 'Guardar jugador',
      saved: 'Jugador guardado. Estas preferencias se usarán la próxima vez que lo cargues.',
      defaultsSaved: 'Preferencias guardadas para {{name}}.',
      defaultsModerated: 'Preferencias guardadas para {{name}}. Se bloqueó parte del texto.',
      defaultsSaveFailed: 'No se pudieron guardar las preferencias de {{name}}.',
      defaultsUnlinked: 'Este jugador no está en la biblioteca.',
      defaultsIdentityChanged: 'El jugador de start.gg vinculado cambió. Recarga su ficha e inténtalo de nuevo.',
      savedWithModeration: 'No se guardaron los cambios bloqueados en {{fields}}.',
      blockedTag: 'El tag del jugador contiene lenguaje bloqueado; escribe otro para guardar.',
      reload: 'Recargar ficha',
      delete: 'Eliminar jugador',
      deleted: 'Se eliminó al jugador de tu biblioteca.',
      confirmDelete: 'Confirmar eliminación',
      cancelDelete: 'Cancelar eliminación',
      unsaved: 'Cambios sin guardar',
      unsavedTitle: 'Cambios del jugador sin guardar',
      unsavedHelp: 'Guarda o descarta los cambios antes de cerrar la ficha del jugador.',
      saveContinue: 'Guardar y continuar',
      discardContinue: 'Descartar cambios',
      keepEditing: 'Seguir editando',
      actionFailed: 'No se pudo completar esta acción en la biblioteca de jugadores.',
      searchFailed: 'No se pudo buscar en tu biblioteca de jugadores.',
      loadFailed: 'No se pudo cargar este jugador. Selecciónalo de nuevo o escribe su nombre manualmente.',
      assetsFailed: 'No se pudieron cargar las ilustraciones. Las preferencias guardadas siguen disponibles.',
      photoHelp:
        'Recomendado: 1024 × 1536 px (2:3), de cabeza a cintura. Escribe el nombre del archivo con su extensión para usar una foto específica.',
      nicknameHelp: 'Apodo para la transmisión, distinto de los alias de búsqueda.',
      overrideHelp:
        'Tus cambios se conservan cuando se actualizan los datos de start.gg. Deja un campo vacío para ocultar su valor importado.',
      fields: {
        name: 'Tag del jugador',
        prefix: 'Equipo/Patrocinador',
        xHandle: 'Usuario de X',
        pronouns: 'Pronombres',
        country: 'Código de país',
        state: 'Estado / región',
        age: 'Edad',
        nickname: 'Apodo',
        displayFlag: 'Bandera personalizada',
        playerPhotoAssetId: 'Archivo de foto del jugador'
      },

      // Event imports and library files
      lookupLabel: 'Perfil de start.gg',
      lookupPlaceholder: 'URL del perfil o ID numérico del jugador',
      lookupHelp: 'También puedes pegar el código del perfil que aparece después de /user/.',
      lookup: 'Buscar jugador',
      lookupSaved: 'Se abrió la ficha guardada de {{name}}.',
      lookupImported: 'Se agregó a {{name}} desde start.gg.',
      export: 'Exportar biblioteca',
      importFile: 'Importar biblioteca',
      fileTooLarge: 'Elige un archivo de biblioteca de menos de 50 MB.',
      fileImported: 'Se agregaron {{added}} jugadores; se conservaron los {{skipped}} que ya estaban guardados.',
      importEvent: 'Importar jugadores del evento',
      stopImport: 'Detener importación',
      importStopped: 'Importación detenida. Los jugadores ya guardados permanecen en la biblioteca.',
      importProgress: 'Importando página {{page}} de {{total}}…',
      importDone: 'Importación completa. Se agregaron {{count}} jugadores y se actualizaron los perfiles existentes.',
      importFailed:
        'La importación se interrumpió. Los jugadores ya importados siguen guardados. Puedes volver a intentarlo.'
    },

    // Global broadcast appearance and portable presets
    appearance: {
      settings: 'Configuración',
      showImportedFonts: 'Incluir las fuentes importadas en las listas',
      addFont: 'Agregar fuente…',
      importedFont: 'Fuente importada',
      scoreboardTextScale: 'Tamaño del texto del marcador',
      importedFonts: 'Fuentes importadas',
      noImportedFonts: 'Todavía no hay fuentes importadas.',
      deleteFontLabel: 'Quitar {{name}}',
      deleteFontConfirm: '¿Quieres quitar «{{name}}» de JABS? Los marcadores que la usan volverán a su fuente predeterminada.',
      fontDeleted: 'Se quitó {{name}} de JABS.',
      fontDeleteFailed: 'JABS no pudo quitar la fuente.',
      fontImported: 'Se agregó {{name}} a la lista de fuentes.',
      fontFileInvalid: 'Elige un archivo TTF u OTF válido de hasta 20 MB.',
      fontImportFailed: 'JABS no pudo guardar la fuente.',
      loading: 'Cargando configuración…',
      bracketNames: 'Nombres del bracket',
      bracketNamesHelp:
        'Usa los nombres de tu comunidad para los encabezados. Los campos vacíos usan los nombres habituales; las rondas conservan sus nombres de start.gg.',
      colorOverride: 'Usar colores personalizados',
      primaryColor: 'Color principal',
      secondaryColor: 'Color secundario',
      colorHelp:
        'Al desactivar esta opción, vuelven los colores del estilo elegido. Las imágenes que agregaste conservan sus colores originales.',
      textSize: 'Tamaño del texto en overlays',
      smallText: 'Más pequeño',
      largeText: 'Más grande (predeterminado)',
      broadcastLanguage: 'Idioma de OBS',
      followLanguage: 'El mismo que JABS',
      animations: 'Reproducir animaciones de overlays',
      animationDelay: 'Retraso de animaciones (segundos)',
      animationDelayHelp:
        'Los overlays esperan este tiempo antes de entrar en OBS.',
      presets: 'Apariencias guardadas',
      savedPreset: 'Apariencia guardada',
      currentPreset: 'Apariencia en uso: {{name}}',
      presetModified: 'con cambios',
      usingDefaults: 'Apariencia actual: Valores predeterminados',
      customAppearance: 'Apariencia actual: Configuración personalizada',
      choosePreset: 'Elige una apariencia',
      presetName: 'Nombre de la apariencia',
      newPreset: 'Nueva apariencia',
      savePreset: 'Guardar apariencia',
      updatePreset: 'Actualizar apariencia',
      deletePreset: 'Eliminar apariencia',
      importPreset: 'Importar apariencia',
      exportPreset: 'Exportar apariencia actual',
      presetHelp:
        'Elige Nueva apariencia para empezar con los valores predeterminados. Ajusta las opciones, ponle un nombre y guárdala. Incluye colores, nombres del bracket, tamaño del texto, idioma y animaciones. Las apariencias importadas se aplican de inmediato. Puedes guardar hasta 20.',
      restoreDefaults: 'Restablecer valores',
      restoreHelp: 'Vuelve a la apariencia inicial y conserva tus apariencias guardadas.',
      defaultPresetName: 'Mi stream',
      importFailed: 'No se pudo importar la apariencia',
      importHelp: 'Elige un archivo JSON de apariencia de JABS exportado desde Configuración.',
      exportFailed: 'No se pudo exportar la apariencia',
      tryAgain: 'Inténtalo de nuevo cuando termine de guardarse la configuración.',
      startingRound: 'Ronda inicial de {{bracket}}'
    },
    // Bracket OBS screen
    bracketScreen: {
      selectionEmpty: 'Sin fase ni pool seleccionados',
      headingLabel: 'Título del encabezado',
      eventLabel: 'Nombre del evento',
      title: 'Bracket',
      winners: 'Ganadores',
      losers: 'Perdedores',
      loading: 'Cargando configuración del bracket…',
      winnersRounds: 'Ronda inicial de ganadores',
      losersRounds: 'Ronda inicial de perdedores',
      autoRounds: 'Automático',
      loadingPools: 'Cargando pools…',
      refresh: 'Actualizar bracket',
      refreshHelp:
        'Las fases activas de Top 8 se actualizan cada 30 segundos. Los demás pools activos se actualizan cada minuto. Los pools terminados se actualizan manualmente.',
      chooseScope: 'Elige una fase y un pool para mostrar el bracket.',
      waiting: 'Cargando el pool seleccionado…',
      noMatches: 'Este pool todavía no tiene partidas publicadas.',
      failed: 'No se pudo actualizar el bracket',
      winnerOf: 'Ganador: {{round}}',
      loserOf: 'Perdedor: {{round}}',
      tbd: 'Por definir',
      bye: 'Bye'
    },

    // Header and connection status
    topbar: {
      onStream: 'En transmisión',
      loadingState: 'Cargando estado…',
      apiVerified: 'API verificada',
      sessionToken: 'Token de sesión',
      tokenStored: 'Token guardado',
      sessionMode: 'Modo de sesión',
      needsToken: 'Requiere token'
    },

    // App updates
    updates: {
      check: 'Buscar actualizaciones',
      updateNow: 'Actualizar ahora',
      restart: 'Reiniciar ahora',
      title: 'Actualizar JABS',
      current: 'JABS está actualizado.',
      available: 'La versión {{version}} está disponible.',
      confirm: '¿Actualizar JABS de {{current}} a {{next}}?',
      description: 'Actualiza JABS para obtener nuevas funciones, mejoras y correcciones para tus transmisiones.',
      installRestart: 'Instalar y reiniciar',
      restartNotice:
        'JABS se reiniciará. Las fuentes de OBS se desconectarán por un momento. Exporta cualquier gráfico pendiente antes de actualizar.',
      finishEditing:
        'Termina de editar y espera a que se guarden los cambios o se envíen los resultados antes de actualizar.',
      downloading: 'Descargando actualización…',
      installing: 'Instalando actualización…',
      restarting: 'Reiniciando JABS…',
      installed: 'La actualización está instalada. Reinicia JABS para terminar.',
      development: 'Las actualizaciones están disponibles en las versiones instaladas.',
      unavailable: 'Las actualizaciones no están disponibles en esta versión.',
      packageManager:
        'Actualiza este paquete de Linux con tu gestor de paquetes. La AppImage permite actualizar desde JABS.',
      supportFailed: 'No se pudo cargar la configuración de actualización. Reinicia JABS e inténtalo de nuevo.',
      checkFailed: 'No se pudieron buscar actualizaciones. Revisa tu conexión a internet e inténtalo de nuevo.',
      installFailed: 'No se pudo instalar la actualización. Inténtalo de nuevo.',
      restartFailed:
        'La actualización está instalada, pero JABS no pudo reiniciarse. Inténtalo de nuevo o cierra y vuelve a abrir JABS.'
    },

    // Workspace navigation and overlay settings
    teamBattle: {
      font: 'Fuente del marcador',
      team: 'Equipo {{number}}',
      name: 'Nombre del equipo',
      flag: 'Bandera',
      sponsorsFailed: 'No se pudieron cargar los logos de sponsors/.',
      score: 'Puntos / vidas',
      apply: 'Aplicar cambios',
      loadError: 'No se pudo cargar la batalla por equipos.',
    },
    multistream: {
      off: 'Desactivado',
      round: 'Ronda',
      broadcastName: '{{player}} · Nombre en pantalla',
      playerFlag: '{{player}} · Bandera',
      automaticFlag: 'Usar bandera del jugador',
      temporaryNames: 'Los nombres en pantalla se borran al reiniciar JABS. Deja el campo vacío para usar el tag del jugador.',
      save: 'Guardar marcador',

      style: 'Marcador de multitransmisión',
      automatic: 'Predeterminado del juego',
      count: 'Partidas simultáneas',
      order: 'Las primeras partidas de la cola aparecen de izquierda a derecha, empezando por la fila superior. Cambia el orden de la cola para mover una partida.',
      obs: 'En OBS, agrega una fuente de navegador de 1920 × 1080 encima de las capturas de juego. Cada marcador cubre una captura de 960 × 540.',
      queue: 'Abrir la cola de partidas',
      empty: 'Esperando una partida en la cola',
    },
    workspaces: {
      aria: 'Espacios de trabajo de JABS',
      bracket: 'Manejo de bracket',
      customScoreboard: 'Marcador personalizado',
      otherOverlays: 'Overlays',
      topEight: 'Generador de Top 8',
      thumbnail: 'Generador de miniaturas de YouTube',
      overlayCharactersTitle: 'Personajes de la partida',
      otherOverlaysTitle: 'Overlays para OBS',
      obsSource: 'Fuente de navegador de OBS',
      resolvingObs: 'Cargando la URL de OBS…',
      styling: 'Estilo',
      liveStyle: 'Usar estilo de la partida en vivo',
      transparentBackground: 'Fondo transparente',
      playerStats: {
        loading: 'Cargando ajustes de estadísticas…',
        sharedSettings: 'Ajustes compartidos para Jugador 1 y Jugador 2',
        showTournamentLogo: 'Mostrar logo del torneo',
        showPlacementLogos: 'Mostrar logos de torneos en los resultados',
        showSponsorLogo: 'Mostrar logo del equipo o patrocinador',
        showPlayerPhoto: 'Mostrar foto del jugador',
        showCharacter: 'Mostrar personaje',
        failedTitle: 'No se pudieron actualizar las estadísticas',
        failed: 'No se pudieron guardar los ajustes de estadísticas.'
      },
      // Commentator settings
      commentator: {
        swap: 'Intercambiar comentaristas',
        loading: 'Cargando presentación de comentaristas…',
        tournament: 'Nombre del torneo',
        person: 'Comentarista {{count}}',
        name: 'Nombre al aire',
        handle: 'Red social',
        presentTimed: 'Presentar por 10 segundos',
        showPersistent: 'Dejar en pantalla',
        hide: 'Ocultar overlay',
        timed: 'Los comentaristas aparecerán y desaparecerán durante 10 segundos.',
        persistent: 'Los comentaristas permanecerán visibles.',
        hidden: 'Presentación de comentaristas oculta.',
        failedTitle: 'No se pudo actualizar el overlay de comentaristas',
        failed: 'No se pudo actualizar el overlay de comentaristas.'
      },
      // Winner and Champion settings
      resultScreen: {
        composition: 'Diseño',
        classic: 'Clásica',
        victory: 'Victoria',
        spotlight: 'Protagonista',
        highlight: 'Highlight',
        showArtworkOutline: 'Mostrar contorno de las imágenes',
        moveIdentity: 'Arrastra los nombres en la vista previa o selecciónalos con Tab y usa las flechas.',
        resetIdentityPosition: 'Restablecer posición del nombre',
        showIdentity: 'Mostrar nombre del jugador',
        showWinnerTitle: 'Conservar título de ganador o campeón',
        showConfetti: 'Mostrar confeti',
        loading: 'Cargando ajustes…',
        currentWinner: 'Ganador actual',
        winner: 'Ganador del set',
        champion: 'Campeón',
        noWinner: 'Esperando una ventaja en el marcador',
        showTournamentLogo: 'Mostrar logo del torneo',
        showPlayerPhoto: 'Mostrar foto del jugador',
        showSponsorLogo: 'Mostrar logo del equipo/patrocinador',
        showCharacter: 'Mostrar personaje',
        doubleDq: 'start.gg marcó a ambos jugadores como descalificados',
        doubleDqNoWinner: 'La pantalla de ganador esperará un marcador final en JABS.',
        winnerMismatch: 'Ganadores distintos',
        winnerConflict: 'JABS y start.gg muestran ganadores distintos',
        localResult: 'Según el marcador de JABS, {{winner}} ganó {{winnerScore}}–{{loserScore}}.',
        reportedWinner: 'En start.gg figura {{winner}} como ganador.',
        reportedDqWinner: 'En start.gg figura {{winner}} como ganador por descalificación.',
        broadcastWinner: 'La gráfica de ganador mostrará a {{winner}}.',
        useReportedWinner: 'Mostrar a {{winner}} (start.gg)',
        useLocalWinner: 'Mostrar a {{winner}} (marcador de JABS)',
        winnerChoiceFailed: 'No se pudo cambiar el ganador para la transmisión',
        unavailableForWinner: 'No se encontró una imagen.',
        failedTitle: 'No se pudo actualizar la pantalla de ganador y campeón',
        failed: 'No se pudo actualizar la presentación de ganador y campeón.'
      },
      // Overlay descriptions
      tools: {
        queueTicker: {
          title: 'Franja de la cola',
          description: 'Muestra las próximas partidas y los resultados recientes en la parte inferior.'
        },
        playerStats: {
          title: 'Estadísticas del jugador',
          description:
            'Muestra los resultados recientes de cualquiera de los dos jugadores. Durante un torneo, también muestra su recorrido.'
        },
        versus: {
          title: 'Pantalla versus',
          description:
            'Presenta una exhibición o una partida de torneo con resultados recientes e historial de enfrentamientos.',
          next: 'Elige un juego para la exhibición en Editar estado de transmisión, o envía un set de torneo al stream.'
        },
        winner: {
          title: 'Pantalla de ganador y campeón',
          description:
            'Celebra al ganador del set o campeón del torneo con arte, foto y logo de equipo/patrocinador opcionales.'
        },
        commentators: {
          title: 'Vista de comentaristas',
          description: 'Presenta dos comentaristas al aire y sus redes sociales.'
        },
        topEightMatchups: {
          title: 'Enfrentamientos del Top 8',
          description:
            'Presenta los dos enfrentamientos iniciales de ganadores y los dos de perdedores con un retrato por jugador.'
        },
        bracket: {
          title: 'Vista del bracket',
          description:
            'Muestra un pool seleccionado con rondas de ganadores y perdedores, marcadores y banderas de jugadores.'
        }
      },
      // Graphic generator descriptions
      generators: {
        topEight: {
          title: 'Generador de Top 8',
          description: 'Crea un gráfico de Top 8 con arte de personajes o fotos de jugadores.',
          emptyState: 'Elige un juego y completa las posiciones para crear un gráfico de Top 8.'
        },
        thumbnail: {
          title: 'Generador de miniaturas de YouTube',
          description: 'Crea una miniatura de YouTube con tus propias imágenes y fondo.',
          emptyState: 'Elige un juego e ingresa a ambos jugadores para crear una miniatura.'
        }
      },
      // Versus Screen settings
      versusScreen: {
        failedTitle: 'No se pudo actualizar la pantalla versus',
        failed: 'No se pudo guardar la configuración de la pantalla versus.',
        showScrollingRails: 'Mostrar bandas de texto en movimiento',
        informationLayout: 'Diseño de la información',
        informationLayouts: { standard: 'Estándar', compact: 'Compacto' },
        mirrorCharacterPlacement: 'Reflejar posición del personaje',
        showMatchBackdrop: 'Fondo de la información de la partida',
        matchBackdropHelp: 'Las filas de comparación e historial conservan su fondo.',
        statsHeading: 'Comparación de jugadores',
        statsHelp:
          'Elige hasta cuatro filas. Si repites un dato, las filas se intercambian. Los apodos aparecen si ambos jugadores tienen uno. Los resultados y porcentajes se calculan con el historial local de este juego. Solo se cuentan las partidas de sets con marcador.',
        statRow: 'Fila {{number}}',
        hiddenRow: 'Oculta',
        showHeadToHead: 'Mostrar enfrentamientos de start.gg',
        showLocalHeadToHead: 'Mostrar enfrentamientos del historial local',
        startgg: 'Historial de enfrentamientos en start.gg',
        noSet: 'No hay una partida preparada',
        livePreview: 'Vista previa',
        refreshHistory: 'Actualizar historial de estos jugadores',
        historyUpdated: 'Historial actualizado',
        historyUpdatedHelp: 'Se cargaron los enfrentamientos desde start.gg.',
        historyLoading: 'Cargando historial de enfrentamientos…',
        historyFailed: 'No se pudo actualizar el historial. Puedes seguir con la partida e intentarlo de nuevo.',
        historyEntries: 'resultados cargados',
        startggProfileError: 'Elige un juego y vincula a ambos jugadores con sus perfiles de start.gg.',
        obsCurrent: 'OBS está actualizado',
        obsPending: 'Actualizando OBS…',
        loadingScreenSettings: 'Cargando configuración de la pantalla versus…'
      }
    },

    // Utility groups
    utilityGroups: { moderation: 'Moderación', media: 'Recursos', bracket: 'Bracket', obs: 'OBS', matches: 'Partidas' },

    // start.gg connection and bracket browser
    startgg: {
      publicAccess: 'Consulta pública',
      publicHelp:
        'Consulta torneos públicos y controla tus overlays sin token. Agrega uno para reportar resultados a start.gg.',
      reportToken:
        'Agrega un token de start.gg para reportar resultados. Puedes seguir editando tu overlay localmente.',
      title: 'Bracket de start.gg',
      description: 'Conecta, carga un evento y elige el siguiente set para stream.',
      verified: 'Verificado',
      session: 'Sesión',
      stored: 'Guardado',
      offline: 'Sin conexión',
      apiAccess: 'Acceso a la API',
      tokenLocal: 'JABS envía tu token solo a la API de desarrolladores de start.gg.',
      sessionStorage:
        'El almacenamiento seguro de credenciales no está disponible. Puedes usar un token hasta cerrar JABS sin guardarlo en el disco.',
      tokenPlaceholder: 'Pega el token de start.gg',
      saveToken: 'Guardar token',
      useForSession: 'Usar durante la sesión',
      removeToken: 'Eliminar token',
      tournament: 'Torneo',
      tournamentPlaceholder: 'Slug del torneo o URL de start.gg',
      loadEvents: 'Cargar eventos',
      unloadTournament: 'Cerrar torneo',
      unloadTournamentHint:
        'Quita el torneo cargado, los filtros, el selector de sets y el estado activo de la transmisión.',
      recent: 'Recientes',
      recentAria: 'Torneos recientes',
      clearCache: 'Borrar historial del bracket',
      clearCacheHint: 'Limpia el selector de sets y el historial de torneos recientes.',
      activeStateStays: 'La partida en stream se mantiene.',
      detectedProfile: 'Perfil de juego detectado',
      eventAria: 'Evento del torneo',
      selectEvent: 'Selecciona un evento'
    },

    // Bracket browsing
    browser: {
      selectEvent: 'Selecciona un evento para recargar el bracket.',
      updatedAt: 'Bracket actualizado: {{time}}',
      gameProfile: 'Perfil de juego para el set',
      reloadAssets: 'Recargar recursos',
      reloadAssetsHint: 'Busca de nuevo ilustraciones, fotos y logos locales.',
      assetsReloaded:
        'Recursos recargados · Arte de personajes: {{characterArt}} · Logos de torneos: {{tournamentLogos}} · Logos de patrocinadores: {{sponsorLogos}} · Fotos de jugadores: {{playerPhotos}}',
      logosReloaded: 'Se encontraron {{count}} logo(s) de torneo.',
      assetsReloadFailed: 'No se pudieron recargar los catálogos locales de recursos.',
      chooseProfile: 'Elige un perfil de juego',
      unknownGame:
        'Este juego usa un perfil de overlay existente. Puedes cambiarlo aquí. El nombre del juego y sus imágenes se conservan.',
      phase: 'Fase',
      allPhases: 'Todas las fases',
      pool: 'Pool / grupo de fase',
      allPools: 'Todos los pools de la fase',
      stationNumber: 'Estación',
      stationPlaceholder: 'p. ej., 3',
      browse: 'Explorar',
      poolPages: 'Páginas de pools',
      allEventSets: 'Todos los sets del evento',
      refresh: 'Actualizar selector de sets',
      refreshHint: 'Obtiene los sets más recientes para los filtros actuales.'
    },

    // Set selection and filters
    selector: {
      queued: 'En cola',
      open: 'Seleccionar set',
      pillFilters: 'Filtrar por:',
      pillFiltersHelp:
        'Los filtros se aplican a los sets cargados. Desplázate para cargar más o busca para cargar todas las páginas.',
      statusFilter: 'Estado',
      stationFilter: 'Estación',
      streamFilter: 'Transmisión asignada',
      clearFilters: 'Quitar filtros',
      noFilterMatch: 'Ningún set cargado coincide con estos filtros.',
      streamRefreshFailed:
        'No se pudieron actualizar las transmisiones asignadas. Se siguen mostrando las cargadas anteriormente.',
      title: 'Seleccionar set',
      view: 'Vista de {{scope}}',
      total: '{{count}} en total',
      bracketOrder: 'orden del bracket de start.gg',
      dirtyWarning: 'Esperando a que terminen de guardarse los cambios.',
      pendingOutcome: 'Confirma o desmarca el resultado W/DQ pendiente.',
      search: 'Buscar sets',
      searchPlaceholder: 'Jugador, ronda, estación o ID del set',
      loadingAll: 'Cargando todas las páginas del bracket para buscar…',
      searchProgress:
        'Buscando en todo el bracket · página {{loaded}} de {{total}}. Los resultados aparecen al encontrarlos.',
      scanningFor: 'Buscando “{{query}}” en las páginas restantes del bracket…',
      searchAll: 'La búsqueda abarca los {{count}} sets de esta vista.',
      focusSearch: 'Escribe una búsqueda para cargar partidas de todas las páginas.',
      searchView: 'La búsqueda abarca toda esta vista.',
      regionAria: 'Sets cargados del torneo',
      loadingSets: 'Cargando sets…',
      loadingMore: 'Cargando más sets',
      scrollMore: 'Desplázate para cargar más',
      allLoaded: 'Todos los sets están cargados',
      none: 'No se encontraron sets en esta vista.',
      noMatch: 'Ningún set de esta vista coincide con “{{query}}”.',
      tbd: 'Por definir',
      winner: 'Ganador',
      loser: 'Perdedor',
      disqualified: 'Descalificado',
      setPages: 'Páginas de sets',
      streamAssignment: '{{platform}} · {{name}}',
      streamPlatforms: { youtube: 'YouTube', twitch: 'Twitch', stream: 'Transmisión' },
      scope: {
        event: 'Evento',
        phase: 'Fase',
        pool: 'Pool',
        station: 'Estación {{number}}'
      }
    },

    // Stream match editor
    editor: {
      enableShortcuts: 'Activar atajos de teclado',
      selectMatch: 'Selecciona un set de start.gg antes de recargarlo.',
      waitSave: 'Espera a que se guarden los cambios antes de usar estos controles.',
      waitAction: 'Espera a que termine la acción en curso.',
      title: 'Editar estado de transmisión',
      clearPlayers: 'Borrar datos de jugadores',
      clearPlayersHelp:
        'Usa Borrar datos de jugadores para preparar una partida local. Para reportar resultados a start.gg, carga la partida desde Partidas → Seleccionar set. Ingresar jugadores manualmente no vinculará una partida al torneo en curso.',
      exhibitionTitle: 'Título de la exhibición',
      exhibitionLogo: 'Logo de la exhibición',
      showExhibitionLogo: 'Mostrar logo de la exhibición',
      exhibitionLogoBackdrop: 'Logo de la exhibición detrás de los jugadores',
      chooseExhibitionLogo: 'Elige un logo de exhibición en <extras>Logo de la exhibición</extras>.',
      description: 'Los cambios se guardan automáticamente después de que JABS los comprueba y luego actualizan OBS.',
      unsaved: 'Sin guardar',
      savePending: 'Pendiente de guardar',
      saving: 'Actualizando OBS…',
      notSent: 'No enviado a OBS',
      gameProfile: 'Perfil de juego',
      detectedGame: 'Juego detectado',
      styling: 'Estilo del marcador',
      sideMedia: 'Paneles laterales (marcador 4:3)',
      openSides: 'Ventanas transparentes',
      sideCharacters: 'Ilustraciones de personajes',
      sidePhotos: 'Fotos de jugadores',
      tintSides: 'Aplicar los colores del tema al fondo y a las imágenes',
      sideHelp: 'Centra el juego de 1440 × 1080 en una escena de 1920 × 1080. Si usas cámaras, coloca cada toma detrás de una ventana de 240 × 576 en X 0 o 1680 y en Y 222.',
      sideError: 'No se pudo guardar la configuración del marcador 4:3.',
      scoreboardFont: 'Fuente del marcador',
      fontSettingsLoading: 'Cargando ajustes de fuente…',
      fontSettingsRetrying: 'Reconectando con los ajustes de fuente…',
      fontSaveFailed: 'No se pudo guardar la fuente del marcador. Inténtalo de nuevo.',
      stylingDescription:
        'Elige el diseño del marcador. El juego determina los personajes disponibles y la ubicación de los datos de cada jugador.',
      detectedOverride: 'Detectado del evento: {{profile}}. Puedes cambiarlo después de cargar el set.',
      matchLength: 'Formato de la partida',
      formatOnStream: 'Formato en pantalla',
      previewFormat: 'Formato para la vista previa',
      selectFormatEvent: 'Selecciona un evento',
      loadingRoundFormats: 'Cargando formatos de las rondas…',
      noRoundFormats: 'No hay formatos de ronda disponibles',
      roundFormatsFailed: 'No se pudieron cargar todos los formatos de ronda',
      offlineFormat: 'Formato predeterminado del evento presencial',
      startggFormatUnavailable: 'No disponible en start.gg',
      displayName: 'Nombre visible',
      round: 'Ronda',
      exhibitionName: 'Nombre de la exhibición',
      roundPlaceholder: 'p. ej., Final de ganadores',
      station: 'Estación',
      stationPlaceholder: 'p. ej., Transmisión A',
      playerOne: 'Jugador 1',
      playerTwo: 'Jugador 2',
      save: 'Guardar estado de transmisión',
      discard: 'Descartar borrador',
      reload: 'Actualizar set actual',
      reloadHint:
        'Actualiza jugadores, marcadores, estado, datos del bracket e historial de Versus. Úsalo si un set sin jugar sigue apareciendo como completado después de restablecerlo en start.gg.',
      playerTag: 'Tag del jugador',
      prefix: 'Equipo/Patrocinador',
      character: 'Personaje',
      characters: 'Personajes',
      notShown: 'No mostrar',
      unavailableCharacter: 'No disponible: {{character}}',
      colorOutfit: 'Color / atuendo',
      defaultOutfit: 'Predeterminado',
      selectCharacterFirst: 'Selecciona primero un personaje',
      noExtraOutfits: 'No hay atuendos extra disponibles',
      xHandle: 'Usuario de X',
      state: 'Estado / provincia',
      chooseCountryFirst: 'Elige primero un país',
      pronouns: 'Pronombres',
      seed: 'Seed',
      country: 'País',
      displayFlag: 'Bandera mostrada',
      countrySearch: 'Buscar país, código ISO o bandera Pride'
    },

    // Broadcast details
    broadcast: {
      showSeeds: 'Mostrar seeds en los marcadores',
      sharedLogoHelp: 'Usa el logo elegido aquí o, si no seleccionas uno, el de Apariencia del marcador.',
      sponsorLogoHelp: 'Muestra el logo del equipo o patrocinador de cada jugador cuando esté disponible.',
      enabled: '{{count}} activos',
      optional: 'Rieles y logo opcionales',
      showRails: 'Mostrar rieles informativos inferiores',
      leftRail: 'Riel izquierdo',
      leftPlaceholder: 'p. ej., !bracket · matcherino',
      rightRail: 'Riel derecho',
      rightPlaceholder: 'p. ej., twitch.tv/tucanal',
      showLogo: 'Mostrar logo del torneo / patrocinador',
      logo: 'Logo',
      useRailsLogo: 'Usar logo de los rieles',
      unavailableLogo: 'No disponible: {{logo}}',
      chooseLogo: 'Elige un logo',
      logoHint: 'Agrega archivos PNG, JPEG o WebP a Logos de torneos y elige Recargar recursos.',
      reloadLogos: 'Actualizar logos'
    },

    // Live match controls
    live: {
      startggFormat: 'start.gg · {{format}}',
      title: 'Controles en vivo',
      dirtyWarning: 'Esperando a que terminen de guardarse los cambios de transmisión.',
      report: 'Reportar resultado',
      obsTitle: 'URLs de OBS',
      obsHelp:
        'Mantén JABS abierto mientras usas sus fuentes en OBS. Si una fuente queda en blanco, abre sus propiedades en OBS y elige Actualizar caché de la página actual.',
      resolvingObs: 'Cargando la URL de OBS…',
      copied: 'Copiado',
      copyObs: 'Copiar URL de overlay',
      copiedOverlay: 'URL copiada: {{overlay}}',
      overlayNames: {
        'team-battle': 'Batalla por equipos',
        multistream: 'Multitransmisión',
        'queue-ticker': 'Franja de la cola',
        score: 'Scoreboard',
        versus: 'Pantalla versus',
        'stats-player-1': 'Estadísticas: Jugador 1',
        'stats-player-2': 'Estadísticas: Jugador 2',
        winner: 'Ganador y campeón',
        champion: 'Campeón',
        'top-eight-matchups': 'Partidas del Top 8',
        commentators: 'Comentaristas',
        bracket: 'Bracket'
      },
      playerOnePoint: '+1 al jugador 1',
      subtractPlayerOnePoint: '−1 al jugador 1',
      playerTwoPoint: '+1 al jugador 2',
      subtractPlayerTwoPoint: '−1 al jugador 2'
    },

    // Set actions
    setActions: {
      closeAria: 'Cerrar acciones del set',
      send: 'Enviar a transmisión',
      sendHelp: 'Muestra los jugadores y los datos de esta partida en OBS.',
      queueHelp: 'Prepara esta partida mientras la actual sigue en transmisión.',
      queuedHelp: 'Abre la cola de partidas.',
      quick: 'Actualización rápida de marcador',
      loading: 'Cargando set…',
      quickHelp: 'Registra el marcador y reporta el resultado sin cambiar la partida en transmisión.',
      alreadyComplete: 'Este set ya se muestra como completado en start.gg.',
      accepted: 'Aceptado por start.gg',
      streamUnchanged: 'La partida activa de transmisión no cambió.',
      bracketSet: 'Set del bracket',
      historyWarning:
        'Este set se cargó con marcador, pero sin historial de juegos. Para reportar el marcador exacto, reinícialo y registra cada juego en orden. De lo contrario, JABS solo puede reportar al ganador.',
      charactersFor: 'Personajes · {{player}}',
      characterHelp:
        'Elige los personajes antes de sumar la victoria del juego. Deja este campo vacío para no reportar ningún personaje.',
      mobileCharacterPrompt: 'Opcional: elige un personaje antes de agregar una victoria.',
      resultCheck: 'Comprobación del resultado',
      winner: '{{winner}} gana {{winnerScore}}–{{loserScore}}',
      reporting: 'Reportando…',
      confirm: 'Confirmar y actualizar bracket',
      safety:
        'JABS comprueba que start.gg no haya cambiado este set antes de enviarlo. Esto nunca reemplaza la partida mostrada en OBS.'
    },

    // Result reporting checks
    outcomes: {
      chooseWinner: 'Elige a uno de los jugadores como ganador.',
      winAction: 'Marcar a {{player}} como ganador',
      dqAction: 'Descalificar a {{player}}',
      winLoss: 'Victoria W/L de {{winner}}',
      dq: '{{winner}} gana por descalificación de {{loser}}',
      confirmWinLoss:
        '¿Reportar a {{winner}} como ganador sobre {{loser}} (W/L) en el set {{setId}} de start.gg? No se enviarán marcadores ni selecciones de personajes.',
      confirmDQ:
        '¿Descalificar a {{loser}} y reportar a {{winner}} como ganador del set {{setId}} en start.gg? No se enviarán marcadores ni selecciones de personajes.',
      accepted: 'start.gg aceptó el resultado.'
    },
    readiness: {
      upstreamReset: 'Restablece o actualiza el marcador local antes de reportar este resultado.',
      alreadyComplete: 'Este set ya se muestra como completado en start.gg.',
      setMissing: 'Carga un set de start.gg antes de reportar un resultado.',
      exhibitionLocalOnly: 'Los marcadores de exhibición quedan en JABS y no se pueden reportar a start.gg.',
      entrantsMissing: 'Se requieren los ID de ambos participantes de start.gg para reportar un resultado.',
      scoreIncomplete:
        'Completa primero el marcador local. Este mejor de {{bestOf}} termina al llegar a {{target}} victorias.',
      offlineFormatRequired: 'Elige Mejor de 3 o Mejor de 5 en el editor de transmisión antes de reportar el resultado.',
      formatUnavailable: 'Revisa el formato de la partida en start.gg y vuelve a cargarla para reportar el marcador.',
      historyMismatch:
        'El historial de juegos no coincide con el marcador en vivo. Corrige o reinicia el marcador antes de reportar.'
    },

    // Accessibility labels
    aria: {
      decreaseScore: 'Reducir marcador de {{player}}',
      increaseScore: 'Aumentar marcador de {{player}}'
    },

    // Custom scoreboard editor
    customScoreboard: {
      font: 'Fuente',
      sponsorColor: 'Color del texto de equipo/patrocinador',
      sponsorThemeColors: 'Usar colores del tema para equipo/patrocinador',
      flagSize: 'Tamaño de la bandera',
      flagSlant: 'Inclinación de la bandera',
      clipFlagToFrame: 'Recortar la bandera al marco',
      clipFlagHelp: 'La bandera se muestra solo donde el PNG tiene imagen visible.',
      title: 'Marcador personalizado',
      description:
        'Usa tu propio diseño transparente mientras JABS mantiene al día nombres, puntajes, banderas y datos de transmisión.',
      name: 'Nombre del marcador',
      image: 'PNG transparente del marcador',
      imageHelp:
        '1920×1080, hasta 20 MB. Si el ancho o el alto difieren por hasta 16 píxeles, la imagen se ajusta al tamaño.',
      import: 'Importar marcador',
      savedScoreboards: 'Marcadores guardados',
      none: 'Elige un marcador',
      loadFailed: 'JABS no pudo cargar los marcadores personalizados.',
      imageLoadFailed: 'JABS no pudo cargar la imagen de ese marcador. Intenta importarla de nuevo.',
      loadSetFirst: 'Envía un set a transmisión antes de elegir un marcador personalizado.',
      chooseFileAndName: 'Elige un PNG y escribe un nombre para el marcador.',
      imported: 'Marcador personalizado importado y seleccionado para OBS.',
      importFailed: 'JABS no pudo importar ese marcador.',
      saved: 'Diseño del marcador guardado.',
      saveFailed: 'JABS no pudo guardar el diseño del marcador.',
      deleteConfirm: '¿Eliminar “{{name}}”? Esta acción no se puede deshacer.',
      deleted: 'Marcador personalizado eliminado.',
      deleteFailed: 'JABS no pudo eliminar el marcador personalizado.',
      savedName: 'Nombre del diseño',
      adjustRegion: 'Elemento seleccionado',
      mirrorToPlayer: 'Reflejar al jugador {{number}}',
      dragHelp:
        'Arrastra un elemento para moverlo. Alt+clic selecciona el que está debajo. Las flechas mueven 1 px; Mayús+flecha, 10 px.',
      keyboardCanvas: 'Área para posicionar el marcador personalizado',
      alignment: 'Alineación',
      textColor: 'Color del texto',
      overrideScoreColor: 'Usar un color propio para el puntaje del jugador {{number}}',
      scoreColor: 'Color del puntaje del jugador {{number}}',
      autosaveHelp: 'Los cambios se guardan automáticamente.',
      autosave: {
        saved: 'Cambios guardados',
        saving: 'Guardando diseño…',
        incomplete: 'Revisa los datos del diseño',
        error: 'Cambios sin guardar'
      },
      retry: 'Reintentar guardado',
      active: 'En uso',
      useInObs: 'Usar en OBS',
      useAutomatic: 'Usar estilos de JABS',
      delete: 'Eliminar marcador',
      regions: {
        playerOneSponsorLogo: 'Jugador 1 · Logo de equipo/patrocinador',
        playerOneFlag: 'Jugador 1 · Bandera',
        playerOneXHandle: 'Jugador 1 · Usuario de X',
        playerOneName: 'Jugador 1 · Nombre y equipo/patrocinador',
        playerOnePronouns: 'Jugador 1 · Pronombres',
        playerOneSeed: 'Jugador 1 · Seed',
        playerOneScore: 'Jugador 1 · Puntaje',
        playerTwoSponsorLogo: 'Jugador 2 · Logo de equipo/patrocinador',
        playerTwoFlag: 'Jugador 2 · Bandera',
        playerTwoXHandle: 'Jugador 2 · Usuario de X',
        playerTwoName: 'Jugador 2 · Nombre y equipo/patrocinador',
        playerTwoPronouns: 'Jugador 2 · Pronombres',
        playerTwoSeed: 'Jugador 2 · Seed',
        playerTwoScore: 'Jugador 2 · Puntaje',
        matchLabel: 'Datos de la partida',
        logo: 'Logo del torneo',
        infoLeft: 'Riel inferior izquierdo',
        infoCenter: 'Riel inferior central',
        infoRight: 'Riel inferior derecho'
      },
      align: { left: 'Izquierda', center: 'Centro', right: 'Derecha' },
      visibility: {
        scores: 'Mostrar puntajes',
        slantFlags: 'Inclinar las banderas',
        flags: 'Mostrar banderas',
        sponsors: 'Mostrar equipos y patrocinadores',
        xHandles: 'Mostrar usuarios de X',
        pronouns: 'Mostrar pronombres',
        seeds: 'Mostrar seeds',
        round: 'Mostrar ronda',
        tournamentLogo: 'Mostrar logo del torneo',
        bottomRails: 'Mostrar datos en los rieles inferiores'
      },
      outlineLabel: 'Contorno del texto',
      outline: { none: 'Ninguno', soft: 'Suave', strong: 'Fuerte' },
      typography: {
        nameSize: 'Nombre del jugador',
        metaSize: 'Datos del jugador',
        scoreSize: 'Puntaje',
        contextSize: 'Ronda y rieles'
      }
    },

    // Top 8 Matchups
    topEightMatchups: {
      showPlayerPhotos: 'Mostrar fotos de jugadores',
      dragCharacterArt: 'Arrastra la imagen del personaje para ajustar su posición. Agrupa los trajes con la misma pose para moverlos juntos.',
      photoPosition: 'Posición de la foto',
      photoPositions: { left: 'Abajo a la izquierda', center: 'Abajo al centro', right: 'Abajo a la derecha' },
      title: 'Enfrentamientos del Top 8',
      description:
        'Presenta los dos enfrentamientos iniciales de ganadores y los dos de perdedores con un retrato por jugador.',
      eventName: 'Nombre del evento',
      detect: 'Buscar enfrentamientos en el evento cargado',
      loading: 'Cargando la configuración de enfrentamientos del Top 8…',
      retry: 'Intentar de nuevo',
      winners: 'Ganadores',
      losers: 'Perdedores',
      player: 'Jugador {{number}}',
      portrait: 'Retrato del personaje',
      firstPage: 'Cargando la primera página del bracket…',
      explicitPhase: 'Cargando la fase «{{phase}}»…',
      topologyFallback: 'No se encontró una fase Top 8. Se revisará el bracket del evento…',
      pages: 'Cargando las páginas {{start}}–{{end}} de {{total}}…',
      analyzePhase: 'Buscando los cuatro enfrentamientos iniciales en «{{phase}}»…',
      analyzeEvent: 'Revisando {{count}} sets del evento…',
      notDetected:
        'JABS no pudo identificar un único bracket de Top 8. Revisa la estructura del evento o ingresa los jugadores manualmente.',
      tooLarge: 'El evento es demasiado grande para revisarlo de una vez. Primero selecciona la fase o el grupo final.',
      detected: 'Se cargaron los cuatro enfrentamientos iniciales del Top 8.',
      unavailable: 'La configuración de enfrentamientos del Top 8 no está disponible.',
      serializeFailed: 'JABS no pudo preparar la configuración de enfrentamientos del Top 8.',
      invalidStyling: 'Elige un estilo compatible.',
      invalidCatalog: 'Elige un catálogo de arte de personajes válido.',
      invalidTournamentName: 'Ingresa un nombre de torneo de 1 a 120 caracteres.',
      invalidMatchupCount: 'Los enfrentamientos del Top 8 requieren exactamente cuatro partidas.',
      invalidBracketOrder:
        'Los enfrentamientos del Top 8 requieren dos partidas de ganadores seguidas de dos de perdedores.',
      invalidPlayerName: 'Ingresa un nombre de 1 a 100 caracteres para cada jugador.',
      blockedCharacter: 'Ese nombre de personaje contiene texto bloqueado. Elige otro personaje.',
      blockedTournamentName: 'El nombre del torneo contiene texto bloqueado.',
      blockedEventName: 'El nombre del evento contiene texto bloqueado.',
      blockedPlayerName: 'El nombre de un jugador contiene texto bloqueado.',
      blockedSponsor: 'El nombre de un patrocinador contiene texto bloqueado.',
      preview: 'Vista previa de enfrentamientos del Top 8',
      alignCharacterEyes: 'Alinear los ojos de los personajes',
      portraitZoom: 'Zoom de retratos',
      invalidPortraitZoom: 'Elige un zoom de retratos entre 60 % y 125 %.',
      flipPlayerTwo: 'Voltear todos los retratos del Jugador 2'
    },

    // Shared game selection and character folders
    generators: {
      ready: 'Lista para exportar',
      needsDetails: 'Faltan detalles',
      previewFailed: 'No se pudo actualizar la vista previa.',
      game: 'Juego',
      characterFileGuides: 'Reemplaza los archivos vacíos con tus imágenes y conserva los nombres de los personajes.',
      preparingCharacters: 'Preparando las carpetas de personajes…',
      noCharacterRoster:
        'No hay una lista de personajes disponible para este juego. Puedes agregar tus propias imágenes.',
      selectGame: 'Selecciona un juego',
      selectEvent: 'Selecciona un evento primero',
      loadingGames: 'Cargando juegos…',
      noGames: 'No se encontraron juegos',
      gamesFailed: 'No se pudo cargar la lista de juegos de start.gg. Vuelve a abrirla para intentarlo de nuevo.',
      cachedGames: 'Usando la lista de juegos guardada.',
      unnamedGame: 'Juego {{id}}'
    },

    // Graphic backgrounds
    graphicBackground: {
      title: 'Fondo personalizado',
      choose: 'Elegir imagen',
      remove: 'Quitar fondo',
      none: 'Sin fondo personalizado',
      hint: 'PNG, JPEG o WebP. Hasta 15 MB, 8192×8192 y 40 megapíxeles.',
      failed: 'JABS no pudo usar esta imagen de fondo.'
    },

    // Artwork positioning
    artworkFraming: {
      mirroringHelp: 'Desactiva el reflejo para ajustar cada lado por separado.',
      share: 'Compartir encuadre con…',
      selectAll: 'Seleccionar todas las imágenes',
      shareHelp: 'Elige variantes con la misma pose que {{image}} para compartir posición y tamaño.',
      useSharedForAdjusted: 'Usar el encuadre del grupo en imágenes que ya ajustaste',
      groups: 'Grupos de ilustraciones',
      groupNumber: 'Grupo #{{number}}',
      searchGroups: 'Buscar grupos',
      noGroupsFound: 'No hay grupos que coincidan',
      newGroup: 'Nuevo grupo',
      inGroup: 'En el grupo #{{number}}',
      moveFromGroup: 'Mover desde el grupo #{{number}}',
      groupLimit: 'Puedes incluir hasta {{count}} imágenes más en un grupo.',
      shareFailed: 'No se pudo actualizar el grupo. Vuelve a abrir esta ventana e inténtalo de nuevo.',
      saveGroup: 'Guardar grupo',
      deleteGroup: 'Eliminar grupo',
      deleteConfirm: '¿Eliminar el grupo #{{number}}? Sus imágenes volverán a usar su propio encuadre.',
      title: 'Encuadre de imágenes'
    },
    mediaControls: {
      click: 'Clic',
      combinedEditingHelp: 'Seleccionar imagen de atrás',
      pointer: 'Arrastra una imagen o usa:',
      move: 'mover',
      moveFarther: 'mover más',
      resize: 'cambiar tamaño',
      flip: 'voltear'
    },

    // Top 8 graphic generator
    topEight: {
      description: 'Crea un gráfico de Top 8 con los resultados de un evento o completa las posiciones manualmente.',
      ready: 'Vista previa lista',
      draft: 'Faltan detalles',
      game: 'Catálogo de arte del juego',
      style: 'Estilo de composición',
      styles: { mosaic: 'Mosaico', neon: 'Neón', vertical: 'Vertical' },
      mediaMode: 'Arte del Top 8',
      mediaModes: {
        character: 'Arte de personajes',
        photo: 'Fotos de jugadores',
        combined: 'Personaje + foto'
      },
      adjustLayer: 'Ajustar arte del participante',
      resetPlacement: 'Restablecer posición',
      resetSavedFraming: 'Restablecer encuadre guardado',
      tournament: 'Nombre del torneo (opcional)',
      headline: 'Titular (opcional)',
      headlineColor: 'Color del titular',
      showBorders: 'Mostrar bordes',
      bannerBackground: 'Fondo del encabezado',
      bannerBackgroundHint: 'Para un banner de ancho completo, usa una imagen de 1920 × 160 px.',
      tournamentLogo: 'Logo del torneo',
      noLogo: 'Sin logo del torneo',
      nowDownloading: 'Descargando ahora…',
      eventUrl: 'URL de evento completado de start.gg',
      loadEventUrl: 'Cargar Top 8 del evento',
      loadFromStartgg: 'Cargar desde start.gg',
      customEventUrl: 'Enlace personalizado de start.gg',
      customEventUrlHint: 'Usa el enlace de una serie en el gráfico. Deja el campo vacío para mostrar el enlace del evento importado.',
      framingLoadFailed: 'No se pudo cargar el encuadre guardado de los personajes.',
      framingSaveFailed: 'No se pudo guardar el encuadre de este personaje para futuros gráficos.',
      participantCount: 'Número de participantes',
      participants_one: '{{count}} participante',
      participants_other: '{{count}} participantes',
      standingsLoaded: 'Se cargaron los resultados finales de {{event}}. Puedes editar los datos de cada jugador.',
      standingsNotFinal: 'start.gg todavía no ha publicado todos los resultados finales de este evento.',
      standingsNotConventional:
        'Estas posiciones no encajan en el formato del Top 8. Puedes ingresar los resultados a mano.',
      standingsFailed: 'JABS no pudo cargar las posiciones finalizadas de este evento.',
      downloadPng: 'Descargar PNG 1920×1080',
      downloadFailed: 'JABS no pudo generar el PNG del Top 8.',
      assetsMatched: 'Imágenes de personajes encontradas: {{count}}',
      assetFolder: 'Arte de personajes:',
      preview: 'Vista previa en vivo',
      previewQuality: 'El PNG usa tus ilustraciones originales a 1920×1080.',
      placements: 'Posiciones del Top 8',
      placement: 'Posición {{count}}',
      playerTag: 'Tag del jugador',
      character: 'Personaje',
      characters: 'Personajes',
      sponsor: 'Equipo/Patrocinador',
      xHandle: 'Usuario de X',
      country: 'País',
      displayFlag: 'Bandera mostrada',
      validation: {
        entrantCount: 'Ingresa de uno a ocho jugadores.',
        placements:
          'Las posiciones deben usar el orden convencional de doble eliminación: 1.º, 2.º, 3.º, 4.º, dos 5.º y dos 7.º.',
        playerTag: 'Ingresa un nombre para cada jugador.',
        customEventUrl: 'Ingresa un enlace de start.gg o borra el contenido del campo.'
      }
    },

    // YouTube thumbnail generator
    thumbnail: {
      description: 'Crea una miniatura de YouTube con la partida en transmisión o ingresa los jugadores manualmente.',
      game: 'Catálogo de arte del juego',
      style: 'Estilo de composición',
      styles: {
        versus: 'Versus',
        spotlight: 'Protagonista'
      },
      mediaMode: 'Arte de jugadores',
      mediaModes: {
        character: 'Arte de personajes',
        photo: 'Fotos de jugadores',
        combined: 'Personaje + foto'
      },
      assetFolder: 'Arte de personajes:',
      tournament: 'Nombre del torneo (opcional)',
      headline: 'Fase · Ronda (opcional)',
      headlineColor: 'Color de fase y ronda',
      logo: 'Logo del torneo',
      noLogo: 'Sin logo del torneo',
      useStreamMatch: 'Usar partida en transmisión',
      autoStreamMatch:
        'Al enviar una partida de torneo a transmisión, se completan sus jugadores y datos. Usa el botón para copiar una exhibición o actualizar la partida actual.',
      preview: 'Vista previa en vivo',
      downloadPng: 'Descargar PNG 1280×720',
      downloadFailed: 'JABS no pudo generar el PNG de la miniatura.',
      player: 'Jugador {{count}}',
      adjustLayer: 'Ajustar capa visual',
      adjustCharacter: '{{player}} · Personaje',
      adjustPhoto: '{{player}} · Foto del jugador',
      mediaScale: 'Tamaño del recurso',
      framingLoadFailed: 'No se pudo cargar el encuadre guardado para esta miniatura.',
      framingSaveFailed: 'No se pudo guardar este ajuste para futuras miniaturas.',
      showTournamentLogo: 'Mostrar logo del torneo',
      showVersusMark: 'Mostrar gráfico de VS',
      showSponsorLogo: 'Mostrar logo del patrocinador'
    },

    // Moderation controls
    moderation: {
      title: 'Excepciones de moderación',
      description: 'Permite nombres o valores completos que se bloquearon por error.',
      path: 'Archivo:',
      open: 'Editar lista permitida',
      openHint: 'Edita las excepciones de moderación en JABS.',
      reload: 'Recargar lista',
      reloadHint: 'Vuelve a leer los cambios hechos fuera de JABS.',
      editorTitle: 'Editar lista de moderación',
      editorLabel: 'Excepciones de moderación',
      editorDescription:
        'Agrega un nombre o valor completo por línea. Los términos protegidos no se pueden permitir. Las líneas que comienzan con # son comentarios.',
      cancel: 'Cancelar',
      save: 'Guardar',
      saved_one: 'Lista de moderación guardada con {{count}} excepción.',
      saved_other: 'Lista de moderación guardada con {{count}} excepciones.',
      reloaded_one: 'Lista de moderación recargada con {{count}} excepción.',
      reloaded_other: 'Lista de moderación recargada con {{count}} excepciones.',
      openFailed: 'JABS no pudo abrir la lista de moderación.',
      saveFailed: 'JABS no pudo guardar la lista de moderación.',
      reloadFailed: 'JABS no pudo recargar la lista de moderación.',
      fileTooLarge: 'La lista de moderación debe tener 256 KiB o menos.',
      tooManyEntries: 'La lista de moderación admite como máximo 4,096 entradas.',
      lineTooLong: 'La línea {{line}} de la lista de moderación supera los 256 caracteres.',
      protectedEntry: 'La línea {{line}} contiene un término protegido y no se puede permitir.'
    },

    // Notification labels
    notices: {
      connection: 'Conexión',
      dismiss: 'Descartar notificación',
      actionFailed: 'La acción falló',
      checkThis: 'Revisa esto',
      done: 'Listo',
      notice: 'Aviso'
    },

    // Action confirmations and results
    messages: {
      exportCompleted: 'Exportación completada: {{filename}}',
      openLinkFailed: 'No se pudo abrir este enlace en tu navegador.',
      // Bracket search
      loadSearch: 'No se pudieron cargar todas las páginas del bracket para buscar.',

      // Token storage
      enterToken: 'Ingresa primero un token de start.gg.',
      sessionTokenSaved:
        'JABS conservará el token hasta que cierres la aplicación. Carga un torneo para verificarlo con start.gg.',
      tokenSaved:
        'El token se guardó en el almacén de credenciales de tu sistema. Carga un torneo para verificarlo con start.gg.',
      saveTokenFailed: 'No se pudo guardar el token.',
      tokenRemoved: 'El token de start.gg se eliminó de este dispositivo.',
      removeTokenFailed: 'No se pudo eliminar el token.',

      // Tournament loading and cache
      tournamentUnloaded: 'Se cerró el torneo y se borró la partida de la transmisión.',
      exhibitionGameFailed: 'No se pudo cambiar el juego de la exhibición. Vuelve a seleccionarlo.',
      clearPlayersFailed: 'No se pudieron borrar los datos de los jugadores. Inténtalo de nuevo.',
      tournamentUnloadFailed: 'No se pudieron cerrar el torneo y borrar el estado activo de la transmisión.',
      clearCacheConfirm:
        '¿Borrar el historial de torneos recientes y reiniciar el selector de sets? El estado activo y los cambios guardados permanecerán intactos.',
      cacheCleared:
        'Se limpiaron el selector de sets y el historial de torneos recientes. Se conservaron el estado activo y los cambios guardados.',
      clearCacheFailed: 'No se pudo borrar el historial del bracket.',
      tournamentRequired: 'Ingresa primero el slug de un torneo o una URL de start.gg.',
      recentHistoryNotSaved: 'El torneo se cargó, pero JABS no pudo guardarlo en Torneos recientes.',
      noEvents: 'No se encontraron eventos. Revisa el slug o la URL y confirma que el torneo sea visible en start.gg.',
      loadEventsFailed: 'No se pudieron cargar los eventos.',

      // Bracket browsing
      loadedPhases: 'Se cargaron {{count}} fases.',
      phasesFailed: 'Fases: {{message}}',
      loadPhasesFailed: 'No se pudieron cargar las fases.',
      showingEventSets: 'Mostrando {{shown}} de {{total}} sets del evento.',
      showingPhaseSets: 'Mostrando {{shown}} de {{total}} sets de la fase.',
      setsFailed: 'Sets: {{message}}',
      loadSetsFailed: 'No se pudieron cargar los sets.',
      selectEvent: 'Selecciona primero un evento.',
      loadedPools: 'Se cargaron {{shown}} de {{total}} pools.',
      poolsFailed: 'Pools: {{message}}',
      loadPoolsFailed: 'No se pudieron cargar los grupos de fase.',
      selectPhase: 'Selecciona primero una fase.',
      positiveStation: 'Ingresa un número de estación positivo.',
      showingScopeSets: 'Mostrando {{shown}} de {{total}} sets de {{scope}}.',

      // Quick score reporting
      quickLoadFailed: 'No se pudo cargar este set para la actualización rápida.',
      quickSetRequired: 'Carga primero un set para la actualización rápida.',
      quickConfirm:
        '¿Reportar rápidamente a {{winner}} como ganador en start.gg?\n\n{{playerOne}} {{scoreOne}}–{{scoreTwo}} {{playerTwo}}\nID del set: {{setId}}\n\nEsto actualiza el bracket en vivo sin cambiar la partida en transmisión.',
      quickReceipt: '{{winner}} ganó {{winnerScore}}–{{loserScore}}. start.gg aceptó el set {{setId}}{{completion}}.',
      markedComplete: ' y lo marcó como completado',
      quickReportFailed: 'No se pudo reportar rápidamente este set a start.gg.',

      // Stream edits and result reporting
      setLoaded: 'Partida enviada a la transmisión.',
      setQueuedNext: 'Partida agregada como siguiente. La partida actual sigue en transmisión.',
      selectSetFailed: 'No se pudo seleccionar el set.',
      streamSaved: 'Se guardaron los cambios de la transmisión y se enviaron a OBS.',
      saveStreamFailed: 'No se pudo guardar el estado de transmisión.',
      reportSetRequired: 'Carga un set de start.gg antes de reportar un resultado.',
      reportConfirm:
        '¿Reportar a {{winner}} como ganador en start.gg?\n\n{{playerOne}} {{scoreOne}}–{{scoreTwo}} {{playerTwo}}\n{{history}}ID del set: {{setId}}\n\nEsto modifica el bracket en vivo y puede avanzar participantes.',
      reportHistoryExact: 'El historial registrado de {{count}} juegos también reportará el marcador del set.\n',
      reportHistoryWinnerOnly:
        'Solo se puede reportar al ganador porque este set se cargó con un marcador, pero sin un registro de las partidas jugadas.\n',
      reportExactSuccess: '{{winner}} y el marcador {{winnerScore}}–{{loserScore}} se reportaron en start.gg.',
      characterSelectionsReported: 'Selecciones de personaje incluidas: {{count}}.',
      reportWinnerSuccess:
        '{{winner}} se reportó como ganador en start.gg. El marcador no se envió porque se desconocía el orden de las partidas.',
      selectorRefreshFailed:
        'No se pudo actualizar la lista de sets. Elige Actualizar selector de sets para intentarlo de nuevo.',
      reportFailed: 'No se pudo reportar el set a start.gg.',

      // Refresh the streamed set
      reloadConfirm:
        '¿Actualizar jugadores, marcadores, ronda, estación e historial de Versus desde start.gg? Se conservarán el perfil de juego, el estilo y los extras de transmisión.',
      reloadSuccess: 'Se actualizaron el set actual y el historial de Versus desde start.gg.',
      reloadSetSuccess: 'Se actualizó el set actual.',
      reloadSetOnly:
        'Se actualizó el set actual. El historial entre jugadores requiere perfiles de start.gg vinculados.',
      reloadHistoryFailed: 'Se actualizó el set actual, pero no su historial de Versus.',
      reloadFailed: 'No se pudo actualizar este set desde start.gg.',

      // Live controls
      scoreFailed: 'No se pudo actualizar el marcador.',
      scoresReset: 'Se reiniciaron los marcadores.',
      playersSwapped: 'Se intercambiaron los lados de los jugadores.',
      commentatorsSwapped: 'Se intercambiaron los lados de los comentaristas.',
      stateFailed: 'No se pudo actualizar el estado de transmisión.',

      // OBS URLs
      obsCopied: 'Se copió la URL del overlay de OBS.',
      copyFailed: 'No se pudo copiar la URL local.'
    }
  },
  // Application and start.gg errors
  errors: {
    nativeFailure: 'No se pudo completar la acción. Revisa los datos e inténtalo de nuevo.',
    invalidLocalResponse: 'El servicio local devolvió datos no válidos para {{source}}.',
    localReadTimeout: 'JABS tardó demasiado en responder. Inténtalo de nuevo.',
    localWriteTimeout: 'JABS tardó demasiado en confirmar el cambio. Es posible que se haya guardado. Revisa el estado actual antes de intentarlo de nuevo.',
    realtimeInitialConnection: 'No se pudieron cargar los datos en vivo. Reconectando…',
    realtimeConnection: 'Se interrumpió la conexión en vivo. Se muestran los últimos datos recibidos mientras se reconecta…',

    generic: 'Algo salió mal.',
    localSettings: 'No se pudo cargar la configuración local de la aplicación.',
    updateScore: 'No se pudo actualizar el marcador.',
    updateState: 'No se pudo actualizar el estado de transmisión.',
    copyUrl: 'No se pudo copiar la URL local.',
    invalidPort: 'JABS recibió un puerto no válido para la API local.',
    desktopTokenOnly: 'La administración del token solo está disponible dentro de la aplicación de escritorio JABS.',
    localService:
      'El servicio local de JABS dejó de responder en {{url}}. Reinicia la aplicación de escritorio e inténtalo de nuevo. Encontrarás el registro de diagnóstico, jabs-main.log, en la carpeta de datos de la aplicación.',
    localServiceAfterRetry:
      'El servicio local de JABS dejó de responder en {{url}} después de un reintento. Reinicia la aplicación de escritorio e inténtalo de nuevo. Encontrarás el registro de diagnóstico, jabs-main.log, en la carpeta de datos de la aplicación.',
    http: 'La solicitud falló con HTTP {{status}}',
    // start.gg error messages
    startgg: {
      playerReference: 'Escribe una URL de perfil de start.gg, un código de perfil o un ID numérico de jugador.',
      playerNotFound: 'No se encontró un perfil de jugador. Revisa el enlace o el ID.',
      publicUnavailable:
        'No se pudieron cargar estos datos mediante el acceso público de start.gg. Intenta de nuevo o agrega un token en Acceso a la API. Los controles locales de tus overlays siguen funcionando.',
      tokenMissing:
        'Agrega un token de start.gg para reportar resultados. Los controles locales de tus overlays no lo necesitan.',
      authentication: 'start.gg rechazó el token. Comprueba que siga vigente y vuelve a guardarlo.',
      permission: 'Este token de start.gg no tiene permiso para la acción solicitada en el torneo.',
      rateLimit:
        'Se alcanzó el límite de solicitudes de start.gg. Espera aproximadamente un minuto e inténtalo de nuevo.',
      queryComplexity:
        'start.gg rechazó esta solicitud por ser demasiado compleja. Reduce la vista del bracket e inténtalo de nuevo.',
      timeout: 'start.gg tardó demasiado en responder. Inténtalo de nuevo.',
      network: 'JABS no pudo comunicarse con start.gg. Revisa la conexión a internet e inténtalo de nuevo.',
      upstream:
        'La API de start.gg devolvió un error temporal del servidor. El sitio web puede seguir en línea; intenta cargar de nuevo en breve.',
      invalidResponse: 'JABS no pudo leer los datos recibidos de start.gg.',
      graphql: 'start.gg rechazó la solicitud del bracket. Revisa los datos del torneo seleccionado y los permisos.',
      conflict: 'Este set cambió después de abrirlo. Vuelve a abrirlo y revisa el resultado más reciente.',
      reportInProgress:
        'Ya se está enviando un resultado a start.gg. Espera a que termine antes de intentarlo de nuevo.',
      reportLiveSetChanged:
        'La partida en vivo cambió después de abrir este reporte. Revisa los jugadores y el marcador, y confirma de nuevo.',
      reportBaselineMissing:
        'Vuelve a cargar este set desde start.gg para que JABS pueda comprobar si cambió el resultado.',
      reportFormatChanged:
        'El formato de la partida cambió en start.gg. Vuelve a cargar el set, revisa el marcador y confirma de nuevo.',
      reportStale: 'Vuelve a cargar este set desde start.gg y revisa si ya se reportó un resultado.',
      reportUseLiveControls: 'Este set está en vivo. Repórtalo desde los controles del marcador en vivo.',
      reportOutcomeUncertain:
        'Es posible que start.gg haya aceptado el resultado. Vuelve a cargar el set y revisa el resultado antes de reportar de nuevo.',
      reportSaveConflict:
        'start.gg aceptó el resultado. Vuelve a cargar el set para que el resultado reportado aparezca en JABS.'
    }
  }
} satisfies LocaleCatalog;
