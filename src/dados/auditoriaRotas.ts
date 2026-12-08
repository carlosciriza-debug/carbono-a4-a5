/** Limiares de triagem, não critérios científicos nem prova de erro. */
export function avisoDistancia(reta:number,estrada:number,estimada:boolean):string|null{
 if(estimada||!Number.isFinite(reta)||!Number.isFinite(estrada)||reta<0||estrada<0)return null
 if(estrada+0.2<reta)return 'Distância rodoviária menor que a reta: conferir acessos e coordenadas.'
 if(estrada-reta>=5&&estrada>3*Math.max(reta,0.1))return 'Desvio elevado: conferir acessos, barreiras naturais e localização. Não corrigido automaticamente.'
 return null
}
