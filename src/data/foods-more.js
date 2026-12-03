/* =========================================================
   Más comidas predefinidas.
   MORE_PLATES: platos de un plato normal [nombre, kcal, proteína, hidratos, grasa]
   MORE_RECIPES: recetas con ingredientes de la base de alimentos (gramos o ml)
   ========================================================= */
export const MORE_PLATES = [
  // Cuchara y caseros
  ['Garbanzos con espinacas', 450, 20, 60, 14],
  ['Alubias con chorizo', 650, 30, 60, 30],
  ['Potaje de vigilia', 480, 24, 58, 16],
  ['Lentejas con verduras (sin carne)', 420, 22, 62, 9],
  ['Crema de verduras con picatostes', 280, 7, 34, 12],
  ['Salmorejo con huevo y jamón', 420, 16, 30, 26],
  ['Gazpacho con picatostes', 250, 5, 26, 14],
  ['Arroz a la cubana', 650, 18, 90, 24],
  ['Arroz negro con alioli', 620, 26, 82, 22],
  ['Fideuá', 640, 28, 84, 20],
  ['Espaguetis carbonara', 820, 30, 90, 36],
  ['Espaguetis boloñesa', 720, 34, 90, 22],
  ['Macarrones con tomate y atún', 620, 32, 88, 14],
  ['Lasaña de carne', 680, 34, 55, 34],
  ['Canelones gratinados', 620, 28, 52, 32],
  // Carnes y pescados
  ['Pechuga a la plancha con arroz y verduras', 560, 48, 65, 10],
  ['Pollo al ajillo con patatas', 720, 46, 48, 36],
  ['Muslos de pollo al horno con verduras', 620, 42, 30, 34],
  ['Lomo a la plancha con patatas asadas', 620, 44, 50, 24],
  ['Secreto ibérico con patatas', 850, 38, 50, 54],
  ['Solomillo con champiñones', 480, 46, 10, 26],
  ['Carne en salsa con patatas', 720, 42, 50, 36],
  ['Hamburguesa casera con pan y ensalada', 620, 36, 45, 30],
  ['Salmón al horno con verduras', 520, 38, 15, 32],
  ['Bacalao con tomate', 400, 40, 18, 18],
  ['Dorada a la espalda con patatas', 560, 42, 45, 22],
  ['Calamares en su tinta con arroz', 560, 30, 70, 16],
  ['Huevos rotos con jamón', 780, 30, 55, 48],
  ['Revuelto de setas y gambas', 380, 28, 8, 26],
  // Rápidas y para llevar
  ['Bowl de poke de pollo', 620, 40, 70, 18],
  ['Ensalada de pasta con atún', 520, 28, 62, 16],
  ['Ensalada de quinoa con pollo', 480, 36, 42, 16],
  ['Wrap de pollo y verduras', 520, 36, 48, 18],
  ['Bocadillo de tortilla', 620, 22, 70, 26],
  ['Bocadillo de pechuga y queso', 560, 40, 62, 14],
  ['Sándwich de atún y huevo', 460, 30, 40, 18],
  ['Tostas de aguacate y huevo', 420, 18, 36, 22],
  ['Burrito de ternera', 750, 40, 80, 28],
  ['Kebab en plato con patatas', 950, 45, 80, 48],
  ['Pizza de restaurante (media)', 850, 34, 100, 32],
  // Desayunos y meriendas
  ['Tostada con tomate y aceite', 260, 6, 34, 11],
  ['Tostadas con pavo y queso fresco', 330, 24, 36, 8],
  ['Tortitas de avena y plátano (3)', 420, 22, 60, 10],
  ['Porridge de avena con fruta', 380, 14, 62, 8],
  ['Yogur griego con granola y fruta', 380, 14, 48, 14],
  ['Bol de skyr con frutos rojos', 260, 22, 30, 4],
  ['Desayuno completo (huevos, bacon, tostadas)', 720, 32, 40, 46]
];

