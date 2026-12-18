import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter} from 'react-router-dom';
import {describe,expect,it} from 'vitest';
import type {Detail} from '../lib/work-orders';
import {WorkOrderSummary} from './WorkOrderSummary';

const common={
 id:'32c54165-49eb-4a97-85c6-e7a9577baf37',request_id:'3d2f33ec-fac8-4af8-b9ed-18da243fc748',
 request_version:1,quote_revision:2,client_id:'a5f6f513-f393-4d42-a30a-39b4079ea097',
 approved_at:'2026-12-18T12:00:00Z',created_at:'2026-12-18T12:00:00Z',updated_at:'2026-12-18T12:00:00Z',
 status:'assigned' as const,version:2,technician_id:'b76f00c1-6d9e-4a8c-a6e1-74a5a625baad',
 technician_name:'Técnica de teste',reference:'ORC-TESTE',site:'Lisboa',client_name:'Cliente fictício',
 contact:'Receção',operational_notes:'Usar entrada lateral',stock:[]
};
const line={label:'Montar bancada',qty:'2,5',unit:'h',reference:'BANCADA'};
const render=(order:Detail,canOpenQuote=true)=>renderToStaticMarkup(
 <MemoryRouter><WorkOrderSummary order={order} canOpenQuote={canOpenQuote}/></MemoryRouter>
);

describe('Resumo de ordem de trabalho',()=>{
 it('mostra só os dados operacionais se a API não entregar preços',()=>{
  const {id,status,version,technician_name,site,client_name,contact,operational_notes}=common;
  const html=render({id,status,version,technician_name,site,client_name,contact,operational_notes,lines:[line],stock:[{reference:'BANCADA',qty:'4.500',unit:'h',asOf:'2026-12-18'}]});
  expect(html).toContain('Trabalhos a executar');
  expect(html).toContain('Montar bancada');
  expect(html).toContain('BANCADA');
  expect(html).toContain('Receção');
  expect(html).toContain('Usar entrada lateral');
  expect(html).toContain('Últimas contagens registadas');
  expect(html).toContain('4,500');
  expect(html).not.toMatch(/ORC-TESTE|Valores da versão aprovada|IVA|Desconto|\/staff\/quotes|€/);
 });
 it('mostra os valores aprovados sem depender da permissão de abrir o orçamento',()=>{
  const order:Detail={...common,pricing:{currency:'EUR',baseCents:2250,taxCents:518,totalCents:2768},
   lines:[{...line,unitPriceCents:1000,discount:'10',vat:'23',netCents:2250,taxCents:518,totalCents:2768}]};
  const html=render(order,false);
  expect(html).toContain('Valores da versão aprovada');
  expect(html).toContain('27,68');
  expect(html).not.toContain('/staff/quotes');
  expect(render(order)).toContain('/staff/quotes/'+common.request_id);
 });
});
