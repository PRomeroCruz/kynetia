import { MORE_PLATES, MORE_RECIPES } from './foods-more.js';
/* =========================================================
   Comida: alimentos, platos de casa, cenas y comidas guardadas
   Valores por 100 g (o 100 ml): kcal, proteína, hidratos, grasa
   ========================================================= */

export const MEALS = ['Desayuno','Media mañana','Comida','Merienda','Cena','Otros'];

/* [nombre, kcal, proteína, hidratos, grasa, ración habitual en g] */
const FOOD_ROWS = [['Cola Cao (polvo)',378,6,80,3.4,18],['Cacao puro en polvo',228,19.6,58,13.7,10],['Nesquik (polvo)',375,4,83,3,18],['Leche desnatada (ml)',35,3.4,5,0.1,250],['Kéfir (ml)',60,3.4,4.5,3.3,200],['Batido de chocolate (ml)',75,3.2,11,2,200],['Galletas María',440,7,72,13,30],['Pan de molde',265,8,49,3.5,60],['Tostadas de pan',400,12,75,5,30],['Copos de maíz',378,7,84,0.9,40],['Mermelada',250,0.4,62,0.1,15],['Azúcar',400,0,100,0,10],['Mantequilla',717,0.9,0.1,81,10],['Kiwi',61,1.1,15,0.5,75],['Pera',57,0.4,15,0.1,170],['Uvas',69,0.7,18,0.2,100],['Arándanos',57,0.7,14,0.3,100],['Atún en aceite (lata)',198,26,0,10,56],['Pollo asado con piel',239,27,0,14,150],['Bacon',541,37,1.4,42,30],['Chorizo',455,24,2,38,30],['Queso en lonchas',330,23,1,26,20],['Requesón',98,11,3.4,4.3,100],['Tofu',144,15,3,9,100],['Cuscús (cocido)',112,3.8,23,0.2,150],['Quinoa (cocida)',120,4.4,21,1.9,150],['Barrita de proteína',380,30,35,13,60],['Patatas fritas de bolsa',536,7,53,35,40],['Refresco de cola (ml)',42,0,10.6,0,330],['Cerveza (ml)',43,0.5,3.6,0,330],['Crema de avena',372,13,60,7.5,100],['Tortilla de trigo (wrap)',300,8.5,50,7,60],['Champiñones',22,3,3,0.3,100],['Avena',379,13,60,7,60],['Leche semidesnatada (ml)',46,3.3,4.8,1.6,250],['Leche entera (ml)',64,3.2,4.7,3.6,250],['Bebida de avena (ml)',45,1,7,1.5,250],['Huevo',143,12.6,0.7,9.5,60],['Claras de huevo',52,11,0.7,0.2,150],['Plátano',89,1.1,23,0.3,120],['Manzana',52,0.3,14,0.2,180],['Naranja',47,0.9,12,0.1,180],['Fresas',32,0.7,7.7,0.3,150],['Arroz (crudo)',360,7,79,0.6,100],['Arroz (cocido)',130,2.7,28,0.3,250],['Pasta (cruda)',358,12.5,72,1.5,100],['Pasta (cocida)',157,5.8,31,0.9,250],['Pan',265,9,49,3.2,80],['Pan integral',247,13,41,3.4,80],['Patata',77,2,17,0.1,300],['Boniato',86,1.6,20,0.1,250],['Cereales de desayuno',380,7,84,1.5,40],['Pechuga de pollo',110,23,0,1.5,200],['Muslo de pollo',177,18,0,11,200],['Pavo en lonchas',104,19,2,2,80],['Ternera magra',137,21,0,5.5,180],['Carne picada mixta',250,17,0,20,150],['Lomo de cerdo',143,21,0,6,180],['Hamburguesa de ternera',230,17,1,17,120],['Salmón',208,20,0,13,180],['Merluza',86,17,0,2,200],['Atún al natural (lata)',116,26,0,1,80],['Gambas',85,18,0,1,150],['Yogur natural',61,3.5,4.7,3.3,125],['Yogur proteico',55,10,4,0.2,200],['Yogur griego',122,4,4,10,125],['Queso fresco batido 0%',46,8,3.5,0.2,250],['Queso fresco',174,12,3,13,80],['Queso curado',400,26,0,33,30],['Jamón serrano',241,31,0,13,50],['Garbanzos (cocidos)',164,8.9,27,2.6,200],['Lentejas (cocidas)',116,9,20,0.4,200],['Aceite de oliva',884,0,0,100,10],['Crema de cacahuete',588,25,20,50,20],['Nueces',654,15,14,65,30],['Almendras',579,21,22,50,30],['Aguacate',160,2,9,15,100],['Proteína whey',380,78,8,5,30],['Tortitas de arroz',387,8,81,3,20],['Miel',304,0.3,82,0,15],['Chocolate negro 70%',598,7.8,46,43,20],['Verdura variada',30,2,5,0.3,200],['Ensalada',20,1.3,3,0.2,150],['Tomate',18,0.9,3.9,0.2,150],['Pizza',266,11,33,10,300],['Bocadillo de jamón',260,14,35,7,200],['Zumo de naranja (ml)',45,0.7,10,0.2,250],['Bebida isotónica (ml)',24,0,6,0,500]];

