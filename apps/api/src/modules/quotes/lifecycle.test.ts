import {expect,it} from 'vitest';
import {quoteStatus} from './lifecycle';
import {decision,send} from './model';

const today='2026-12-18';
const draft={decision:null,sent_at:null};
const sent={...draft,sent_at:'2026-12-17T11:00:00Z'};
it('distingue rascunho, envio, expiração e substituição',()=>{
 expect(quoteStatus(draft,null,today,false)).toBe('draft');
 expect(quoteStatus(sent,today,today,false)).toBe('sent');
 expect(quoteStatus(sent,'2026-12-17',today,false)).toBe('expired');
 expect(quoteStatus(sent,'2026-12-17',today,true)).toBe('superseded');
});
it('não altera uma decisão histórica quando expira ou há uma versão posterior',()=>{
 expect(quoteStatus({...sent,decision:'declined'},'2026-12-17',today,true)).toBe('declined');
 expect(quoteStatus({...sent,decision:'accepted'},'2026-12-17',today,false)).toBe('accepted');
});
it('exige data, canal e prova, sem aceitar um autor fornecido pelo cliente',()=>{
 const input={revision:1,decision:'accepted',responseDate:today,channel:'email',evidence:'Mensagem 123'};
 expect(decision.safeParse(input).success).toBe(true);
 for(const update of [{evidence:''},{channel:'fax'},{responseDate:''},{decided_by:'injected'}])
  expect(decision.safeParse({...input,...update}).success).toBe(false);
});

it('exige a data efetiva de envio em ISO e não aceita um dia que não exista',()=>{
 expect(send.safeParse({revision:2,sentDate:today}).success).toBe(true);
 for(const body of [{revision:2},{revision:2,sentDate:'2026-02-29'},{revision:2,sentDate:'18/12/2026'}])
  expect(send.safeParse(body).success).toBe(false);
});
