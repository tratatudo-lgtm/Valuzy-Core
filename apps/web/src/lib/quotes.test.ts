import {expect,it} from 'vitest';
import {quoteResponseWindow,type Version} from './quotes';

const today='2026-12-18';
const expired:Parameters<typeof quoteResponseWindow>[0]={
 status:'expired',sent_at:'2026-12-15T12:00:00Z',created_date:'2026-12-14',response_earliest:'2026-12-15',
 document:{validUntil:'2026-12-17'} as Version['document']
};
it('mantém o registo disponível após a expiração, sem aceitar respostas posteriores à validade',()=>{
 expect(quoteResponseWindow(expired,today)).toEqual({earliest:'2026-12-15',latest:'2026-12-17',late:true});
});
it('nas versões em vigor limita a data ao dia atual',()=>{
 expect(quoteResponseWindow({...expired,status:'sent',document:{...expired.document,validUntil:'2026-12-20'}},today))
  .toEqual({earliest:'2026-12-15',latest:today,late:false});
});
it('não oferece registo tardio para propostas sem envio, substituídas, já decididas ou sem datas possíveis',()=>{
 for(const v of [{...expired,sent_at:null},{...expired,status:'superseded' as const},{...expired,status:'accepted' as const},
  {...expired,response_earliest:today},{...expired,document:{...expired.document,validUntil:null}}])
  expect(quoteResponseWindow(v,today)).toBeNull();
});
