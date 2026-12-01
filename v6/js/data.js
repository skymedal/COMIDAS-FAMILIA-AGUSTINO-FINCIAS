/* Comidas Familia v6 · datos base: días, reglas y platos de partida */
const DAYS=["Lunes","Martes","Miércoles","Jueves","Viernes"],MONTHS=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const BASE_RESTRICTIONS=[];
const BASE_RULES=["Solo lunes a viernes.","Viernes: pizza.","Miércoles: cena fácil, rápida o socorrida, no un plato fijo.","Comida y cena del mismo día: no repetir pasta, arroz o legumbre ni la misma proteína.","Pescado en la cena al menos 2 días por semana (no los días que el cole da pescado).","Pasta máximo 2 veces por semana.","Huevos 1–2 veces por semana.","Si en el cole hubo pasta, arroz, patata o legumbre, la cena lleva verdura.","Si en el cole hubo verdura, la cena lleva pasta, arroz, patata o legumbre.","Proteína de la cena según el 2º plato del cole: pescado → carne; carne → pescado o huevo; huevo → carne o pescado.","Fruta o lácteo de postre, como en el cole.","Priorizar cenas sencillas de menos de 30 minutos."];
const adultLunchPool=[
{name:"Pollo a la plancha con tomate y aguacate",group:"carne",items:["pollo","tomate","aguacate"]},
{name:"Arroz con pollo y verduras",group:"arroz",items:["arroz","pollo","verduras"]},
{name:"Lentejas con verduras y arroz",group:"legumbre",items:["lentejas","arroz","verduras"]},
{name:"Salmón con patata y brócoli",group:"pescado",items:["salmón","patatas","brócoli"]},
{name:"Pasta con tomate y atún",group:"pasta",items:["pasta","tomate frito","atún"]},
{name:"Tortilla de patata con ensalada",group:"huevo",items:["huevos","patatas","ensalada"]},
{name:"Garbanzos con espinacas y bacalao",group:"legumbre",items:["garbanzos","espinacas","bacalao"]},
{name:"Merluza a la plancha con patatas panadera",group:"pescado",items:["merluza","patatas"]},
{name:"Solomillo de cerdo con pimientos y patatas",group:"carne",items:["solomillo de cerdo","pimientos","patatas"]},
{name:"Paella de marisco y pollo",group:"arroz",items:["arroz","marisco","pollo"]},
{name:"Espaguetis a la boloñesa",group:"pasta",items:["espaguetis","carne picada","tomate frito"]},
{name:"Ensalada de pasta con atún y maíz",group:"pasta",items:["pasta","atún","maíz"]},
{name:"Judías verdes con jamón y patata",group:"verdura",items:["judías verdes","jamón","patatas"]},
{name:"Alubias con chorizo",group:"legumbre",items:["alubias","chorizo"]},
{name:"Filetes de ternera con champiñones",group:"carne",items:["ternera","champiñones"]},
{name:"Arroz con verduras y gambas",group:"arroz",items:["arroz","verduras","gambas"]},
{name:"Revuelto de setas y gambas con arroz",group:"huevo",items:["huevos","setas","gambas","arroz"]},
{name:"Guiso de pavo con zanahoria y patata",group:"carne",items:["pavo","zanahoria","patatas"]},
{name:"Pescado a la plancha con ensalada de tomate",group:"pescado",items:["pescado blanco","tomate","ensalada"]},
{name:"Crema de calabaza con picatostes y huevo duro",group:"verdura",items:["calabaza","pan","huevos"]}
];
const dinnerPool=[
{name:"Tortilla francesa con tomate",group:"huevo",items:["huevos","tomate"],easy:true},
{name:"Merluza o pescado blanco + calabacín",group:"pescado",items:["pescado blanco","calabacín"]},
{name:"Brócoli + rabas en airfryer",group:"pescado",items:["brócoli","rabas"],easy:true},
{name:"Gulas con huevo + ensalada rápida",group:"huevo",items:["gulas","huevos","ensalada"],easy:true},
{name:"Alitas de pollo con verduras al horno",group:"carne",items:["alitas de pollo","verduras"],easy:true},
{name:"Sándwich mixto de pavo y queso",group:"rapida",items:["pan de molde","pavo","queso"],easy:true},
{name:"Crema de verduras + queso",group:"verdura",items:["verduras para crema","queso"],easy:true},
{name:"Nuggets en airfryer con ensalada",group:"carne",items:["nuggets","ensalada"],easy:true},
{name:"Pizza del viernes",group:"pizza",items:["pizza"]},
{name:"Revuelto de champiñones y jamón",group:"huevo",items:["huevos","champiñones","jamón"],easy:true},
{name:"Salmón al horno con espárragos",group:"pescado",items:["salmón","espárragos"]},
{name:"Ensalada de pollo, aguacate y maíz",group:"carne",items:["pollo","aguacate","maíz"],easy:true},
{name:"Croquetas caseras con ensalada",group:"rapida",items:["croquetas","ensalada"],easy:true},
{name:"Wok de verduras con pollo",group:"verdura",items:["verduras salteadas","pollo"],easy:true},
{name:"Tortitas de calabacín rebozadas",group:"verdura",items:["calabacín","huevo","pan rallado"],easy:true},
{name:"Hamburguesa casera con ensalada",group:"carne",items:["carne picada","pan de hamburguesa","ensalada"]},
{name:"Sopa de picadillo con huevo duro",group:"huevo",items:["caldo","fideos","huevos"],easy:true},
{name:"Sardinas o boquerones a la plancha con ensalada",group:"pescado",items:["sardinas","ensalada"],easy:true},
{name:"Pasta con verduras salteadas",group:"pasta",items:["pasta","verduras salteadas"],easy:true},
{name:"Quesadillas de pollo y queso",group:"carne",items:["tortitas de trigo","pollo","queso"],easy:true},
{name:"Arroz tres delicias",group:"arroz",items:["arroz","huevos","jamón york","guisantes"],easy:true},
{name:"Tortilla de patatas con ensalada",group:"huevo",items:["patatas","huevos","ensalada"],easy:true},
{name:"Macarrones con atún y tomate",group:"pasta",items:["macarrones","atún","tomate frito"],easy:true},
{name:"Pasta con pollo y champiñones",group:"pasta",items:["pasta","pollo","champiñones"],easy:true},
{name:"Salmón con patata asada",group:"pescado",items:["salmón","patatas"]},
{name:"Pollo al horno con patatas",group:"carne",items:["pollo","patatas"]},
{name:"Ensalada de garbanzos con atún y huevo",group:"legumbre",items:["garbanzos cocidos","atún","huevos","tomate"],easy:true},
{name:"Lentejas con verduras",group:"legumbre",items:["lentejas cocidas","verduras"],easy:true}
];
const WHEN_LABEL={lunch:"Comida",dinner:"Cena",both:"Comida y cena"};
