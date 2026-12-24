const items = [
['Padrões','Qual símbolo vem a seguir?','●  ◆  ◆  ●  ◆  ◆  ?', ['◆','▲','●','■'],2,'O grupo círculo, losango, losango se repete.'],
['Números','Qual número completa a sequência?','3 · 6 · 12 · 24 · ?', [30,36,42,48],3,'Cada número é o dobro do anterior.'],
['Lógica','Quem chegou primeiro?','Lia chegou antes de Ana. Bia chegou depois de Ana.', ['Ana','Lia','Bia','Houve empate'],1,'A ordem é Lia, Ana e Bia.'],
['Padrões','Qual é a próxima direção?','↑  ↗  →  ↘  ?', ['↓','←','↙','↑'],0,'A seta gira 45° no sentido horário.'],
['Números','Que número vem depois?','2 · 5 · 10 · 17 · 26 · ?', [33,35,37,39],2,'As diferenças são ímpares consecutivos. Some 11 a 26.'],
['Lógica','Quantos ficam na caixa?','Há 12 lápis. Você retira metade e devolve dois.', [4,6,10,8],3,'Restam seis lápis e dois voltam à caixa.'],
['Padrões','Complete a última linha.','▲ ● ■|● ■ ▲|■ ▲ ?', ['▲','●','■','◆'],1,'Cada linha desloca os símbolos uma posição para a esquerda.'],
['Números','Encontre o próximo termo.','1 · 2 · 4 · 7 · 11 · ?', [16,15,17,22],0,'Os saltos aumentam de um em um. Agora some cinco.'],
['Lógica','Qual é o mínimo de meias que garante um par da mesma cor?','Uma gaveta tem 5 meias azuis e 5 pretas. Você retira sem olhar.', [2,4,3,6],2,'Mesmo que as duas primeiras sejam diferentes, a terceira combina com uma delas.'],
['Padrões','Complete a sequência.','↑  →  ←  ↑  ↓  ?', ['↑','→','↓','←'],3,'Alterne um quarto de volta no sentido horário e meia volta.'],
['Números','Qual é o próximo número?','4 · 7 · 14 · 17 · 34 · ?', [68,37,41,51],1,'Alterne somar 3 e multiplicar por 2.'],
['Lógica','O que podemos afirmar com certeza?','Todo zuri é azul. Nenhum objeto azul é redondo.', ['Nenhum zuri é redondo','Todo azul é zuri','Todo zuri é redondo','Nada se conclui'],0,'Um zuri pertence ao grupo azul, que exclui objetos redondos.']
];
function score(answers) {
  if (!Array.isArray(answers) || answers.length !== items.length ||
      answers.some(n => !Number.isInteger(n) || n<0 || n>3)) return null;
  const review=items.map(([area,title,prompt,options,key,why],i)=>({
    area,correct:key===answers[i],answer:options[key],why
  }));
  return {total:review.filter(x=>x.correct).length,review};
}
module.exports={items,score};