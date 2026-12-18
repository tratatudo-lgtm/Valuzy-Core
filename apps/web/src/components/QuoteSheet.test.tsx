import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import type {Version} from '../lib/quotes';
import {QuotePrintContent} from './QuoteSheet';

const draft:Version={
 revision:1,request_version:1,created_at:'2026-12-18T11:00:00Z',created_date:'2026-12-18',
 status:'draft',decision:null,company_ready:false,evidence:'COMPROVATIVO CONFIDENCIAL',
 sent_at:null,sent_date:null,response_earliest:null,decided_at:null,decided_by_name:null,
 response_date:null,response_channel:null,
 document:{company:null,reference:'ORC-TESTE',client:'Cliente de teste',site:'Local de teste',
  lines:[],base:10000,tax:2300,total:12300,costs:5149,terms:'A 30 dias',
  internalNotes:'NOTA CONFIDENCIAL',customerNotes:'NOTA COMERCIAL',effectiveMargin:'48.51'}
};
const print=(v:Version)=>renderToStaticMarkup(<QuotePrintContent version={v}/>);
const internal=/NOTA CONFIDENCIAL|COMPROVATIVO CONFIDENCIAL|51[,.]49|48[,.]51/;

it('exporta os dados originais de um orçamento aprovado sem identificação nem validade',()=>{
 const html=print({...draft,decision:'accepted',status:'accepted'});
 expect(html).toContain('ORC-TESTE');
 expect(html).toContain('NOTA COMERCIAL');
 expect(html).not.toMatch(internal);
});
it('imprime só um aviso quando o PDF comercial está bloqueado',()=>{
 for(const version of [draft,{...draft,decision:'declined' as const,status:'declined' as const}]){
  const html=print(version);
  expect(html).toContain('PDF comercial indisponível');
  expect(html).not.toContain('ORC-TESTE');
  expect(html).not.toMatch(internal);
 }
});
it('continua a imprimir uma versão atual válida apenas com o conteúdo comercial',()=>{
 const html=print({...draft,company_ready:true,document:{...draft.document,validUntil:'2026-12-31',
  company:{name:'Empresa de teste',nif:'123456789',phone:'',email:'contacto@example.invalid',rates:[]}}});
 expect(html).toContain('123456789');
 expect(html).toContain('ORC-TESTE');
 expect(html).not.toMatch(internal);
});
