// Spanish text for Learn: the lesson outline, lesson 1's stages, verdicts, real rounds and quiz, and lesson 9's quiz.
// Same order and same right answers as the English versions; lessons.test.ts checks they stay in step.
// Spain Spanish, tú form. Startup terms Spanish founders use in English (runway, pre-money, seed, cap table) stay as
// they are, glossed the first time.
import type { Built, QuizQ, Verdict } from "./lessons"

export const MODULES_ES: Record<number, { title: string; blurb: string }> = {
  1: { title: "¿Deberías levantar dinero, y cuánto?", blurb: "Tu fase, tu runway, tu ronda y lo que te cuesta" },
  2: { title: "¿Cuánto te dura el dinero cuando contratas?", blurb: "Mes a mes, con contrataciones y crecimiento" },
  3: { title: "¿Qué valoración puedes pedir?", blurb: "De dónde sale el precio: rondas con precio y SAFEs" },
  4: { title: "¿Quién tendrá qué tras varias rondas?", blurb: "Tu cap table, con el pool de opciones incluido" },
  5: { title: "¿Te hace ganar dinero cada cliente?", blurb: "CAC, LTV y periodo de recuperación" },
  6: { title: "¿Creces lo bastante rápido?", blurb: "Tasas de crecimiento, ARR y los benchmarks" },
  7: { title: "¿Qué vas a comprar con el dinero?", blurb: "Uso de fondos e hitos" },
  8: { title: "¿Y si sale mal?", blurb: "Escenario optimista, base y pesimista, y el recorte que te salva" },
  9: { title: "¿ENISA antes o después de la ronda?", blurb: "Dinero público en España: préstamos ENISA, ayudas Neotec y tu ronda" },
}

export const SUB_ES: Record<number, string> = {
  1: "Responde cuatro preguntas sobre tu empresa. Al final sabrás en qué fase estás, cuánto te dura el dinero, cuándo empezar a levantar, cuánto pedir y lo que te va a costar.",
  2: "Contratar es lo que más mueve tu runway. Mira mes a mes lo que cuesta cada contratación y si los ingresos alcanzan al gasto antes de que se acabe el dinero.",
  3: "No hay fórmula para valorar una empresa joven, pero sí un método: parte del mercado, calcula hacia atrás desde lo que venderás y entiende cómo cuentan los SAFEs.",
  4: "Cada ronda, y cada pool de opciones, se lleva un trozo. Monta tu cap table a lo largo de tres rondas y mira con cuánto te quedas al final.",
  5: "Lo que te cuesta ganar un cliente, lo que vale antes de irse y cuánto tarda en devolverte lo que gastaste.",
  6: "Convierte dos cifras de ingresos en una tasa de crecimiento, compárala con los benchmarks que usan los inversores y mira lo lejos que estás del siguiente hito.",
  7: "Reparte la ronda en lo que compra cada mes y comprueba que llegas a tu hito con tiempo para volver a levantar.",
  8: "Planifica el caso malo mientras todo va bien: tres escenarios y el recorte que harías para mantener doce meses de runway.",
  9: "En España hay dinero público para empresas jóvenes que no te cuesta acciones. Mira cuánto podrían añadir ENISA y Neotec a tu ronda, y por qué el capital tiene que ir primero.",
}

export const STAGE_ES: Record<Built, { label: string; stage: string; want: string; next: string }> = {
  idea: { label: "Solo una idea", stage: "Antes del pre-seed",
    want: "La mayoría de inversores esperan a una primera versión. En este punto el dinero suele salir de ti, de amigos y familia, de ayudas públicas o de una aceleradora.",
    next: "Construye una primera versión y ponla delante de usuarios reales." },
  prototype: { label: "Un prototipo o primera versión", stage: "Pre-seed",
    want: "Un equipo capaz de construirlo, un problema real y una primera versión que la gente pueda probar.",
    next: "Lanza y demuestra que la gente lo usa." },
  live: { label: "En marcha, sin ingresos todavía", stage: "Pre-seed, pasando a seed",
    want: "Uso: gente que vuelve sin que la empujes. Sin ingresos, es lo que van a juzgar.",
    next: "Consigue los primeros clientes que paguen." },
  paying: { label: "En marcha con clientes de pago", stage: "Seed",
    want: "Ingresos y señales de que crecen: clientes que se quedan y pagan más con el tiempo.",
    next: "Crecimiento que se repite: más dinero trae más clientes. Esa es la prueba de la Serie A." },
}

export const VERDICT_ES: Record<Verdict, { title: string; body: string }> = {
  profitable: { title: "Tus ingresos cubren el gasto", body: "No necesitas levantar dinero para sobrevivir. Hazlo solo si el dinero te haría crecer mucho más rápido." },
  early: { title: "Tienes tiempo", body: "Trabaja hacia tu próximo hito. Empieza a hablar con inversores cuando te queden unos 18 meses." },
  start: { title: "Empieza a levantar ya", body: "Esta es la ventana: abre la ronda con 12 a 18 meses de caja por delante." },
  late: { title: "Vas tarde: empieza esta semana", body: "Levantar una ronda lleva meses. Empieza ya y decide qué costes recortarías si se alarga." },
  urgent: { title: "Urgente", body: "Con menos de seis meses negocias desde una posición débil. Recorta gasto ya y habla con quienes ya te apoyan." },
}

