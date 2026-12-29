module.exports=function(scores,l,who){
const {page,cover,rows,bars,note,finish,t,art,txt,wrap,rect,line,bg,a,b,pastel,ink,mut,white}=require('./book.cjs')(1,l,who)
const plan=require('./love.cjs').plan,sorted=plan(scores),all=[0,3,6].map(n=>plan(Array(5).fill(n)))
const names=t('Comunicação,Vida social,Afeto,Novidade,Planos|Communication,Social life,Affection,Novelty,Plans|Comunicación,Vida social,Afecto,Novedad,Planes').split(','),lo=names[sorted[0].i],hi=names[sorted[4].i],pct=Math.round(scores.reduce((x,y)=>x+y,0)*100/30)+'%',guide=t('Caderno a dois|Together journal|Cuaderno para dos')
const disclaimer=t('As notas refletem semelhanças nas respostas. Não medem amor, segurança ou futuro da relação.|Scores reflect similar answers. They do not measure love, safety or the future of a relationship.|Las notas reflejan semejanzas en las respuestas. No miden el amor, la seguridad ni el futuro de la relación.')
cover(t('O mapa de vocês|Your relationship map|Su mapa de pareja'),guide,disclaimer)
page(t('Afinidades e diferenças|Similarities and differences|Afinidades y diferencias'),guide)
txt(pct,42,251,70,a,2);wrap(t('de semelhança nas respostas|similarity across answers|de similitud en las respuestas'),255,214,260,19,ink,3)
bars(names,scores,314,66,6)
note(t('Comecem por |Start with |Empiecen con ')+hi+'. '+t('Depois, comparem exemplos de |Then compare examples of |Después comparen ejemplos de ')+lo+'. '+t('Em caso de empate, escolham juntos.|If tied, choose together.|Si hay empate, elijan juntos.'))
for(let j=0;j<2;j++){
page(t('Meu jeito de me conectar|How I connect|Cómo me conecto'),guide+'   /   '+(j?'B':'A'))
wrap(t('Preencha em particular. Depois escolha uma frase para compartilhar.|Write privately. Then choose one line to share.|Escribe en privado. Después elige una frase para compartir.'),44,206,490,15)
let prompts=[hi+'   /   '+t('Uma lembrança que eu gostaria de repetir…|One memory I would like to repeat…|Un recuerdo que me gustaría repetir…'),lo+'   /   '+t('Para mim fica mais fácil quando…|It gets easier for me when…|Me resulta más fácil cuando…'),t('Quando discordamos, eu preciso de…|When we disagree, I need…|Cuando no estamos de acuerdo, necesito…'),t('Um limite que quero respeitar esta semana…|A boundary I want to respect this week…|Un límite que quiero respetar esta semana…')]
prompts.forEach((x,i)=>{let y=283+i*122;txt(x,44,y,16,a,2);for(let j=1;j<=2;j++)line(44,y+34*j,546,y+34*j,'CDBEC5')})
}
const dates=t('Uma caminhada sem telas. Alternem quem fala a cada esquina.~Um café em casa. Cada um traz uma foto e conta a história.~Um piquenique curto com amigos e volta a dois.~Uma noite só de vocês com músicas escolhidas em segredo.~Preparem juntos um lanche favorito e troquem bilhetes.~Façam uma playlist com uma lembrança por música.~Visitem um bairro conhecido por um caminho novo.~Façam uma degustação às cegas com alimentos seguros para ambos.~Planejem um passeio gratuito para o próximo mês.~Desenhem um sábado ideal e realizem uma parte hoje.|Walk without screens. Take turns speaking at each corner.~Have coffee at home. Bring one photo each and tell its story.~Try a short picnic with friends and return as a pair.~Spend an evening together with secret song picks.~Make a favorite snack together and exchange notes.~Create a playlist with one memory per song.~Take a new route through a familiar neighborhood.~Try a blind tasting with food safe for both of you.~Plan a free outing for next month.~Sketch an ideal Saturday and try one part today.|Paseen sin pantallas. Cambien de turno en cada esquina.~Tomen café en casa. Cada uno trae una foto y cuenta su historia.~Hagan un picnic breve con amigos y vuelvan en pareja.~Pasen una noche juntos con canciones elegidas en secreto.~Preparen una merienda favorita e intercambien notas.~Hagan una lista musical con un recuerdo por canción.~Visiten un barrio conocido por una ruta nueva.~Prueben a ciegas alimentos seguros para ambos.~Planeen una salida gratuita para el próximo mes.~Dibujen un sábado ideal y hagan una parte hoy.').split('~')
const levels=t('Preferências distintas,Alguns pontos em comum,Preferências próximas|Different preferences,Some common ground,Similar preferences|Preferencias distintas,Algunos puntos en común,Preferencias cercanas').split(',')
for(const {i,activity,prompt,points} of sorted){
let z=points<3?0:points<5?1:2
page(names[i],levels[z]+'   /   '+points+' '+t('de|of|de')+' 6')
wrap(t(activity),44,204,496,17,a,3)
rows([t(prompt),...all.filter((_,j)=>j!==z).map(x=>t(x[i].prompt))],494,305)
txt(t('Dois encontros possíveis|Two date ideas|Dos citas posibles'),44,531,18,a,2)
rows([dates[i*2+(z===2?1:0)],dates[i*2+(z===2?0:1)]],658,555)
note([t('Ouçam as duas versões antes de propor um acordo. Qual ajuste seria confortável para os dois?|Hear both views before suggesting a compromise. What change would feel comfortable to both?|Escuchen ambas versiones antes de proponer un acuerdo. ¿Qué cambio sería cómodo para ambos?'),t('Façam uma experiência curta e combinem quando conversar sobre o que funcionou.|Try a short experiment and agree on when to discuss what worked.|Hagan una prueba breve y acuerden cuándo comentar lo que funcionó.'),t('Mesmo com escolhas parecidas, perguntem o motivo. O que cada um valoriza nessa experiência?|Even with similar choices, ask why. What does each of you value in the experience?|Aunque elijan algo parecido, pregunten por qué. ¿Qué valora cada uno de la experiencia?')][z])
}
page(t('30 dias de conexão|30 days of connection|30 días de conexión'),guide)
let steps=t('1. Respondam à primeira pergunta.   2. Troquem exemplos.~3. Façam a atividade.   4. Escolham um encontro.~5. Experimentem o plano.   6. Digam o que repetiriam.|1. Answer the first question.   2. Exchange examples.~3. Try the exercise.   4. Pick a date idea.~5. Try the plan.   6. Say what you would repeat.|1. Respondan la primera pregunta.   2. Compartan ejemplos.~3. Hagan la actividad.   4. Elijan una cita.~5. Prueben el plan.   6. Digan qué repetirían.').split('~')
sorted.forEach(({i},j)=>{let y=204+j*110;txt((6*j+1)+' - '+(6*j+6)+'    /    '+names[i]+'    /    p. '+(5+j),44,y,16,a,2);steps.forEach((x,u)=>txt(x,45,y+22+u*18,13))})
page(t('Uma carta para vocês|A letter for you|Una carta para ustedes'),guide,true)
art(295,290,120)
wrap(who+',',47,463,487,25,b,3)
wrap(t('Comecem por uma lembrança de |Start with a memory about |Empiecen con un recuerdo de ')+hi+'. '+t('Guardem um detalhe que só vocês dois entenderiam. Quando falarem de |Keep one detail only you two would understand. When you talk about |Guarden un detalle que solo ustedes entenderían. Cuando hablen de ')+lo+t(', deixem espaço para duas histórias. A próxima página é de vocês. Daqui a um mês, voltem a esta pergunta.|, leave room for two stories. The next page is yours. In a month, come back to this question.|, dejen espacio para dos historias. La próxima página es suya. Dentro de un mes vuelvan a esta pregunta.'),47,514,485,18,white,3)
wrap(t(sorted[0].prompt),47,693,486,17,b,2)
page(t('Certificado de conexão|Certificate of connection|Certificado de conexión'),'LOVE MATCH',true)
art(298,337,158)
txt(who,45,538,35,b,3)
txt(pct+'   /   '+t('Afinidade nas respostas|Answer similarity|Afinidad en las respuestas'),45,596,23,white,2)
wrap(disclaimer,46,674,475,15,white)
return finish()
}