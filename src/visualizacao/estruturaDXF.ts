// DXF R2000: identificadores únicos, donos explícitos, layouts e blocos.
type Tag = (codigo:number, valor:string|number)=>void
export function cabecalhoDXF(p:Tag) {
  const tags=(...a:(string|number)[])=>{for(let i=0;i<a.length;i+=2)p(Number(a[i]),a[i+1])}
  const section=(nome:string)=>tags(0,'SECTION',2,nome)
  const table=(nome:string,h:string,n:number)=>tags(0,'TABLE',2,nome,5,h,330,'0',100,'AcDbSymbolTable',70,n)
  const record=(tipo:string,h:string,owner:string,sub:string,nome:string)=>tags(0,tipo,5,h,330,owner,100,'AcDbSymbolTableRecord',100,sub,2,nome)
  const end=()=>tags(0,'ENDTAB')
  section('HEADER')
  tags(9,'$ACADVER',1,'AC1015',9,'$ACADMAINTVER',70,6,9,'$DWGCODEPAGE',3,'ANSI_1252',9,'$INSUNITS',70,6,9,'$MEASUREMENT',70,1,9,'$HANDSEED',5,'HANDSEED_PLACEHOLDER',9,'$TILEMODE',70,1,0,'ENDSEC')
  section('TABLES')
  table('VPORT','8',1)
  record('VPORT','23','8','AcDbViewportTableRecord','*Active')
  tags(70,0,10,0,20,0,11,1,21,1,12,0,22,0,13,0,23,0,14,.5,24,.5,15,.5,25,.5,16,0,26,0,36,1,17,0,27,0,37,0,40,1000,41,1.34,42,50,43,0,44,0,50,0,51,0,71,0,72,1000,73,1,74,3,75,0,76,0,77,0,78,0,281,0,65,0,146,0);end()
  table('LTYPE','2',3)
  for(const [h,n] of [['24','ByBlock'],['25','ByLayer'],['26','Continuous']]){record('LTYPE',h,'2','AcDbLinetypeTableRecord',n);tags(70,0,3,'',72,65,73,0,40,0)}end()
  table('LAYER','1',6)
  for(const [h,n,c] of [['27','0',7],['28','Defpoints',7],['2F','LOTE',2],['30','EDIFICACOES',8],['31','VIAS',9],['32','ROTAS',1]] as const){
    record('LAYER',h,'1','AcDbLayerTableRecord',n);tags(70,0,62,c,6,'Continuous',370,-3,390,'13')
  }end()
  table('STYLE','5',1);record('STYLE','29','5','AcDbTextStyleTableRecord','Standard');tags(70,0,40,0,41,1,50,0,71,0,42,2.5,3,'txt',4,'');end()
  table('VIEW','7',0);end();table('UCS','6',0);end()
  table('APPID','3',1);record('APPID','2A','3','AcDbRegAppTableRecord','ACAD');tags(70,0);end()
  table('DIMSTYLE','4',1);tags(100,'AcDbDimStyleTable',0,'DIMSTYLE',105,'2B',330,'4',100,'AcDbSymbolTableRecord',100,'AcDbDimStyleTableRecord',2,'Standard',70,0,40,1,41,2.5,42,.625,140,2.5,147,.625);end()
  table('BLOCK_RECORD','9',2)
  record('BLOCK_RECORD','17','9','AcDbBlockTableRecord','*Model_Space');tags(340,'1A')
  record('BLOCK_RECORD','1B','9','AcDbBlockTableRecord','*Paper_Space');tags(340,'1E');end()
  tags(0,'ENDSEC')
  section('BLOCKS')
  for(const [h,e,o,n] of [['18','19','17','*Model_Space'],['1C','1D','1B','*Paper_Space']]){
    tags(0,'BLOCK',5,h,330,o,100,'AcDbEntity',8,'0',100,'AcDbBlockBegin',2,n,70,0,10,0,20,0,30,0,3,n,1,'',0,'ENDBLK',5,e,330,o,100,'AcDbEntity',8,'0',100,'AcDbBlockEnd')
  }
  tags(0,'ENDSEC',0,'SECTION',2,'ENTITIES')
}
export function objetosDXF(p:Tag) {
  const tags=(...a:(string|number)[])=>{for(let i=0;i<a.length;i+=2)p(Number(a[i]),a[i+1])}
  const dict=(h:string,o:string)=>tags(0,'DICTIONARY',5,h,330,o,100,'AcDbDictionary',281,1)
  tags(0,'ENDSEC',0,'SECTION',2,'OBJECTS')
  dict('A','0');tags(3,'ACAD_GROUP',350,'C',3,'ACAD_LAYOUT',350,'D',3,'ACAD_PLOTSTYLENAME',350,'12')
  dict('C','A');dict('D','A');tags(3,'Model',350,'1A',3,'Layout1',350,'1E')
  tags(0,'ACDBDICTIONARYWDFLT',5,'12',330,'A',100,'AcDbDictionary',281,1,3,'Normal',350,'13',100,'AcDbDictionaryWithDefault',340,'13',0,'ACDBPLACEHOLDER',5,'13',330,'12')
  for(const [h,n,o,flag,tab] of [['1A','Model','17',1024,0],['1E','Layout1','1B',0,1]] as const){
    tags(0,'LAYOUT',5,h,330,'D',100,'AcDbPlotSettings',1,'',4,'A3',6,'',40,7.5,41,20,42,7.5,43,20,44,420,45,297,46,0,47,0,48,0,49,0,140,0,141,0,142,1,143,1,70,flag,72,1,73,0,74,5,7,'',75,16,76,0,77,2,78,300,147,1,148,0,149,0,100,'AcDbLayout',1,n,70,1,71,tab,10,0,20,0,11,420,21,297,12,0,22,0,32,0,14,1e20,24,1e20,34,1e20,15,-1e20,25,-1e20,35,-1e20,146,0,13,0,23,0,33,0,16,1,26,0,36,0,17,0,27,1,37,0,76,1,330,o)
  }
  tags(0,'ENDSEC',0,'EOF')
}