import { EXTRA_ROWS } from './foods-extra.js';
import { WORLD_ROWS } from './foods-world.js';

const seen = new Set();
export const FOODS = [...FOOD_ROWS, ...EXTRA_ROWS, ...WORLD_ROWS]
  .filter(([n]) => (seen.has(n.toLowerCase()) ? false : seen.add(n.toLowerCase())))
  .map(([n, k, p, c, f, g]) => ({ n, k, p, c, f, g }));

/* Platos caseros típicos, para un plato normal: [nombre, kcal, proteína, hidratos, grasa] */
export const PLATES = [['Lentejas o garbanzos con carne o chorizo',600,30,70,20],['Arroz o paella con pollo o marisco',650,30,90,18],['Macarrones o espaguetis con carne',750,35,95,24],['Pollo asado con patatas',750,50,50,38],['Filete con patatas fritas',800,45,60,42],['Pescado a la plancha con ensalada',400,40,10,22],['Pescado rebozado con patatas',750,35,60,40],['Albóndigas en salsa con arroz o patatas',750,35,65,38],['Cocido o puchero',750,45,60,35],['Tortilla de patatas (un cuarto) con pan',650,20,60,36],['Croquetas (6) con ensalada',550,15,50,32],['Ensaladilla rusa',450,15,30,30],['Sopa o caldo con fideos',250,12,30,8],['Judías verdes con patata y huevo',380,16,35,18],['Pisto con huevo frito',420,16,25,28],['Pizza casera (2 porciones)',600,25,70,24]];

/* Tamaño del plato: [nombre, multiplicador] */
export const SIZES = [['Pequeño',.7],['Normal',1],['Grande',1.35],['Muy grande',1.7]];

