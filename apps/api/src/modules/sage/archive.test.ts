import {expect,it} from 'vitest';
import {indexRows} from './archive';
it('preserva códigos, separa séries e sinaliza repetições',()=>{
  const rows=indexRows([['C',1,1,'001',{name:'A'}],['F',1,1,'001',{name:'B'}],['C',2,1,'001',{name:'C'}]]);
  expect(rows.map(v=>v.row.copies)).toEqual([2,1,2]);
  expect(rows[0].row.code).toBe('001');
});
it('mantém os dados de origem durante a pesquisa',()=>{
  const [v]=indexRows([['C',1,1,'1',{name:'TESTE',tax:'000 000 000'}]]);
  expect(v.search).toContain('000000000');
  expect(v.row.fields.tax).toBe('000 000 000');
});
