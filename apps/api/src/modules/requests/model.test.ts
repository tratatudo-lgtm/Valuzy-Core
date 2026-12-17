import {it,expect} from 'vitest';
import {create,edit,fields} from './model';
const id='ed517c2d-2a44-4110-ac40-671e970be69c';
const data={contact:'Teste',site:'Local',description:'Verificar',notes:'',assignee:id,
 stage:'visit',next_step:'Confirmar',visit_date:'2027-01-03'};
it('aceita visita proposta',()=>expect(create.safeParse({fields:data,client_id:id}).success).toBe(true));
it.each([{stage:'quote'},{visit_date:'2027-02-29'},{assignee:''},{site:' '},{author:id},{contact:''}])
 ('recusa pedido inválido %j',change=>expect(fields.safeParse({...data,...change}).success).toBe(false));
it('preserva cliente na edição',()=>expect(edit.safeParse({version:1,fields:data,client_id:id}).success).toBe(false));