/** Lesson 1's two real rounds, by name. */
export const REAL_ROUNDS_ES: Record<string, { what: string; when: string; stage: string; note: string }> = {
  Disco: { what: "App de descubrimiento musical, Reino Unido", when: "sep. 2024", stage: "Pre-seed",
    note: "Levantó en Crowdcube tras una ronda de business angels de 140.000 £. No publicó cifras de ingresos." },
  Impossibrew: { what: "Cerveza sin alcohol, Reino Unido", when: "feb. 2025", stage: "Seed",
    note: "836 inversores, más del doble de su objetivo. Esperaba que los ingresos mensuales llegaran a unas 700.000 £ en enero de 2025." },
}

export const LESSON1_QUIZ_ES: QuizQ[] = [
  { q: "Tienes 120.000 € en el banco, gastas 15.000 € al mes e ingresas 5.000 € al mes. ¿Cuánto te dura el dinero?", answer: 1, options: [
    { text: "8 meses", why: "Eso es 120.000 € ÷ 15.000 €. Te has olvidado de los ingresos." },
    { text: "12 meses", why: "¡Correcto! Consumo neto = 15.000 € − 5.000 € = 10.000 € al mes. Runway = 120.000 € ÷ 10.000 € = 12 meses." },
    { text: "24 meses", why: "Eso es 120.000 € ÷ 5.000 €: has dividido entre los ingresos en vez de entre el consumo neto." },
    { text: "6 meses", why: "Revisa el consumo: 15.000 € − 5.000 € = 10.000 € al mes, así que 120.000 € duran 12 meses." },
  ] },
  { q: "Te quedan 12 meses de caja. ¿Cuándo deberías empezar a levantar?", answer: 0, options: [
    { text: "Ahora", why: "¡Correcto! Lo habitual es abrir la ronda con 12 a 18 meses por delante, porque levantar lleva meses." },
    { text: "Cuando te queden 6 meses", why: "Para entonces levantas bajo presión, y los inversores lo notan." },
    { text: "Cuando el producto sea perfecto", why: "Nunca lo es. Levanta contra un hito, no contra la perfección." },
    { text: "Solo cuando seas rentable", why: "Si eres rentable, quizá no necesites levantar. Con 12 meses de runway, sí." },
  ] },
  { q: "Tras la ronda gastarás 25.000 € al mes e ingresarás 5.000 €. Quieres 24 meses y hoy tienes 60.000 €. ¿Cuánto deberías levantar?", answer: 0, options: [
    { text: "420.000 €", why: "¡Correcto! Consumo neto = 25.000 € − 5.000 € = 20.000 €. 24 × 20.000 € = 480.000 €. Menos los 60.000 € que ya tienes = 420.000 €." },
    { text: "480.000 €", why: "Eso son los 24 meses completos. Ya tienes 60.000 €, así que necesitas 60.000 € menos." },
    { text: "600.000 €", why: "Eso es 24 × 25.000 €: ignora tus ingresos y tu caja." },
    { text: "540.000 €", why: "Has restado tu caja, pero te has olvidado de los 5.000 € al mes que entran." },
  ] },
  { q: "Levantas 500.000 € con una valoración pre-money de 2 M€. ¿Qué parte de la empresa cedes?", answer: 0, options: [
    { text: "20 %", why: "¡Correcto! Post-money = 2 M€ + 0,5 M€ = 2,5 M€. Dilución = 0,5 M€ ÷ 2,5 M€ = 20 %." },
    { text: "25 %", why: "Eso es 0,5 M€ ÷ 2 M€: has dividido entre el pre-money. Divide siempre entre el post-money." },
    { text: "2,5 %", why: "Revisa los decimales: 0,5 M€ ÷ 2,5 M€ = 0,2, es decir, el 20 %." },
    { text: "80 %", why: "El 80 % es lo que te quedas, no lo que cedes." },
  ] },
  { q: "Tu producto está en marcha y los clientes pagan por él. ¿Qué ronda es más probable que estés levantando?", answer: 1, options: [
    { text: "Pre-seed", why: "El pre-seed es para un equipo y una primera versión. Ya has pasado esa fase." },
    { text: "Seed", why: "¡Correcto! Un producto en marcha con clientes de pago es lo que buscan los inversores seed." },
    { text: "Serie A", why: "La Serie A pide crecimiento que se repite, no solo los primeros ingresos." },
    { text: "Serie B", why: "La Serie B es para escalar algo ya probado." },
  ] },
  { q: "Disco levantó 157.000 £ con un pre-money de 4 M£ en 2024. ¿Qué parte cedió, más o menos?", answer: 0, options: [
    { text: "Alrededor del 4 %", why: "¡Correcto! 157.000 £ ÷ (4 M£ + 157.000 £) = 3,8 %. Una ronda pequeña a un precio decente cuesta poco." },
    { text: "Alrededor del 16 %", why: "Revisa la cuenta: 157.000 £ ÷ 4,157 M£ es menos del 4 %." },
    { text: "Alrededor del 40 %", why: "Para eso haría falta una valoración de unas 240.000 £." },
    { text: "Alrededor del 25 %", why: "157.000 £ ÷ 4,157 M£ = 3,8 %, muy por debajo del 25 %." },
  ] },
]