/* Cenas equilibradas: ingredientes de FOODS con sus gramos */
export const RECIPES = [
{n:'Salmón con boniato y verduras',t:25,ing:[['Salmón',180],['Boniato',250],['Verdura variada',200],['Aceite de oliva',5]],st:['Boniato en dados al horno o al microondas 8 minutos.','Salmón a la plancha 3-4 minutos por lado.','Saltea la verdura con el aceite y sirve todo junto.']},
{n:'Pollo al curry con arroz',t:25,ing:[['Pechuga de pollo',200],['Arroz (crudo)',80],['Yogur natural',60],['Verdura variada',150],['Aceite de oliva',10]],st:['Cuece el arroz.','Dora el pollo en tacos con el aceite, añade la verdura y una cucharadita de curry.','Apaga el fuego, mezcla el yogur y sirve con el arroz.']},
{n:'Tortilla de 3 huevos con pavo y tostada',t:10,ing:[['Huevo',180],['Pavo en lonchas',80],['Pan integral',80],['Tomate',150],['Aceite de oliva',5]],st:['Bate los huevos con el pavo picado.','Cuaja la tortilla con el aceite.','Acompaña con pan tostado y tomate en rodajas.']},
{n:'Wraps de ternera y aguacate',t:15,ing:[['Ternera magra',160],['Tortilla de trigo (wrap)',120],['Aguacate',50],['Ensalada',100],['Queso fresco',40]],st:['Ternera en tiras a la plancha con sal y pimentón.','Calienta las tortillas en la sartén.','Rellena con ternera, aguacate, ensalada y queso.']},
{n:'Pasta con atún y tomate',t:15,ing:[['Pasta (cruda)',100],['Atún al natural (lata)',120],['Tomate',200],['Aceite de oliva',10],['Queso curado',15]],st:['Cuece la pasta.','Sofríe el tomate troceado con el aceite y añade el atún.','Mezcla con la pasta y ralla el queso por encima.']},
{n:'Merluza al horno con patatas',t:30,ing:[['Merluza',250],['Patata',300],['Verdura variada',150],['Aceite de oliva',10]],st:['Patata en rodajas finas al horno 15 minutos a 200 °C.','Pon la merluza y la verdura encima con el aceite y hornea 10-12 minutos más.','Sazona con ajo y perejil.']},
{n:'Bowl de arroz, pollo y aguacate',t:20,ing:[['Arroz (crudo)',80],['Pechuga de pollo',180],['Aguacate',70],['Verdura variada',100]],st:['Cuece el arroz.','Pollo a la plancha en tiras.','Monta el bowl con arroz, pollo, aguacate y verdura.']},
{n:'Hamburguesa casera con patatas al horno',t:30,ing:[['Hamburguesa de ternera',150],['Pan',80],['Ensalada',100],['Queso curado',20],['Patata',200]],st:['Patatas en gajos al horno 25 minutos.','Hamburguesa a la plancha 3-4 minutos por lado.','Monta con pan, queso y ensalada.']},
{n:'Revuelto de gambas y champiñones con pan',t:12,ing:[['Huevo',120],['Claras de huevo',150],['Gambas',120],['Champiñones',150],['Pan',80],['Aceite de oliva',5]],st:['Saltea champiñones y gambas con el aceite.','Añade huevos y claras batidos y remueve hasta cuajar.','Acompaña con pan.']},
{n:'Lomo con boniato y salsa de yogur',t:25,ing:[['Lomo de cerdo',180],['Boniato',250],['Yogur natural',125],['Ensalada',100]],st:['Boniato al horno o microondas.','Lomo a la plancha.','Salsa: yogur con ajo, limón y sal.']},
{n:'Lentejas rápidas con pollo',t:15,ing:[['Lentejas (cocidas)',250],['Pechuga de pollo',120],['Verdura variada',150],['Aceite de oliva',10]],st:['Sofríe la verdura con el aceite.','Añade el pollo en tacos y dóralo.','Incorpora las lentejas de bote escurridas y calienta 5 minutos.']},
{n:'Ensalada completa de pasta',t:15,ing:[['Pasta (cruda)',80],['Atún al natural (lata)',80],['Huevo',120],['Tomate',150],['Queso fresco',50],['Aceite de oliva',10]],st:['Cuece la pasta y los huevos (10 minutos).','Enfría la pasta.','Mezcla todo y aliña.']}];

/* Comidas guardadas por defecto: el batido de calorías */
export const DEFAULT_TEMPLATES = [{id:'batido',n:'Batido de calorías',items:[['Leche entera (ml)',600],['Crema de avena',100],['Crema de cacahuete',10],['Plátano',120]]}];

/* Más platos y recetas (foods-more.js) */
PLATES.push(...MORE_PLATES.filter(([n]) => !PLATES.some((x) => x[0] === n)));
RECIPES.push(...MORE_RECIPES.filter((r) => !RECIPES.some((x) => x.n === r.n)));
