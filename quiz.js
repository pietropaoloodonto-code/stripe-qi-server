const items=[
['Padrões','Qual peça completa a sequência?','@o d d o d d ?', ['@d','@t','@o','@s'],2,'O grupo círculo, losango, losango se repete. A próxima peça inicia um novo grupo.'],
['Números','Quanto vale a torre de cinco andares?','@b1 b2 b3 b4 b5',['30','36','42','48'],3,'A cada andar, o valor dobra. A torre de três andares vale 12 e a de quatro vale 24. A de cinco vale 48.'],
['Lógica','Quanto vale o triângulo?','@o + o = 14|o + t = 11',['3','4','5','7'],1,'Dois círculos valem 14, então cada um vale 7. Na segunda linha, subtraia 7 de 11 para obter 4.'],
['Padrões','Em que posição ficará o ponto?','@r0 r1 r2 r3 ?', ['@r4','@r6','@r5','@r0'],0,'O ponto avança uma marca no sentido horário. Depois da diagonal inferior direita, chega à base.'],
['Números','Qual número vem a seguir?','@2 5 10 17 26 ?', ['33','35','37','39'],2,'As diferenças são 3, 5, 7 e 9. O próximo salto é 11. Somando 11 a 26, chegamos a 37.'],
['Lógica','Qual figura equilibra dois quadrados?','@s = o o|t = o o o|s s = ?', ['@t','@oo','@to','@tt'],2,'Dois quadrados equivalem a quatro círculos. Um triângulo vale três círculos, então basta acrescentar um círculo.'],
['Padrões','Complete a matriz.','@t o s|o s t|s t ?', ['@t','@o','@s','@d'],1,'A primeira peça de cada linha vai para o fim da linha seguinte. Assim, o círculo ocupa o último espaço.'],
['Números','Qual valor falta no topo?','@? |9 12|4 5 7|1 3 2 5', ['21','19','23','24'],0,'Cada bloco é a soma dos dois vizinhos logo abaixo. A segunda linha vale 9 e 12. No topo, a soma é 21.'],
['Lógica','Qual sequência respeita todas as pistas?','O losango vem antes do círculo. O quadrado vem depois do círculo. O triângulo fica entre o losango e o círculo.', ['@dtso','@tdos','@dots','@dtos'],3,'O losango e o círculo delimitam o lugar do triângulo. O quadrado só pode vir depois do círculo.'],
['Padrões','Quais casas ficam marcadas na última peça?','@g1 g2 g3|g8 g1 g9|g4 g2 ?', ['@g5','@g6','@g10','@g3'],1,'Em cada linha, a terceira peça reúne as marcas das duas anteriores. As marcas finais ficam na diagonal que sobe da esquerda para a direita.'],
['Números','Que número fecha a sequência?','@4 7 14 17 34 ?', ['68','41','51','37'],3,'As operações se alternam. Some 3, depois dobre o resultado. Como 34 vem de uma duplicação, agora some 3.'],
['Lógica','Qual é o valor de um losango?','@o + d = 13|d + t = 11|o + t = 8', ['8','5','6','7'],0,'As três somas dão 32 e contam cada figura duas vezes. As três juntas valem 16. Retire os 8 do círculo e do triângulo para encontrar o losango.']
];
function score(answers) {
  if (!Array.isArray(answers) || answers.length !== items.length ||
      answers.some(n => !Number.isInteger(n) || n<0 || n>3)) return null;
  const review=items.map(([area,title,prompt,options,key,why],i)=>({
    area,key,chosen:answers[i],correct:key===answers[i],answer:options[key],why
  }));
  return {total:review.filter(x=>x.correct).length,review};
}
module.exports={items,score};