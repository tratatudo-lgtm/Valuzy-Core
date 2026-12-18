import {expect,it} from 'vitest';
import {assignment,createOrderInput,origin,page,progress} from './model';

const requestId='06d1254a-77a0-4400-a1ae-cc392d5f7e10';
it('aceita apenas a origem exata, sem totais manipuláveis pelo cliente',()=>{
 const input={requestId,quoteRevision:3};
 expect(origin.parse(input)).toEqual(input);
 expect(origin.safeParse({...input,pricing:{totalCents:1}}).success).toBe(false);
 expect(origin.safeParse({...input,quoteRevision:0}).success).toBe(false);
 expect(origin.safeParse({...input,quoteRevision:2147483648}).success).toBe(false);
});
it('recebe uma nota operacional explícita sem aceitar notas ou dados comerciais do cliente',()=>{
 const input={requestId,quoteRevision:3,operationalNotes:'  Usar a entrada lateral  '};
 expect(createOrderInput.parse(input).operationalNotes).toBe('Usar a entrada lateral');
 expect(createOrderInput.safeParse({...input,internalNotes:'Condição comercial'}).success).toBe(false);
 expect(createOrderInput.safeParse({...input,operationalNotes:'x'.repeat(2001)}).success).toBe(false);
});
it('exige a versão atual na atribuição e separa estados de campos comerciais',()=>{
 expect(assignment.safeParse({technicianId:requestId,version:1}).success).toBe(true);
 expect(assignment.safeParse({technicianId:requestId}).success).toBe(false);
 expect(progress.safeParse({status:'completed',version:2}).success).toBe(true);
 expect(progress.safeParse({status:'assigned',version:2}).success).toBe(false);
 expect(progress.safeParse({status:'completed',version:2,technicianId:requestId}).success).toBe(false);
});
it('limita a paginação',()=>{
 expect(page.parse(undefined)).toBe(1);
 expect(page.parse('2')).toBe(2);
 expect(page.safeParse('10001').success).toBe(false);
});