export const MORE_RECIPES = [
  { n: 'Arroz con pollo y verduras al wok', t: 20, ing: [['Arroz basmati (crudo)', 80], ['Pechuga de pollo', 180], ['Brócoli', 120], ['Zanahoria', 60], ['Salsa de soja (ml)', 15], ['Aceite de oliva', 10]], st: ['Cuece el arroz.', 'Saltea el pollo en tiras con el aceite a fuego fuerte.', 'Añade el brócoli y la zanahoria, un chorro de soja y mezcla con el arroz.'] },
  { n: 'Lentejas rápidas con verduras', t: 15, ing: [['Lentejas (cocidas)', 250], ['Zanahoria', 80], ['Pimiento rojo', 60], ['Cebolla', 50], ['Tomate frito', 60], ['Aceite de oliva', 10]], st: ['Sofríe la cebolla, el pimiento y la zanahoria picados.', 'Añade el tomate y las lentejas escurridas.', 'Cocina 5 minutos con un poco de agua y pimentón.'] },
  { n: 'Ensalada de garbanzos y atún', t: 10, ing: [['Garbanzos (cocidos)', 200], ['Atún al natural (lata)', 80], ['Tomate', 150], ['Pepino', 80], ['Cebolla', 30], ['Aceite de oliva', 10]], st: ['Lava y escurre los garbanzos.', 'Trocea el tomate, el pepino y la cebolla.', 'Mezcla todo con el atún y aliña con aceite, sal y vinagre.'] },
  { n: 'Pasta integral con pollo y pesto', t: 20, ing: [['Pasta integral (cruda)', 90], ['Pechuga de pollo', 160], ['Salsa pesto', 25], ['Tomate', 100], ['Queso rallado', 10]], st: ['Cuece la pasta.', 'Pollo a la plancha en dados.', 'Mezcla con el pesto, el tomate en trozos y el queso.'] },
  { n: 'Revuelto de huevos con espinacas y pavo', t: 10, ing: [['Huevo', 180], ['Espinacas', 100], ['Pechuga de pavo', 80], ['Pan integral', 60], ['Aceite de oliva', 5]], st: ['Saltea las espinacas con el aceite.', 'Añade el pavo en tiras y los huevos batidos.', 'Remueve hasta que cuajen y acompaña con el pan.'] },
  { n: 'Salmón con quinoa y aguacate', t: 20, ing: [['Salmón', 160], ['Quinoa (cocida)', 180], ['Aguacate', 60], ['Espinacas', 50], ['Limón', 30]], st: ['Calienta la quinoa.', 'Salmón a la plancha 3-4 minutos por lado.', 'Sirve con aguacate, espinacas y un chorro de limón.'] },
  { n: 'Tacos de pollo', t: 20, ing: [['Pechuga de pollo', 180], ['Tortilla de trigo (wrap)', 90], ['Pimiento rojo', 80], ['Cebolla', 50], ['Guacamole', 40], ['Aceite de oliva', 5]], st: ['Saltea el pollo con el pimiento y la cebolla en tiras.', 'Calienta las tortillas.', 'Rellena y añade el guacamole.'] },
  { n: 'Gnocchi con tomate y mozzarella', t: 15, ing: [['Gnocchi', 200], ['Tomate frito', 100], ['Mozzarella light', 60], ['Carne picada de pollo', 120]], st: ['Dora la carne picada.', 'Añade el tomate y los gnocchi cocidos.', 'Pon la mozzarella encima y gratina 5 minutos.'] },
  { n: 'Merluza en papillote con verduras', t: 25, ing: [['Merluza', 220], ['Calabacín', 120], ['Zanahoria', 60], ['Patata', 200], ['Aceite de oliva', 10]], st: ['Corta la verdura y la patata en láminas finas.', 'Ponlo todo en papel de horno con la merluza y el aceite, y ciérralo.', 'Hornea 20 minutos a 200 °C.'] },
  { n: 'Tortitas de avena proteicas', t: 10, ing: [['Harina de avena', 60], ['Claras de huevo', 150], ['Plátano', 100], ['Proteína whey', 20], ['Miel', 10]], st: ['Tritura todo menos la miel.', 'Haz las tortitas en una sartén antiadherente.', 'Sírvelas con la miel por encima.'] },
  { n: 'Poke bowl casero de salmón', t: 20, ing: [['Arroz (crudo)', 80], ['Salmón', 140], ['Edamame', 60], ['Aguacate', 50], ['Pepino', 60], ['Salsa de soja (ml)', 15]], st: ['Cuece el arroz y déjalo templar.', 'Corta el salmón en dados (o hazlo a la plancha).', 'Monta el bol con todo y aliña con soja.'] },
  { n: 'Chili con carne', t: 30, ing: [['Carne picada de ternera', 150], ['Alubias rojas (cocidas)', 150], ['Tomate frito', 100], ['Cebolla', 60], ['Pimiento rojo', 60], ['Arroz (crudo)', 60]], st: ['Sofríe la cebolla y el pimiento y añade la carne.', 'Agrega el tomate, las alubias y una cucharadita de comino y pimentón.', 'Cocina 15 minutos y sirve con arroz.'] },
  { n: 'Ensalada César con pollo', t: 15, ing: [['Pechuga de pollo', 160], ['Lechuga', 150], ['Salsa César', 30], ['Queso rallado', 15], ['Picos de pan', 20]], st: ['Pollo a la plancha en tiras.', 'Mezcla la lechuga con la salsa.', 'Añade el pollo, el queso y los picos troceados.'] },
  { n: 'Batido post-entreno', t: 3, ing: [['Leche semidesnatada (ml)', 300], ['Proteína whey', 30], ['Plátano', 120], ['Avena', 40]], st: ['Pon todo en la batidora.', 'Tritura 30 segundos.', 'Tómalo después de entrenar.'] }
];
