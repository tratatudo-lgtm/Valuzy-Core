import {expect,it} from 'vitest';
import {filters,report} from './model';

const draft={version:2,reportVersion:0,observations:'Parede irregular',measurements:'2,5 m',materials:'Dois suportes',outcome:'',finish:false};
it('separa os dados da visita técnica e rejeita outros campos',()=>{
 expect(report.parse(draft)).toEqual(draft);
 for(const key of ['technician','request_id','prices','internalNotes','status'])
  expect(report.safeParse({...draft,[key]:'Outro valor'}).success).toBe(false);
});
it('só permite pedir conclusão com resultado e versões válidas',()=>{
 expect(report.safeParse({...draft,finish:true}).success).toBe(false);
 expect(report.safeParse({...draft,finish:true,outcome:'Medição concluída'}).success).toBe(true);
 expect(report.safeParse({...draft,version:0}).success).toBe(false);
 expect(report.safeParse({...draft,reportVersion:-1}).success).toBe(false);
});
it('exige data válida e não aceita filtros de outro responsável',()=>{
 expect(filters.parse({from:'2026-12-18'})).toEqual({from:'2026-12-18',page:1});
 expect(filters.safeParse({from:'2026-12-18',technician:'outro'}).success).toBe(false);
});
