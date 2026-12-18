import {expect,it} from 'vitest';
import {article,supplier} from './model';
const stock={reference:'00012',product:'Cabo',unit:'M',location:'A',notes:'',quantity:'10,125',pcm:'12,49',pcu:'13',as_of:'2026-04-15'};
it('preserva referências, milésimas e cêntimos',()=>{
  expect(article.parse(stock)).toMatchObject({reference:'00012',quantity:'10.125',pcm:'1249',pcu:'1300'});
});
it('recusa quantidades e valores com precisão excessiva',()=>{
  expect(article.safeParse({...stock,quantity:'0,1234'}).success).toBe(false);
  expect(article.safeParse({...stock,pcu:'1.234'}).success).toBe(false);
});
it('recusa datas impossíveis e autoria externa',()=>{
  expect(article.safeParse({...stock,as_of:'2026-02-30'}).success).toBe(false);
  expect(article.safeParse({...stock,created_by:'other'}).success).toBe(false);
});
it('valida a ficha comercial do fornecedor',()=>{
  const data={supplier_number:'002',name:'Empresa teste',kind:'company',nif:'',phone:'',email:'',
    address:'',city:'Gandra',postal_code:'',postal_city:'Valença',country:'PT',zone:'Minho',
    payment_terms:'30 Dias',discount_pct:'2,5',notes:'Linha 1\nLinha 2'};
  expect(supplier.parse(data).discount_pct).toBe('2.5');
  expect(supplier.safeParse({...data,discount_pct:'101'}).success).toBe(false);
});