export const L9_QUIZ_ES: QuizQ[] = [
  { q: "Tu empresa tiene 60.000 € de fondos propios. En la línea Startups y Pymes de ENISA, ¿cuánto te puede prestar como máximo?", answer: 0, options: [
    { text: "60.000 €", why: "¡Correcto! La regla es 1:1: fondos propios al menos iguales al préstamo." },
    { text: "120.000 €", why: "Esa es la regla del 50 % de la antigua línea para menores de 40, que ENISA ya no ofrece." },
    { text: "1,5 M€", why: "1,5 M€ es el techo de la línea, pero necesitarías 1,5 M€ de fondos propios para llegar." },
    { text: "30.000 €", why: "La proporción es 1:1, así que 60.000 € de fondos propios permiten un préstamo de 60.000 €." },
  ] },
  { q: "Tienes 20.000 € de fondos propios y todavía no levantas ronda. ¿Cuánto puede prestarte la línea Startups y Pymes de ENISA?", answer: 0, options: [
    { text: "Nada todavía", why: "¡Correcto! Con la regla 1:1 serían 20.000 €, pero la línea empieza en 25.000 €. Primero la ronda, luego la solicitud." },
    { text: "20.000 €", why: "Esa es la regla 1:1, pero queda por debajo del mínimo de 25.000 € de la línea." },
    { text: "25.000 €", why: "Ese es el préstamo mínimo, y necesita 25.000 € de fondos propios." },
    { text: "40.000 €", why: "Esa es la regla del 50 % de la antigua línea para menores de 40, que ENISA ya no ofrece." },
  ] },
  { q: "Tienes 50.000 € de fondos propios y levantas una ronda de 150.000 €. ¿Cuánto puede prestarte ahora la línea Startups y Pymes?", answer: 0, options: [
    { text: "200.000 €", why: "¡Correcto! Los fondos propios pasan a 200.000 € y la regla 1:1 deja que ENISA los iguale, muy por debajo del techo de 1,5 M€." },
    { text: "50.000 €", why: "Eso es antes de la ronda. El capital nuevo cuenta como fondos propios." },
    { text: "150.000 €", why: "Suma la ronda a lo que ya tenías: 50.000 € + 150.000 €." },
    { text: "400.000 €", why: "Esa es una proporción de 2:1. En esta línea es 1:1, así que 200.000 € de fondos propios permiten 200.000 €." },
  ] },
  { q: "Tu proyecto Neotec tiene un presupuesto de 300.000 € y no vas a contratar a ningún doctor. ¿Cuál es la ayuda máxima?", answer: 0, options: [
    { text: "210.000 €", why: "¡Correcto! 70 % × 300.000 € = 210.000 €, por debajo del tope de 250.000 €." },
    { text: "250.000 €", why: "Ese es el tope. Al 70 %, 300.000 € dan 210.000 €." },
    { text: "300.000 €", why: "Neotec cubre hasta el 70 %, no todo. El resto lo pones tú." },
    { text: "255.000 €", why: "Ese es el 85 %, que exige contratar a un doctor." },
  ] },
  { q: "Autopilot Tech SL tenía un presupuesto Neotec de 432.300 €, con un doctor, más 10.000 € de formación. ¿Cuánto recibió?", answer: 0, options: [
    { text: "335.000 €", why: "¡Correcto! 85 % × 432.300 € = 367.455 €, con tope en 325.000 €, más 10.000 € de formación = 335.000 €. Es la cifra publicada." },
    { text: "367.455 €", why: "Eso es el 85 % del presupuesto antes del tope de 325.000 €." },
    { text: "302.610 €", why: "Eso es el 70 %: con doctor, el porcentaje es el 85 %." },
    { text: "250.000 €", why: "Ese es el tope sin doctor." },
  ] },
  { q: "Pides 200.000 € a ENISA. Con el Euribor a un año en el 3,239 % más 4 puntos, ¿cuánto pagas al año de intereses del primer tramo?", answer: 0, options: [
    { text: "Unos 14.500 €", why: "¡Correcto! 3,239 % + 4 % = 7,239 %. 200.000 € × 7,239 % ≈ 14.478 €. El segundo tramo depende de la rentabilidad." },
    { text: "Unos 8.000 €", why: "Eso son solo los 4 puntos. Suma el Euribor." },
    { text: "Unos 6.500 €", why: "Eso es solo el Euribor." },
    { text: "Nada hasta que seas rentable", why: "Solo el segundo tramo espera a los beneficios. El primero se paga siempre." },
  ] },
]
