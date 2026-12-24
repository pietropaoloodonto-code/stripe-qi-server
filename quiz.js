const titles = [
'Qual peça vem a seguir?~Which tile comes next?~¿Qué ficha sigue?',
'Qual número vem a seguir?~Which number comes next?~¿Qué número sigue?',
'Quanto vale o círculo?~What is the circle worth?~¿Cuánto vale el círculo?',
'Complete a matriz.~Complete the matrix.~Completa la matriz.',
'Qual é o número que falta?~Which number is missing?~¿Qué número falta?',
'Quanto vale o triângulo?~What is the triangle worth?~¿Cuánto vale el triángulo?',
'Onde ficará o ponto?~Where will the dot move next?~¿Dónde quedará el punto?',
'Quanto vale o losango?~What is the diamond worth?~¿Cuánto vale el rombo?',
'Quanto vale o quadrado?~What is the square worth?~¿Cuánto vale el cuadrado?'
];
// Each block adds a new level. Categories cycle independently.
const bank=[
[0,'o d o d ?', 'd s o t',2,'Círculo e losango se alternam.~Circles alternate with diamonds.~Se alternan círculos y rombos.'],
[1,'3 6 9 12 ?', '15 16 18 21',0,'Some 3 a cada termo.~Add 3 each time.~Suma 3 en cada paso.'],
[2,'o + o = 12','3 4 5 6',3,'Divida 12 em duas partes iguais.~Split 12 into two equal parts.~Divide 12 en dos partes iguales.'],
[6,'r0 r2 r4 ?', 'r5 r6 r7 r0',1,'Avance um quarto de volta no sentido horário.~Move a quarter turn clockwise.~Gira un cuarto de vuelta en sentido horario.'],
[4,'b1 b2 b3 b4 b5','30 36 48 60',2,'Cada andar adicional dobra o valor. O dobro de 24 é 48.~Each extra floor doubles the value. Twice 24 is 48.~Cada piso adicional duplica el valor. El doble de 24 es 48.'],
[5,'o + o = 14|o + t = 11','3 4 5 7',1,'Cada círculo vale 7. Subtraia 7 de 11.~Each circle is 7. Subtract 7 from 11.~Cada círculo vale 7. Resta 7 a 11.'],
[0,'g1 g2 g8 g4 ?', 'g1 g8 g2 g4',0,'A marca percorre os quatro cantos no sentido horário.~The mark moves clockwise around the corners.~La marca recorre las esquinas en sentido horario.'],
[1,'40 35 30 25 ?', '10 15 19 20',3,'Retire 5 a cada passo.~Subtract 5 at each step.~Resta 5 en cada paso.'],
[7,'s = 3|d = s + s + s','6 9 12 15',1,'Três quadrados valem 3 vezes 3.~Three squares are worth 3 times 3.~Tres cuadrados valen 3 por 3.'],
[3,'t o s|o s t|s t ?', 'd s o t',2,'Cada linha leva a primeira peça para o fim.~Move the first tile to the end in each new row.~Pasa la primera ficha al final en cada fila nueva.'],

[1,'2 5 10 17 26 ?', '35 37 39 41',1,'Os saltos são ímpares consecutivos. Depois de 9, some 11.~The gaps are consecutive odd numbers. After 9, add 11.~Los saltos son impares consecutivos. Después de 9, suma 11.'],
[8,'t + t = 10|s + t = 14','4 5 7 9',3,'O triângulo vale 5. Restam 9 para o quadrado.~The triangle is 5, leaving 9 for the square.~El triángulo vale 5. Quedan 9 para el cuadrado.'],
[3,'g1 g2 g3|g8 g1 g9|g4 g2 ?', 'g6 g5 g10 g3',0,'Sobreponha as duas primeiras peças de cada linha.~Overlay the first two tiles in each row.~Superpón las dos primeras fichas de cada fila.'],
[4,'?|9 12|4 5 7|1 3 2 5','18 19 21 23',2,'Some os dois blocos logo abaixo de cada peça. No topo, 9 + 12 = 21.~Add the two blocks directly below each tile. At the top, 9 + 12 = 21.~Suma los dos bloques bajo cada ficha. Arriba, 9 + 12 = 21.'],
[2,'d + o = 15|d − o = 3','3 6 9 12',1,'Subtraia a segunda linha da primeira. Dois círculos valem 12.~Subtract the second row from the first. Two circles equal 12.~Resta la segunda fila de la primera. Dos círculos valen 12.'],
[6,'r0 r1 r3 r6 ?', 'r0 r7 r4 r2',3,'Avance 1, 2, 3 e 4 marcas no sentido horário.~Move clockwise by 1, 2, 3 and then 4 marks.~Avanza 1, 2, 3 y 4 marcas en sentido horario.'],
[1,'4 7 14 17 34 ?', '37 38 51 68',0,'Alterne somar 3 e dobrar. Agora some 3.~Alternate adding 3 and doubling. Add 3 now.~Alterna sumar 3 y duplicar. Ahora suma 3.'],
[5,'s + s = 8|o = s + 2|t = o + s','6 8 10 12',2,'O quadrado vale 4 e o círculo vale 6. A soma é 10.~The square is 4 and the circle is 6. Their sum is 10.~El cuadrado vale 4 y el círculo 6. La suma es 10.'],
[0,'g3 g10 g12 g5 ?', 'g6 g3 g9 g12',1,'A dupla de marcas gira 90° no sentido horário.~The pair of marks rotates 90° clockwise.~El par de marcas gira 90° en sentido horario.'],
[1,'2 3 5 8 13 ?', '16 18 20 21',3,'Cada termo soma os dois anteriores. Some 8 e 13.~Each term adds the previous two. Add 8 and 13.~Cada término suma los dos anteriores. Suma 8 y 13.'],

[7,'o + d = 13|d + t = 11|o + t = 8','6 7 8 9',2,'A soma 32 conta cada figura duas vezes. Retire 8 da metade de 32.~The total of 32 counts each shape twice. Subtract 8 from half of 32.~La suma 32 cuenta cada figura dos veces. Resta 8 a la mitad de 32.'],
[3,'g3 g6 g5|g9 g5 g12|g10 g12 ?', 'g6 g8 g14 g9',0,'Combine as marcas e apague as que coincidem. A casa inferior direita desaparece.~Combine the marks and erase overlaps. The lower right mark disappears.~Combina las marcas y borra las coincidencias. Desaparece la inferior derecha.'],
[1,'2 6 15 31 56 ?', '81 86 90 92',3,'Os saltos são quadrados de 2, 3, 4 e 5. O próximo é 36.~The jumps are the squares of 2, 3, 4 and 5. The next jump is 36.~Los saltos son cuadrados de 2, 3, 4 y 5. El siguiente es 36.'],
[8,'s + t = 18|s = t + o|o = 4','7 11 12 14',1,'Retire 4 de 18 e divida por 2. O triângulo vale 7 e o quadrado, 11.~Subtract 4 from 18 and halve it. The triangle is 7 and the square is 11.~Resta 4 a 18 y divide entre 2. El triángulo vale 7 y el cuadrado 11.'],
[6,'r0 r4 r1 r3 r2 ?', 'r1 r5 r2 r0',2,'Nas posições ímpares, avance uma marca. Nas pares, recue uma. As duas séries se encontram à direita.~Odd positions move clockwise one step and even positions move back one. They meet on the right.~En posiciones impares avanza una marca y en las pares retrocede una. Se encuentran a la derecha.'],
[4,'2 3 7|3 4 13|4 5 21|5 6 ?', '29 30 32 31',3,'Multiplique os dois primeiros números e some 1. O último produto é 30.~Multiply the first two numbers and add 1. The last product is 30.~Multiplica los dos primeros números y suma 1. El último producto es 30.'],
[2,'o + o + t = 22|t + t + o = 20','8 6 7 9',0,'A diferença entre as linhas dá 2 a mais para o círculo. Três círculos valem 24.~Subtract the rows. The circle is 2 more than the triangle, so three circles equal 24.~Al restar las filas, el círculo vale 2 más que el triángulo. Tres círculos valen 24.'],
[3,'r0 r1 r3|r1 r3 r6|r2 r5 ?', 'r0 r1 r3 r7',1,'As linhas avançam 1 e 2, depois 2 e 3, depois 3 e 4 marcas. Avance quatro a partir da diagonal inferior esquerda.~Rows advance by 1 and 2, then 2 and 3, then 3 and 4 marks. Move four from the lower left.~Las filas avanzan 1 y 2, luego 2 y 3, luego 3 y 4 marcas. Avanza cuatro desde abajo a la izquierda.'],
[1,'3 8 6 16 12 32 ?', '18 20 24 64',2,'Separe posições pares e ímpares. A série ímpar dobra de 3 para 6, 12 e 24.~Split odd and even positions. The odd terms double from 3 to 6, 12 and 24.~Separa posiciones pares e impares. La serie impar se duplica de 3 a 6, 12 y 24.'],
[5,'o + s = 17|s + t = 14|o = t + t','3 5 6 7',0,'Subtraia a segunda soma da primeira. Um círculo menos um triângulo vale 3. Como o círculo vale dois triângulos, sobra um.~Subtract the second sum from the first. A circle minus a triangle is 3. The circle equals two triangles, leaving one.~Resta la segunda suma de la primera. Un círculo menos un triángulo vale 3. Como el círculo vale dos triángulos, queda uno.']
];
const items=bank.map(([title,pattern,choices,key,why],i)=>[i%3,titles[title].split('~'),'@'+pattern,choices.split(' ').map(x=>/^\d+$/.test(x)?x:'@'+x),key,why.split('~')]);
function score(answers){
 if(!Array.isArray(answers)||answers.length!==items.length||answers.some(a=>!Number.isInteger(a)||a<0||a>3))return null;
 const review=items.map(([area,,,options,key,why],i)=>({area,key,chosen:answers[i],correct:key===answers[i],why}));
 return {total:review.filter(x=>x.correct).length,review,date:new Date().toISOString()};
}
module.exports={items,score};