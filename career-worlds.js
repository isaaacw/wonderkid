/* Optional fictional starting leagues. Elite clubs remain international. */
const WK_WORLDS = Object.freeze({
  br: {...WK_BRAZIL, country:'Brazil'},
  es: {
    country:'Spain', cup:'Copa de la Federación Ibérica',
    leagues:['Liga Comarcal','Liga Nacional · 3.ª División','Liga Nacional · 2.ª División','Liga Nacional · 1.ª División'],
    clubs:[
      ['Unión del Olivar','Atlético Valdemora','CD Puerto Albar','Deportivo Pinaralto','Real Torrebrava','Sporting del Castañar','UD Las Encinas','Racing Ribera Clara','CF Camino Alto','Estrella de Valdesur'],
      ['Real Sierra Cárdena','Atlético del Cierzo','Racing de Marpinar','CD Alba del Río','Unión Costa Serena','Deportivo Valdearena','Sporting Vega Alta','Estrella del Llano','CF Bahía Esmeralda','UD Peñaclara'],
      ['Real Fuentevela','Deportivo Mar de Olivos','Atlético de la Albufera','Unión Arco del Sol','CD Colina Real','Racing Puerto Leal','Sporting Monteseco','CF Valdepuente','UD Rocamar','Real Prado del Sur'],
      ['Real Costa Bermeja','Atlético Puerta del Mar','Deportivo Bahía del Cobre','Unión de Sierra Luna','Racing Castilloverde','Sporting Campo de Plata','CD Puerto del Azahar','Real Valleluz','CF Torres del Cierzo','UD Mirador del Este']
    ]
  },
  fr: {
    country:'France', cup:'Coupe de la Fédération',
    leagues:['Championnat régional','Championnat national · Division 3','Championnat national · Division 2','Championnat national · Division 1'],
    clubs:[
      ['US Clairval','AS Rochebrune','FC Port-des-Ormes','Stade des Aulnes','Olympique Valperché','SC Hautes-Landes','ES Bois-Marin','Union de Préval','AC Vallon-des-Pins','Entente Rives-Claires'],
      ['Stade de Belrive','FC Mont-des-Vents','AS Côte-d’Ambre','Union de Riveterre','Olympique Savigny-sur-Brume','SC Val-des-Chênes','US Forges-du-Lac','Racing du Haut-Pont','Entente Port-Brisant','AC Fontaine-d’Or'],
      ['Olympique Rivebourg','Stade des Trois-Caps','Racing de Montcèdre','AS Vallée-Bleue','US Pont-des-Vignes','FC Roche-de-Nacre','SC Bastide-Rouge','Union du Val-d’Argile','Entente des Hauts-Quais','AC Mont-Rivage'],
      ['Stade Grand-Littoral','Olympique de Belle-Crique','Racing des Rives d’Azur','FC Cité-des-Tours','Union Val-de-Lune','AS Métropole des Pins','SC Capitale du Sud','US Côte des Dunes','AC Plateau-Royal','Entente Port-des-Lys']
    ]
  },
  de: {
    country:'Germany', cup:'Bundespokal',
    leagues:['Bezirksliga','Nationalliga · 3. Liga','Nationalliga · 2. Liga','Nationalliga · 1. Liga'],
    clubs:[
      ['SV Tannhügel','FC Steinbachhöhe','TSV Kiesental','VfL Hainfurt','Sportfreunde Mühlenrain','TuS Lindenblick','SG Birkenhafen','Borussia Weidenau-West','Viktoria Rotenbrück','Eintracht Eichenfeld'],
      ['SV Felsenried','FC Wolfsufer','TSV Altenforst','VfL Moorbrück','Sportfreunde Lichtenhain','SG Schwarztal','Blau-Weiß Silberhafen','Viktoria Kranichstadt','TuS Nordheide','Eintracht Erlenburg'],
      ['SV Kronenwald','FC Rheintor','TSV Osthafen','VfL Bergheim-Mitte','Sportfreunde Falkenried','SG Südring','Borussia Dornbrück','Viktoria Mainwacht','Eintracht Abendtal','Rot-Weiß Sandhafen'],
      ['SV Adlerburg','FC Stadtwald','VfL Goldhafen','SC Bergkrone','Borussia Eichenbrück','Viktoria Silberstadt','Eintracht Nordtor','Blau-Weiß Havelring','Sportclub Rheinufer','SG Felsenstadt']
    ]
  }
});
const WK_WORLD_SUGGESTIONS=Object.freeze({'pt-BR':'br',es:'es',fr:'fr',de:'de'});

