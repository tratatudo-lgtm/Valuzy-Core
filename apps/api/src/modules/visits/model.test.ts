import {expect,it} from 'vitest';
import {create,change} from './model';
const id='ed517c2d-2a44-4110-ac40-671e970be69c';
const data={technician:id,date:'2027-01-03',time:'10:00',minutes:60,request_id:id,request_version:1};
it('aceita marcação ligada à versão',()=>expect(create.safeParse(data).success).toBe(true));
it.each([{minutes:0},{minutes:35},{minutes:495},{date:'2027-02-29'},{time:'24:00'},{updated_by:id}])
 ('recusa horário ou campos inválidos %j',v=>expect(create.safeParse({...data,...v}).success).toBe(false));
it('exige resultado ao concluir',()=>expect(change.safeParse({version:1,status:'done',result:' '}).success).toBe(false));
it('não muda a hora ao cancelar',()=>expect(change.safeParse({version:1,status:'cancelled',result:'Teste',time:'09:00'}).success).toBe(false));
